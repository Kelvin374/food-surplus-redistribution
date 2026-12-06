import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { ListingStatus, Role } from '../generated/prisma/enums.js';
import type { AuthUser } from '../common/types/auth-user.js';
import { RedisService } from '../redis/redis.service.js';
import { OrganizationsService } from '../organizations/organizations.service.js';
import {
  paginated,
  type PaginatedResult,
} from '../common/utils/pagination.util.js';
import { sha256 } from '../common/utils/crypto.util.js';
import {
  ClaimCancelledEvent,
  ListingCreatedEvent,
} from '../events/domain-events.js';
import { toListingResponse } from './mappers/listing.mapper.js';
import {
  isValidCron,
  nextCronDate,
} from './recurrence.util.js';
import type {
  CreateListingDto,
  MyListingsQueryDto,
  SearchListingsDto,
  UpdateListingDto,
} from './dto/listing.dto.js';
import type { ListingResponseDto } from './dto/listing-response.dto.js';

type ListingWithRelations = Prisma.ListingGetPayload<{
  include: {
    donor: { include: { organization: true } };
    organization: true;
  };
}>;

const PUBLIC_STATUSES: ListingStatus[] = [
  ListingStatus.AVAILABLE,
  ListingStatus.PARTIALLY_CLAIMED,
  ListingStatus.CLAIMED,
  ListingStatus.PICKED_UP,
];

const ACTIVE_STATUSES = [
  ListingStatus.AVAILABLE,
  ListingStatus.PARTIALLY_CLAIMED,
];

const listingInclude = {
  donor: { include: { organization: true } },
  organization: true,
} as const;

interface SearchRow {
  id: string;
  distance: number | null;
}

interface CountRow {
  count: number;
}

interface CachedSearch {
  rows: SearchRow[];
  total: number;
}

@Injectable()
export class ListingsService {
  private readonly logger = new Logger(ListingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
    private readonly organizations: OrganizationsService,
    private readonly redis: RedisService,
  ) {}

  async create(
    userId: string,
    dto: CreateListingDto,
  ): Promise<ListingResponseDto> {
    const organization = await this.organizations.assertApprovedForDonor(userId);
    this.validateSchedule(dto.pickupStart, dto.pickupEnd, dto.expiresAt);
    const recurring = this.resolveRecurrence(dto);

    const listing = await this.prisma.listing.create({
      data: {
        donorId: userId,
        organizationId: organization.id,
        title: dto.title.trim(),
        description: dto.description,
        category: dto.category,
        quantity: dto.quantity,
        quantityLeft: dto.quantity,
        unit: dto.unit,
        dietaryTags: dto.dietaryTags ?? [],
        allergens: dto.allergens ?? [],
        photoUrl: dto.photoUrl,
        latitude: dto.latitude,
        longitude: dto.longitude,
        address: dto.address,
        pickupInstructions: dto.pickupInstructions,
        pickupStart: dto.pickupStart,
        pickupEnd: dto.pickupEnd,
        expiresAt: dto.expiresAt,
        isRecurring: Boolean(dto.isRecurring),
        recurringCron: recurring.cron,
        recurringUntil: recurring.until,
        recurringTimezone: dto.recurringTimezone ?? 'UTC',
        nextRecurringAt: recurring.nextAt,
      },
      include: listingInclude,
    });

    await this.invalidateSearchCache();
    this.events.emit(
      'listing.created',
      new ListingCreatedEvent(listing.id, listing.donorId),
    );
    return toListingResponse(listing);
  }

  async search(
    dto: SearchListingsDto,
  ): Promise<PaginatedResult<ListingResponseDto>> {
    const cacheKey = `listings:search:${sha256(JSON.stringify(dto))}`;
    let cached = await this.redis.getJson<CachedSearch>(cacheKey);

    if (!cached) {
      const point = Prisma.sql`ST_SetSRID(ST_MakePoint(${dto.lng}, ${dto.lat}), 4326)::geography`;
      const conditions: Prisma.Sql[] = [
        Prisma.sql`l."status" IN ('AVAILABLE', 'PARTIALLY_CLAIMED')`,
        Prisma.sql`l."expiresAt" > now()`,
        Prisma.sql`l."quantityLeft" > 0`,
        Prisma.sql`l."location" IS NOT NULL`,
        Prisma.sql`ST_DWithin(l."location", ${point}, ${dto.radius * 1000})`,
      ];

      if (dto.category) {
        conditions.push(
          Prisma.sql`l."category" = ${dto.category}::"FoodCategory"`,
        );
      }
      if (dto.dietary && dto.dietary.length > 0) {
        conditions.push(
          Prisma.sql`l."dietaryTags" @> ${dto.dietary}::text[]`,
        );
      }
      if (dto.q) {
        const pattern = `%${dto.q.trim()}%`;
        conditions.push(
          Prisma.sql`(l."title" ILIKE ${pattern} OR l."description" ILIKE ${pattern})`,
        );
      }

      const where = Prisma.join(conditions, ' AND ');
      const offset = (dto.page - 1) * dto.limit;
      const orderBy =
        dto.sortBy === 'expiry'
          ? Prisma.sql`l."expiresAt" ASC, l."createdAt" DESC`
          : dto.sortBy === 'newest'
            ? Prisma.sql`l."createdAt" DESC`
            : Prisma.sql`ST_Distance(l."location", ${point}) ASC, l."createdAt" DESC`;

      const [rows, countRows] = await Promise.all([
        this.prisma.$queryRaw<SearchRow[]>(Prisma.sql`
          SELECT l."id", ST_Distance(l."location", ${point}) AS distance
          FROM "Listing" l
          WHERE ${where}
          ORDER BY ${orderBy}
          LIMIT ${dto.limit} OFFSET ${offset}
        `),
        this.prisma.$queryRaw<CountRow[]>(Prisma.sql`
          SELECT COUNT(*)::int AS count
          FROM "Listing" l
          WHERE ${where}
        `),
      ]);

      cached = { rows, total: Number(countRows[0]?.count ?? 0) };
      await this.redis.setJson(
        cacheKey,
        cached,
        this.searchCacheTtlSeconds(),
      );
    }

    if (cached.rows.length === 0) {
      return paginated([], cached.total, dto.page, dto.limit);
    }

    const ids = cached.rows.map((row) => row.id);
    const listings = await this.prisma.listing.findMany({
      where: { id: { in: ids } },
      include: listingInclude,
    });
    const byId = new Map(listings.map((listing) => [listing.id, listing]));
    const distanceById = new Map(
      cached.rows.map((row) => [row.id, row.distance]),
    );

    const items = cached.rows
      .map((row) => {
        const listing = byId.get(row.id);
        if (!listing) return null;
        return toListingResponse(
          listing,
          distanceById.get(row.id) ?? null,
        );
      })
      .filter((item): item is ListingResponseDto => item !== null);

    return paginated(items, cached.total, dto.page, dto.limit);
  }

  async getById(
    id: string,
    viewer?: AuthUser,
    coordinates?: { lat: number; lng: number },
  ): Promise<ListingResponseDto> {
    const listing = await this.prisma.listing.findUnique({
      where: { id },
      include: listingInclude,
    });
    if (!listing) throw new NotFoundException('Listing not found');

    const isPrivileged =
      viewer?.role === Role.ADMIN || viewer?.id === listing.donorId;
    if (!PUBLIC_STATUSES.includes(listing.status) && !isPrivileged) {
      throw new NotFoundException('Listing not found');
    }

    let distance: number | null = null;
    if (coordinates) {
      const rows = await this.prisma.$queryRaw<Array<{ distance: number }>>(
        Prisma.sql`
          SELECT ST_Distance(
            "location",
            ST_SetSRID(ST_MakePoint(${coordinates.lng}, ${coordinates.lat}), 4326)::geography
          ) AS distance
          FROM "Listing"
          WHERE "id" = ${id}::uuid AND "location" IS NOT NULL
        `,
      );
      distance = rows[0]?.distance ?? null;
    }

    return toListingResponse(listing, distance);
  }

  async myListings(
    userId: string,
    dto: MyListingsQueryDto,
  ): Promise<PaginatedResult<ListingResponseDto>> {
    if (
      dto.status &&
      !Object.values(ListingStatus).includes(dto.status as ListingStatus)
    ) {
      throw new BadRequestException('Invalid listing status filter');
    }

    const where: Prisma.ListingWhereInput = {
      donorId: userId,
      ...(dto.status ? { status: dto.status as ListingStatus } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.listing.findMany({
        where,
        include: listingInclude,
        orderBy: { createdAt: 'desc' },
        skip: (dto.page - 1) * dto.limit,
        take: dto.limit,
      }),
      this.prisma.listing.count({ where }),
    ]);

    return paginated(
      items.map((listing) => toListingResponse(listing)),
      total,
      dto.page,
      dto.limit,
    );
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateListingDto,
  ): Promise<ListingResponseDto> {
    const current = await this.prisma.listing.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Listing not found');
    this.assertOwner(userId, current.donorId);

    if (
      current.status === ListingStatus.CANCELLED ||
      current.status === ListingStatus.EXPIRED ||
      current.status === ListingStatus.PICKED_UP
    ) {
      throw new BadRequestException(
        `A ${current.status.toLowerCase()} listing can no longer be edited`,
      );
    }

    const pickupStart = dto.pickupStart ?? current.pickupStart;
    const pickupEnd = dto.pickupEnd ?? current.pickupEnd;
    const expiresAt = dto.expiresAt ?? current.expiresAt;
    this.validateSchedule(pickupStart, pickupEnd, expiresAt);

    const claimed = current.quantity - current.quantityLeft;
    const nextQuantity = dto.quantity ?? current.quantity;
    if (nextQuantity < claimed) {
      throw new BadRequestException(
        `quantity cannot be less than the ${claimed} ${current.unit} already claimed`,
      );
    }

    const data: Prisma.ListingUpdateInput = {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.description !== undefined
        ? { description: dto.description }
        : {}),
      ...(dto.category !== undefined ? { category: dto.category } : {}),
      ...(dto.unit !== undefined ? { unit: dto.unit } : {}),
      ...(dto.dietaryTags !== undefined
        ? { dietaryTags: dto.dietaryTags }
        : {}),
      ...(dto.allergens !== undefined ? { allergens: dto.allergens } : {}),
      ...(dto.photoUrl !== undefined ? { photoUrl: dto.photoUrl } : {}),
      ...(dto.latitude !== undefined ? { latitude: dto.latitude } : {}),
      ...(dto.longitude !== undefined ? { longitude: dto.longitude } : {}),
      ...(dto.address !== undefined ? { address: dto.address } : {}),
      ...(dto.pickupInstructions !== undefined
        ? { pickupInstructions: dto.pickupInstructions }
        : {}),
      pickupStart,
      pickupEnd,
      expiresAt,
      quantity: nextQuantity,
      quantityLeft: nextQuantity - claimed,
      status:
        nextQuantity - claimed <= 0
          ? ListingStatus.CLAIMED
          : current.quantityLeft > 0
            ? ListingStatus.PARTIALLY_CLAIMED
            : ListingStatus.AVAILABLE,
    };

    const recurrenceChanged =
      dto.isRecurring !== undefined ||
      dto.recurringCron !== undefined ||
      dto.recurringUntil !== undefined ||
      dto.recurringTimezone !== undefined;

    if (recurrenceChanged) {
      const recurring = this.resolveRecurrence({
        isRecurring: dto.isRecurring ?? current.isRecurring,
        recurringCron: dto.recurringCron ?? current.recurringCron ?? undefined,
        recurringUntil:
          dto.recurringUntil ?? current.recurringUntil ?? undefined,
        recurringTimezone:
          dto.recurringTimezone ?? current.recurringTimezone,
      });
      data.isRecurring = Boolean(
        dto.isRecurring ?? current.isRecurring,
      );
      data.recurringCron = recurring.cron;
      data.recurringUntil = recurring.until;
      data.recurringTimezone =
        dto.recurringTimezone ?? current.recurringTimezone;
      data.nextRecurringAt = recurring.nextAt;
    }

    const listing = await this.prisma.listing.update({
      where: { id },
      data,
      include: listingInclude,
    });
    await this.invalidateSearchCache();
    return toListingResponse(listing);
  }

  async cancel(
    user: AuthUser,
    id: string,
    reason?: string,
  ): Promise<{ message: string; cancelledClaims: number }> {
    const listing = await this.prisma.listing.findUnique({
      where: { id },
      include: {
        claims: {
          where: {
            status: { in: ['PENDING', 'CONFIRMED'] },
          },
          select: { id: true, receiverId: true },
        },
      },
    });
    if (!listing) throw new NotFoundException('Listing not found');
    if (user.role !== Role.ADMIN && user.id !== listing.donorId) {
      throw new ForbiddenException('You can only cancel your own listings');
    }
    if (
      listing.status === ListingStatus.CANCELLED ||
      listing.status === ListingStatus.PICKED_UP
    ) {
      throw new BadRequestException(
        `A ${listing.status.toLowerCase()} listing cannot be cancelled`,
      );
    }

    await this.prisma.$transaction([
      this.prisma.listing.update({
        where: { id },
        data: {
          status: ListingStatus.CANCELLED,
          cancelledAt: new Date(),
          cancellationReason: reason ?? null,
          nextRecurringAt: null,
        },
      }),
      this.prisma.claim.updateMany({
        where: { id: { in: listing.claims.map((claim) => claim.id) } },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancellationReason: reason ?? 'Listing cancelled by donor',
        },
      }),
    ]);

    for (const claim of listing.claims) {
      this.events.emit(
        'claim.cancelled',
        new ClaimCancelledEvent(
          claim.id,
          listing.id,
          claim.receiverId,
          listing.donorId,
          user.role === Role.ADMIN ? 'ADMIN' : 'DONOR',
        ),
      );
    }

    await this.invalidateSearchCache();
    this.logger.log(
      `Listing ${id} cancelled by ${user.id} (${listing.claims.length} claims released)`,
    );
    return {
      message: 'Listing cancelled',
      cancelledClaims: listing.claims.length,
    };
  }

  async createRecurringInstance(
    parentId: string,
    occurrence: Date,
  ): Promise<ListingResponseDto | null> {
    const parent = await this.prisma.listing.findUnique({
      where: { id: parentId },
    });
    if (!parent || !parent.recurringCron || !parent.isRecurring) return null;

    const key = `${parent.id}:${occurrence.toISOString()}`;
    const existing = await this.prisma.listing.findUnique({
      where: { recurringInstanceKey: key },
      include: listingInclude,
    });
    if (existing) return toListingResponse(existing);

    const offsetStart = parent.pickupStart.getTime() - parent.createdAt.getTime();
    const offsetEnd = parent.pickupEnd.getTime() - parent.createdAt.getTime();
    const offsetExpiry = parent.expiresAt.getTime() - parent.createdAt.getTime();

    try {
      const instance = await this.prisma.listing.create({
        data: {
          donorId: parent.donorId,
          organizationId: parent.organizationId,
          title: parent.title,
          description: parent.description,
          category: parent.category,
          quantity: parent.quantity,
          quantityLeft: parent.quantity,
          unit: parent.unit,
          dietaryTags: parent.dietaryTags,
          allergens: parent.allergens,
          photoUrl: parent.photoUrl,
          latitude: parent.latitude,
          longitude: parent.longitude,
          address: parent.address,
          pickupInstructions: parent.pickupInstructions,
          pickupStart: new Date(occurrence.getTime() + offsetStart),
          pickupEnd: new Date(occurrence.getTime() + offsetEnd),
          expiresAt: new Date(occurrence.getTime() + offsetExpiry),
          isRecurring: false,
          recurringParentId: parent.id,
          recurringInstanceKey: key,
        },
        include: listingInclude,
      });
      await this.invalidateSearchCache();
      return toListingResponse(instance);
    } catch (error) {
      // The unique instance key makes concurrent cron runs idempotent.
      if (
        error &&
        typeof error === 'object' &&
        (error as { code?: string }).code === 'P2002'
      ) {
        return null;
      }
      throw error;
    }
  }

  async findDueRecurringTemplates(): Promise<
    Array<{ id: string; nextRecurringAt: Date }>
  > {
    const now = new Date();
    const templates = await this.prisma.listing.findMany({
      where: {
        isRecurring: true,
        recurringParentId: null,
        recurringCron: { not: null },
        nextRecurringAt: { lte: now },
        status: {
          in: [
            ListingStatus.AVAILABLE,
            ListingStatus.PARTIALLY_CLAIMED,
            ListingStatus.CLAIMED,
            ListingStatus.PICKED_UP,
            ListingStatus.EXPIRED,
          ],
        },
      },
      select: { id: true, nextRecurringAt: true },
      take: 100,
    });
    return templates
      .filter(
        (template): template is { id: string; nextRecurringAt: Date } =>
          template.nextRecurringAt !== null,
      )
      .map((template) => ({
        id: template.id,
        nextRecurringAt: template.nextRecurringAt,
      }));
  }

  async advanceRecurringTemplate(
    id: string,
    timezone: string,
    cron: string,
    until: Date | null,
    from: Date,
  ): Promise<void> {
    const next = nextCronDate(cron, from, timezone);
    const nextAt = next && (!until || next <= until) ? next : null;
    await this.prisma.listing.update({
      where: { id },
      data: {
        nextRecurringAt: nextAt,
        ...(nextAt ? {} : { isRecurring: false }),
      },
    });
  }

  async findExpiring(reminderHours: number): Promise<
    Array<{
      id: string;
      donorId: string;
      title: string;
      expiresAt: Date;
    }>
  > {
    const now = new Date();
    const threshold = new Date(now.getTime() + reminderHours * 3_600_000);
    return this.prisma.listing.findMany({
      where: {
        status: { in: ACTIVE_STATUSES },
        reminderSentAt: null,
        expiresAt: { gt: now, lte: threshold },
        quantityLeft: { gt: 0 },
      },
      select: { id: true, donorId: true, title: true, expiresAt: true },
      take: 200,
    });
  }

  async markReminderSent(id: string): Promise<void> {
    await this.prisma.listing.update({
      where: { id },
      data: { reminderSentAt: new Date() },
    });
  }

  async expireDueListings(): Promise<
    Array<{ id: string; donorId: string; title: string }>
  > {
    const now = new Date();
    const due = await this.prisma.listing.findMany({
      where: {
        status: { in: ACTIVE_STATUSES },
        expiresAt: { lte: now },
      },
      select: { id: true, donorId: true, title: true },
      take: 200,
    });

    if (due.length > 0) {
      await this.prisma.listing.updateMany({
        where: { id: { in: due.map((listing) => listing.id) } },
        data: { status: ListingStatus.EXPIRED },
      });
      await this.invalidateSearchCache();
    }
    return due;
  }

  async getTemplateForCron(
    id: string,
  ): Promise<{
    id: string;
    recurringCron: string | null;
    recurringTimezone: string;
    recurringUntil: Date | null;
    nextRecurringAt: Date | null;
  } | null> {
    return this.prisma.listing.findUnique({
      where: { id },
      select: {
        id: true,
        recurringCron: true,
        recurringTimezone: true,
        recurringUntil: true,
        nextRecurringAt: true,
      },
    });
  }

  private resolveRecurrence(dto: {
    isRecurring?: boolean;
    recurringCron?: string;
    recurringUntil?: Date;
    recurringTimezone?: string;
  }): { cron: string | null; until: Date | null; nextAt: Date | null } {
    if (!dto.isRecurring) {
      return { cron: null, until: null, nextAt: null };
    }
    if (!dto.recurringCron) {
      throw new BadRequestException(
        'recurringCron is required when isRecurring is true',
      );
    }
    const timezone = dto.recurringTimezone ?? 'UTC';
    if (!isValidCron(dto.recurringCron, timezone)) {
      throw new BadRequestException(
        'recurringCron must be a valid five-field cron expression',
      );
    }

    const now = new Date();
    if (dto.recurringUntil && dto.recurringUntil <= now) {
      throw new BadRequestException('recurringUntil must be in the future');
    }
    const nextAt = nextCronDate(dto.recurringCron, now, timezone);
    if (!nextAt) {
      throw new BadRequestException(
        'recurringCron has no future occurrences',
      );
    }
    if (dto.recurringUntil && nextAt > dto.recurringUntil) {
      return {
        cron: dto.recurringCron,
        until: dto.recurringUntil,
        nextAt: null,
      };
    }
    return {
      cron: dto.recurringCron,
      until: dto.recurringUntil ?? null,
      nextAt,
    };
  }

  private validateSchedule(
    pickupStart: Date,
    pickupEnd: Date,
    expiresAt: Date,
  ): void {
    if (pickupStart.getTime() >= pickupEnd.getTime()) {
      throw new BadRequestException('pickupStart must be before pickupEnd');
    }
    if (expiresAt.getTime() < pickupEnd.getTime()) {
      throw new BadRequestException(
        'expiresAt must be on or after pickupEnd',
      );
    }
    if (expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('expiresAt must be in the future');
    }
  }

  private assertOwner(userId: string, donorId: string): void {
    if (userId !== donorId) {
      throw new ForbiddenException('You can only modify your own listings');
    }
  }

  private searchCacheTtlSeconds(): number {
    return Number(process.env.SEARCH_CACHE_TTL_SECONDS ?? 60);
  }

  private async invalidateSearchCache(): Promise<void> {
    await this.redis.delByPrefix('listings:search:');
  }
}
