import { ConflictException } from '@nestjs/common';
import { describe, expect, it, jest } from '@jest/globals';
import { ClaimsService } from './claims.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ConfigService } from '@nestjs/config';
import { FoodUnit, ListingStatus } from '../generated/prisma/enums.js';

describe('ClaimsService', () => {
  const listing = {
    id: 'listing-id',
    donorId: 'donor-id',
    title: 'Bakery surplus',
    quantity: 8,
    quantityLeft: 2,
    unit: FoodUnit.KG,
    status: ListingStatus.AVAILABLE,
    pickupEnd: new Date('2026-12-10T19:00:00Z'),
    expiresAt: new Date('2026-12-10T20:00:00Z'),
  };

  const tx = {
    $queryRaw: () => [listing],
    lockListing: (_id: string) => listing,
  };

  const prisma = { $transaction: jest.fn() };
  const service = new ClaimsService(
    prisma as unknown as PrismaService,
    new EventEmitter2(),
    { getOrThrow: () => 20 } as unknown as ConfigService,
  );

  it('rejects claims larger than the remaining quantity', async () => {
    prisma.$transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) =>
      callback(tx),
    );

    const promise = service.create('receiver-id', 'listing-id', {
      listingId: 'listing-id',
      quantity: 5,
      note: undefined,
    });
    const error = await promise.catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ConflictException);
  });
});
