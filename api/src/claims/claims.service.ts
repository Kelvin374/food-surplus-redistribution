import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import * as QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import {
  ClaimStatus,
  FoodUnit,
  ListingStatus,
  OrgStatus,
  Role,
} from '../generated/prisma/enums.js';
import type { AuthUser } from '../common/types/auth-user.js';
import {
  generatePickupCode,
  safeEqualHex,
  sha256,
} from '../common/utils/crypto.util.js';
import {
  isUniqueConstraintError,
  paginated,
  type PaginatedResult,
} from '../common/utils/pagination.util.js';
import {
  ClaimCancelledEvent,
  ClaimCompletedEvent,
  ClaimConfirmedEvent,
  ClaimCreatedEvent,
  ClaimExpiredEvent,
  UserSuspendedEvent,
} from '../events/domain-events.js';
import { toClaimResponse } from './mappers/claim.mapper.js';
import type { ClaimWithRelations } from './mappers/claim.mapper.js';
import type {
  CancelClaimDto,
  ClaimQueryDto,
  CompleteClaimDto,
  CreateClaimDto,
} from './dto/create-claim.dto.js';
import type { ClaimResponseDto } from './dto/claim-response.dto.js';

const EPSILON = 1e-9;

const claimInclude = {
  listing: { include: { donor: { include: { organization: true } } } },
  receiver: { include: { organization: true } },
} as const;

interface LockedListing {
  id: string;
  donorId: string;
  title: string;
  quantity: number;
  quantityLeft: number;
  unit: FoodUnit;
  status: ListingStatus;
  pickupEnd: Date;
  expiresAt: Date;
}

interface LockedClaim {
  id: string;
  listingId: string;
  receiverId: string;
  quantity: number;
  status: ClaimStatus;
  pickupCodeHash: string;
  expiresAt: Date;
}

interface ExpireOutcome {
  claimId: string;
  listingId: string;
  receiverId: string;
  donorId: string;
  noShow: boolean;
  suspended?: { reason: string; until: Date };
}

@Injectable()
export class ClaimsService {
  private readonly logger = new Logger(ClaimsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
    private readonly config: ConfigService,
  ) {}

  async create(
    receiverId: string,
    listingId: string,
    dto: CreateClaimDto,
  ): Promise<ClaimResponseDto> {
    let lastError: unknown;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        const { claim, pickupCode } = await this.prisma.$transaction(
          async (tx) => {
            const listing = await this.lockListing(tx, listingId);
            if (listing.donorId === receiverId) {
              throw new ForbiddenException('You cannot claim your own listing');
            }
            if (
              listing.status !== ListingStatus.AVAILABLE &&
              listing.status !== ListingStatus.PARTIALLY_CLAIMED
            ) {
              throw new ConflictException(
                'This listing is no longer available for claims',
              );
            }
            if (listing.quantityLeft + EPSILON < dto.quantity) {
              throw new ConflictException(
                `Only ${listing.quantityLeft} ${listing.unit} remains available`,
              );
            }

            const expiresAt = new Date(
              Math.min(
                listing.pickupEnd.getTime(),
                listing.expiresAt.getTime(),
              ),
            );
            if (expiresAt.getTime() <= Date.now()) {
              throw new BadRequestException(
                'The pickup window for this listing has already closed',
              );
            }

            await this.assertBulkClaimAllowed(tx, receiverId, dto.quantity);

            const pickupCode = generatePickupCode();
            const quantityLeft = Math.max(
              0,
              listing.quantityLeft - dto.quantity,
            );

            const claim = await tx.claim.create({
              data: {
                listingId,
                receiverId,
                quantity: dto.quantity,
                note: dto.note,
                expiresAt,
                pickupCodeHash: sha256(pickupCode),
                pickupCodeLast4: pickupCode.slice(-4),
              },
              include: claimInclude,
            });

            await tx.listing.update({
              where: { id: listingId },
              data: {
                quantityLeft,
                status:
                  quantityLeft <= EPSILON
                    ? ListingStatus.CLAIMED
                    : ListingStatus.PARTIALLY_CLAIMED,
              },
            });

            return { claim, pickupCode };
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
        );

        this.events.emit(
          'claim.created',
          new ClaimCreatedEvent(
            claim.id,
            claim.listingId,
            claim.receiverId,
            claim.listing.donorId,
            claim.quantity,
          ),
        );
        return toClaimResponse(claim, {
          pickupCode,
          pickupQrDataUrl: await this.qrDataUrl(pickupCode),
        });
      } catch (error) {
        lastError = error;
        if (isUniqueConstraintError(error, 'pickupCodeHash')) continue;
        throw error;
      }
    }

    this.logger.error(
      `Could not allocate a unique pickup code after retries for listing ${listingId}`,
      lastError instanceof Error ? lastError.stack : String(lastError),
    );
    throw new ServiceUnavailableException(
      'Could not create the claim; please retry',
    );
  }

  async listMine(
    user: AuthUser | undefined,
    dto: ClaimQueryDto,
  ): Promise<PaginatedResult<ClaimResponseDto>> {
    const where: Prisma.ClaimWhereInput =
      user?.role === Role.ADMIN
        ? {}
        : user?.role === Role.DONOR
          ? { listing: { donorId: user.id } }
          : user
            ? { receiverId: user.id }
            : {};

    if (dto.status) where.status = dto.status;

    const [items, total] = await Promise.all([
      this.prisma.claim.findMany({
        where,
        include: claimInclude,
        orderBy: { createdAt: 'desc' },
        skip: (dto.page - 1) * dto.limit,
        take: dto.limit,
      }),
      this.prisma.claim.count({ where }),
    ]);

    return paginated(
      items.map((claim) => toClaimResponse(claim)),
      total,
      dto.page,
      dto.limit,
    );
  }

  async getById(user: AuthUser, id: string): Promise<ClaimResponseDto> {
    const claim = await this.prisma.claim.findUnique({
      where: { id },
      include: claimInclude,
    });
    if (!claim) throw new NotFoundException('Claim not found');
    this.assertCanView(user, claim);
    return toClaimResponse(claim);
  }

  async confirm(user: AuthUser, id: string): Promise<ClaimResponseDto> {
    const claim = await this.prisma.claim.findUnique({
      where: { id },
      include: claimInclude,
    });
    if (!claim) throw new NotFoundException('Claim not found');
    this.assertDonorOrAdmin(user, claim.listing.donorId);

    if (claim.status !== ClaimStatus.PENDING) {
      throw new ConflictException(
        `Only PENDING claims can be confirmed (current: ${claim.status})`,
      );
    }
    if (claim.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('This claim has already expired');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.claim.updateMany({
        where: { id, status: ClaimStatus.PENDING },
        data: { status: ClaimStatus.CONFIRMED, confirmedAt: new Date() },
      });
      if (result.count !== 1) {
        throw new ConflictException(
          'The claim was changed by another request; refresh and retry',
        );
      }
      return tx.claim.findUniqueOrThrow({
        where: { id },
        include: claimInclude,
      });
    });

    this.events.emit(
      'claim.confirmed',
      new ClaimConfirmedEvent(
        updated.id,
        updated.listingId,
        updated.receiverId,
        updated.listing.donorId,
      ),
    );
    return toClaimResponse(updated);
  }

  async complete(
    user: AuthUser,
    id: string,
    dto: CompleteClaimDto,
  ): Promise<ClaimResponseDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const preview = await tx.claim.findUnique({
        where: { id },
        select: { listingId: true },
      });
      if (!preview) throw new NotFoundException('Claim not found');

      // Lock the listing first, then the claim, matching cancellation order.
      const listing = await this.lockListing(tx, preview.listingId);
      const claim = await this.lockClaim(tx, id);
      this.assertDonorOrAdmin(user, listing.donorId);

      if (
        claim.status !== ClaimStatus.PENDING &&
        claim.status !== ClaimStatus.CONFIRMED
      ) {
        throw new ConflictException(
          `This claim can no longer be completed (current: ${claim.status})`,
        );
      }
      if (claim.expiresAt.getTime() <= Date.now()) {
        throw new BadRequestException(
          'This claim has expired; the receiver can no longer collect it',
        );
      }

      const submittedHash = sha256(dto.pickupCode.trim().toUpperCase());
      if (!safeEqualHex(submittedHash, claim.pickupCodeHash)) {
        throw new BadRequestException('Invalid pickup code');
      }

      const completed = await tx.claim.update({
        where: { id },
        data: { status: ClaimStatus.COMPLETED, completedAt: new Date() },
        include: claimInclude,
      });

      if (listing.quantityLeft <= EPSILON) {
        await tx.listing.update({
          where: { id: listing.id },
          data: { status: ListingStatus.PICKED_UP },
        });
      }

      return completed;
    });

    this.events.emit(
      'claim.completed',
      new ClaimCompletedEvent(
        updated.id,
        updated.listingId,
        updated.receiverId,
        updated.listing.donorId,
      ),
    );
    return toClaimResponse(updated);
  }

  async cancel(
    user: AuthUser,
    id: string,
    dto: CancelClaimDto,
  ): Promise<ClaimResponseDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const preview = await tx.claim.findUnique({
        where: { id },
        select: { listingId: true },
      });
      if (!preview) throw new NotFoundException('Claim not found');

      const listing = await this.lockListing(tx, preview.listingId);
      const claim = await this.lockClaim(tx, id);
      this.assertParticipant(user, claim.receiverId, listing.donorId);

      if (
        claim.status !== ClaimStatus.PENDING &&
        claim.status !== ClaimStatus.CONFIRMED
      ) {
        throw new ConflictException(
          `This claim cannot be cancelled (current: ${claim.status})`,
        );
      }

      const restoredLeft = Math.min(
        listing.quantity,
        listing.quantityLeft + claim.quantity,
      );
      let listingStatus = listing.status;
      if (
        listing.status !== ListingStatus.CANCELLED &&
        listing.status !== ListingStatus.EXPIRED
      ) {
        listingStatus =
          restoredLeft <= EPSILON
            ? ListingStatus.CLAIMED
            : restoredLeft + EPSILON >= listing.quantity
              ? ListingStatus.AVAILABLE
              : ListingStatus.PARTIALLY_CLAIMED;
      }

      const cancelled = await tx.claim.update({
        where: { id },
        data: {
          status: ClaimStatus.CANCELLED,
          cancelledAt: new Date(),
          cancellationReason: dto.reason ?? null,
        },
        include: claimInclude,
      });

      await tx.listing.update({
        where: { id: listing.id },
        data: { quantityLeft: restoredLeft, status: listingStatus },
      });

      return cancelled;
    });

    this.events.emit(
      'claim.cancelled',
      new ClaimCancelledEvent(
        updated.id,
        updated.listingId,
        updated.receiverId,
        updated.listing.donorId,
        user.role === Role.ADMIN
          ? 'ADMIN'
          : user.id === updated.receiverId
            ? 'RECEIVER'
            : 'DONOR',
      ),
    );
    return toClaimResponse(updated);
  }

  async rotatePickupCode(
    user: AuthUser,
    id: string,
  ): Promise<{ pickupCode: string; pickupQrDataUrl: string | undefined }> {
    const claim = await this.prisma.claim.findUnique({
      where: { id },
      include: claimInclude,
    });
    if (!claim) throw new NotFoundException('Claim not found');
    this.assertCanView(user, claim);

    if (
      claim.status !== ClaimStatus.PENDING &&
      claim.status !== ClaimStatus.CONFIRMED
    ) {
      throw new ConflictException(
        'A pickup code can only be rotated for an active claim',
      );
    }

    const pickupCode = generatePickupCode();
    await this.prisma.claim.update({
      where: { id },
      data: {
        pickupCodeHash: sha256(pickupCode),
        pickupCodeLast4: pickupCode.slice(-4),
      },
    });

    return {
      pickupCode,
      pickupQrDataUrl: await this.qrDataUrl(pickupCode),
    };
  }

  async expireDueClaims(): Promise<number> {
    const now = new Date();
    const due = await this.prisma.claim.findMany({
      where: {
        status: { in: [ClaimStatus.PENDING, ClaimStatus.CONFIRMED] },
        expiresAt: { lte: now },
      },
      select: { id: true },
      take: 200,
      orderBy: { expiresAt: 'asc' },
    });

    const events: ExpireOutcome[] = [];

    for (const item of due) {
      try {
        const outcome = await this.expireOne(item.id);
        if (outcome) events.push(outcome);
      } catch (error) {
        this.logger.error(
          `Failed to expire claim ${item.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    for (const event of events) {
      this.events.emit(
        'claim.expired',
        new ClaimExpiredEvent(
          event.claimId,
          event.listingId,
          event.receiverId,
          event.donorId,
          event.noShow,
        ),
      );
      if (event.suspended) {
        this.events.emit(
          'user.suspended',
          new UserSuspendedEvent(
            event.receiverId,
            event.suspended.reason,
            event.suspended.until,
          ),
        );
      }
    }

    if (events.length > 0) {
      this.logger.log(
        `Expired ${events.length} claims (${events.filter((event) => event.noShow).length} no-shows)`,
      );
    }
    return events.length;
  }

  private async expireOne(claimId: string): Promise<ExpireOutcome | null> {
    const threshold = this.config.getOrThrow<number>(
      'claims.noShowSuspensionThreshold',
    );
    const suspensionDays = this.config.getOrThrow<number>(
      'claims.noShowSuspensionDays',
    );

    return this.prisma.$transaction(async (tx) => {
      const preview = await tx.claim.findUnique({
        where: { id: claimId },
        select: { listingId: true },
      });
      if (!preview) return null;

      const listing = await this.lockListing(tx, preview.listingId);
      const claim = await this.lockClaim(tx, claimId);
      if (
        claim.status !== ClaimStatus.PENDING &&
        claim.status !== ClaimStatus.CONFIRMED
      ) {
        return null;
      }
      if (claim.expiresAt.getTime() > Date.now()) return null;

      const noShow = claim.status === ClaimStatus.CONFIRMED;
      await tx.claim.update({
        where: { id: claimId },
        data: {
          status: noShow ? ClaimStatus.NO_SHOW : ClaimStatus.EXPIRED,
          cancellationReason: noShow ? 'No-show at pickup' : 'Pickup expired',
        },
      });

      const restoredLeft = Math.min(
        listing.quantity,
        listing.quantityLeft + claim.quantity,
      );
      if (
        listing.status !== ListingStatus.CANCELLED &&
        listing.status !== ListingStatus.PICKED_UP
      ) {
        await tx.listing.update({
          where: { id: listing.id },
          data: {
            quantityLeft: restoredLeft,
            status:
              listing.expiresAt.getTime() <= Date.now()
                ? ListingStatus.EXPIRED
                : restoredLeft + EPSILON >= listing.quantity
                  ? ListingStatus.AVAILABLE
                  : ListingStatus.PARTIALLY_CLAIMED,
          },
        });
      }

      let suspended: ExpireOutcome['suspended'];
      if (noShow) {
        const user = await tx.user.update({
          where: { id: claim.receiverId },
          data: { noShowCount: { increment: 1 } },
          select: { noShowCount: true, isSuspended: true },
        });

        if (!user.isSuspended && user.noShowCount >= threshold) {
          const until = new Date(
            Date.now() + suspensionDays * 24 * 60 * 60 * 1000,
          );
          const reason = `${user.noShowCount} unexcused pickup no-shows`;
          await tx.user.update({
            where: { id: claim.receiverId },
            data: {
              isSuspended: true,
              suspendedUntil: until,
              suspensionReason: reason,
            },
          });
          await tx.refreshToken.updateMany({
            where: { userId: claim.receiverId, revokedAt: null },
            data: { revokedAt: new Date() },
          });
          suspended = { reason, until };
        }
      }

      return {
        claimId,
        listingId: listing.id,
        receiverId: claim.receiverId,
        donorId: listing.donorId,
        noShow,
        ...(suspended ? { suspended } : {}),
      };
    });
  }

  private async assertBulkClaimAllowed(
    tx: Prisma.TransactionClient,
    receiverId: string,
    quantity: number,
  ): Promise<void> {
    const threshold = this.config.getOrThrow<number>('claims.bulkThreshold');
    if (threshold <= 0 || quantity <= threshold) return;

    const organization = await tx.organization.findUnique({
      where: { ownerId: receiverId },
      select: { status: true },
    });
    if (organization?.status !== OrgStatus.APPROVED) {
      throw new ForbiddenException(
        `Claims above ${threshold} require an APPROVED organization profile`,
      );
    }
  }

  private async lockListing(
    tx: Prisma.TransactionClient,
    id: string,
  ): Promise<LockedListing> {
    const rows = await tx.$queryRaw<LockedListing[]>(Prisma.sql`
      SELECT "id", "donorId", "title", "quantity", "quantityLeft", "unit",
             "status", "pickupEnd", "expiresAt"
      FROM "Listing"
      WHERE "id" = ${id}::uuid
      FOR UPDATE
    `);
    const listing = rows[0];
    if (!listing) throw new NotFoundException('Listing not found');
    return listing;
  }

  private async lockClaim(
    tx: Prisma.TransactionClient,
    id: string,
  ): Promise<LockedClaim> {
    const rows = await tx.$queryRaw<LockedClaim[]>(Prisma.sql`
      SELECT "id", "listingId", "receiverId", "quantity", "status",
             "pickupCodeHash", "expiresAt"
      FROM "Claim"
      WHERE "id" = ${id}::uuid
      FOR UPDATE
    `);
    const claim = rows[0];
    if (!claim) throw new NotFoundException('Claim not found');
    return claim;
  }

  private assertDonorOrAdmin(user: AuthUser, donorId: string): void {
    if (user.role !== Role.ADMIN && user.id !== donorId) {
      throw new ForbiddenException(
        'Only the donating organization can perform this action',
      );
    }
  }

  private assertParticipant(
    user: AuthUser,
    receiverId: string,
    donorId: string,
  ): void {
    if (
      user.role !== Role.ADMIN &&
      user.id !== receiverId &&
      user.id !== donorId
    ) {
      throw new ForbiddenException('You cannot access this claim');
    }
  }

  private assertCanView(user: AuthUser, claim: ClaimWithRelations): void {
    this.assertParticipant(user, claim.receiverId, claim.listing.donorId);
  }

  private async qrDataUrl(code: string): Promise<string | undefined> {
    try {
      return await QRCode.toDataURL(code, {
        errorCorrectionLevel: 'M',
        margin: 1,
        width: 280,
      });
    } catch (error) {
      this.logger.warn(
        `Could not generate QR code: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return undefined;
    }
  }
}
