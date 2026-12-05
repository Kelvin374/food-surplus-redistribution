import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { ClaimCompletedEvent } from '../events/domain-events.js';

const KG_PER_ITEM = 0.5;

@Injectable()
export class ImpactService {
  private readonly logger = new Logger(ImpactService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
    private readonly config: ConfigService,
  ) {}

  async record(event: ClaimCompletedEvent): Promise<void> {
    const claim = await this.prisma.claim.findUnique({
      where: { id: event.claimId },
      include: { listing: { include: { organization: true } } },
    });
    if (!claim || claim.status !== 'COMPLETED') {
      return;
    }

    const kgSaved = this.kgFor(claim.listing.unit, claim.quantity);
    const mealsSaved = kgSaved > 0
      ? kgSaved / this.config.getOrThrow<number>('impact.kgPerMeal')
      : 0;
    const co2Avoided = kgSaved * this.config.getOrThrow<number>(
      'impact.co2PerKgFood',
    );

    try {
      await this.prisma.impactRecord.upsert({
        where: { claimId: event.claimId },
        create: {
          claimId: event.claimId,
          donorId: event.donorId,
          receiverId: event.receiverId,
          listingId: event.listingId,
          kgSaved,
          mealsSaved,
          co2Avoided,
        },
        update: {
          kgSaved,
          mealsSaved,
          co2Avoided,
        },
      });
    } catch (error) {
      this.logger.warn(
        `Failed to record impact for claim ${event.claimId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  async getMyRecords(userId: string) {
    const records = await this.prisma.impactRecord.findMany({
      where: { OR: [{ donorId: userId }, { receiverId: userId }] },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const mapped = records.map((record) => ({
      ...record,
      kgSaved: Number(record.kgSaved),
      mealsSaved: Number(record.mealsSaved),
      co2Avoided: Number(record.co2Avoided),
    }));

    const totals = await this.prisma.impactRecord.aggregate({
      where: { OR: [{ donorId: userId }, { receiverId: userId }] },
      _sum: { kgSaved: true, mealsSaved: true, co2Avoided: true },
      _count: { _all: true },
    });

    return {
      records: mapped,
      totals: {
        donations: totals._count._all,
        kgSaved: Number(totals._sum.kgSaved ?? 0),
        mealsSaved: Number(totals._sum.mealsSaved ?? 0),
        co2Avoided: Number(totals._sum.co2Avoided ?? 0),
      },
    };
  }

  async getMetrics(where: Prisma.ImpactRecordWhereInput = {}) {
    const [aggregate, records, platform] = await Promise.all([
      this.prisma.impactRecord.aggregate({
        where,
        _sum: { kgSaved: true, mealsSaved: true, co2Avoided: true },
        _count: { _all: true },
      }),
      this.prisma.impactRecord.findMany({
        where,
        select: {
          donorId: true,
          receiverId: true,
          kgSaved: true,
          mealsSaved: true,
          co2Avoided: true,
          createdAt: true,
          listing: { select: { category: true } },
        },
      }),
      this.prisma.impactRecord.aggregate({
        _sum: { kgSaved: true, mealsSaved: true, co2Avoided: true },
      }),
    ]);

    const totals = {
      kgSaved: Number(aggregate._sum.kgSaved ?? 0),
      mealsSaved: Number(aggregate._sum.mealsSaved ?? 0),
      co2Avoided: Number(aggregate._sum.co2Avoided ?? 0),
    };
    const byMonth = new Map<
      string,
      { period: string; kgSaved: number; mealsSaved: number; co2Avoided: number }
    >();
    const byCategory = new Map<
      string,
      { category: string; kgSaved: number; mealsSaved: number; count: number }
    >();
    const donors = new Set<string>();
    const receivers = new Set<string>();

    for (const record of records) {
      donors.add(record.donorId);
      receivers.add(record.receiverId);

      const createdAt = new Date(record.createdAt);
      const monthKey = `${createdAt.getUTCFullYear()}-${String(createdAt.getUTCMonth()).padStart(2, '0')}`;
      const month = byMonth.get(monthKey) ?? {
        period: createdAt.toLocaleString('en-US', {
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC',
        }),
        kgSaved: 0,
        mealsSaved: 0,
        co2Avoided: 0,
      };
      month.kgSaved += Number(record.kgSaved);
      month.mealsSaved += Number(record.mealsSaved);
      month.co2Avoided += Number(record.co2Avoided);
      byMonth.set(monthKey, month);

      const category = record.listing?.category ?? 'OTHER';
      const bucket = byCategory.get(category) ?? {
        category,
        kgSaved: 0,
        mealsSaved: 0,
        count: 0,
      };
      bucket.kgSaved += Number(record.kgSaved);
      bucket.mealsSaved += Number(record.mealsSaved);
      bucket.count += 1;
      byCategory.set(category, bucket);
    }

    return {
      totals,
      platformTotals: {
        kgSaved: Number(platform._sum.kgSaved ?? 0),
        mealsSaved: Number(platform._sum.mealsSaved ?? 0),
        co2Avoided: Number(platform._sum.co2Avoided ?? 0),
      },
      totalPickups: aggregate._count._all,
      activeDonors: donors.size,
      activeReceivers: receivers.size,
      timeline: [...byMonth.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([, point]) => point),
      byCategory: [...byCategory.values()].sort((a, b) => b.kgSaved - a.kgSaved),
    };
  }

  async getSummary(): Promise<{
    totalDonations: number;
    totalKgSaved: number;
    totalMealsSaved: number;
    totalCo2Avoided: number;
    firstDonationAt: Date;
    lastDonationAt: Date;
  }> {
    const aggregate = await this.prisma.impactRecord.aggregate({
      _sum: { kgSaved: true, mealsSaved: true, co2Avoided: true },
      _count: { _all: true },
      _min: { createdAt: true },
      _max: { createdAt: true },
    });

    const first = aggregate._min.createdAt;
    const last = aggregate._max.createdAt;
    if (!first || !last) {
      return {
        totalDonations: 0,
        totalKgSaved: 0,
        totalMealsSaved: 0,
        totalCo2Avoided: 0,
        firstDonationAt: new Date(0),
        lastDonationAt: new Date(0),
      };
    }

    return {
      totalDonations: aggregate._count._all,
      totalKgSaved: Number(aggregate._sum.kgSaved ?? 0),
      totalMealsSaved: Number(aggregate._sum.mealsSaved ?? 0),
      totalCo2Avoided: Number(aggregate._sum.co2Avoided ?? 0),
      firstDonationAt: first,
      lastDonationAt: last,
    };
  }

  private kgFor(unit: string, quantity: number): number {
    switch (unit) {
      case 'KG':
        return quantity;
      case 'G':
        return quantity / 1000;
      case 'LITRES':
        return quantity * this.config.getOrThrow<number>('impact.kgPerLitre');
      case 'ML':
        return (quantity / 1000) * this.config.getOrThrow<number>('impact.kgPerLitre');
      case 'PORTIONS':
        return quantity * this.config.getOrThrow<number>('impact.kgPerPortion');
      case 'MEALS':
        return quantity * this.config.getOrThrow<number>('impact.kgPerMeal');
      case 'ITEMS':
        return quantity * KG_PER_ITEM;
      case 'BOXES':
        return quantity * KG_PER_ITEM;
      default:
        return quantity * KG_PER_ITEM;
    }
  }
}
