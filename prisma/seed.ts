import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import {
  ClaimStatus,
  FoodCategory,
  FoodUnit,
  ListingStatus,
  OrgStatus,
  OrgType,
  Role,
} from '../src/generated/prisma/enums.js';
import argon2 from 'argon2';
import { createHash } from 'node:crypto';

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
  }),
});

async function main(): Promise<void> {
  await prisma.$transaction([
    prisma.report.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.impactRecord.deleteMany(),
    prisma.review.deleteMany(),
    prisma.claim.deleteMany(),
    prisma.listing.deleteMany(),
    prisma.refreshToken.deleteMany(),
    prisma.user.deleteMany(),
    prisma.organization.deleteMany(),
  ]);

  const passwordHash = await argon2.hash('Password123', {
    type: argon2.argon2id,
    memoryCost: 19_456,
    timeCost: 2,
    parallelism: 1,
  });

  const admin = await prisma.user.create({
    data: {
      name: 'Platform Administrator',
      email: 'admin@foodsurplus.local',
      passwordHash,
      role: Role.ADMIN,
    },
  });

  const donor = await prisma.user.create({
    data: {
      name: 'Hope Kitchen Owner',
      email: 'donor@hopekitchen.local',
      passwordHash,
      role: Role.DONOR,
      phone: '+254700111222',
      latitude: -1.2921,
      longitude: 36.8219,
      radiusKm: 50,
    },
  });

  const organization = await prisma.organization.create({
    data: {
      ownerId: donor.id,
      name: 'Hope Kitchen',
      type: OrgType.FOOD_BANK,
      registrationNumber: 'REG-2026-0142',
      description: 'Community food bank distributing surplus food.',
      address: '12 Market Street, Nairobi',
      contactEmail: 'contact@hopekitchen.org',
      status: OrgStatus.APPROVED,
      reviewedById: admin.id,
      reviewedAt: new Date(),
    },
  });

  await prisma.user.update({
    where: { id: donor.id },
    data: { organization: { connect: { ownerId: donor.id } } },
  });

  const receiver = await prisma.user.create({
    data: {
      name: 'Community Receiver',
      email: 'receiver@community.org',
      passwordHash,
      role: Role.RECEIVER,
      phone: '+254700333444',
      latitude: -1.2991,
      longitude: 36.8219,
      radiusKm: 25,
      dietaryPrefs: ['VEGAN'],
    },
  });

  const listing = await prisma.listing.create({
    data: {
      donorId: donor.id,
      organizationId: organization.id,
      title: 'Fresh bakery surplus - 8 kg',
      description: 'Sourdough loaves and buns approaching closing time.',
      category: FoodCategory.BAKERY,
      quantity: 8,
      quantityLeft: 8,
      unit: FoodUnit.KG,
      dietaryTags: ['VEGAN'],
      allergens: ['GLUTEN'],
      latitude: -1.2921,
      longitude: 36.8219,
      address: '12 Market Street, Nairobi',
      pickupInstructions: 'Use the rear service entrance.',
      pickupStart: new Date('2026-12-10T15:00:00Z'),
      pickupEnd: new Date('2026-12-10T19:00:00Z'),
      expiresAt: new Date('2026-12-10T20:00:00Z'),
      status: ListingStatus.AVAILABLE,
    },
  });

  const pickupCode = 'HK8M2P9QX4T';
  const claim = await prisma.claim.create({
    data: {
      listingId: listing.id,
      receiverId: receiver.id,
      quantity: 3,
      status: ClaimStatus.PENDING,
      pickupCodeHash: createHash('sha256').update(pickupCode).digest('hex'),
      pickupCodeLast4: pickupCode.slice(-4),
      expiresAt: listing.pickupEnd,
    },
  });

  await prisma.listing.update({
    where: { id: listing.id },
    data: {
      quantityLeft: listing.quantity - claim.quantity,
      status: ListingStatus.PARTIALLY_CLAIMED,
    },
  });

  console.log(
    JSON.stringify({
      admin: admin.email,
      donor: donor.email,
      organization: organization.id,
      receiver: receiver.email,
      listing: listing.id,
      claim: claim.id,
      pickupCode,
    }),
  );
}

void main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
