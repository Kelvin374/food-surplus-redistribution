import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import argon2 from 'argon2';
import { createHash } from 'node:crypto';
import { PrismaClient } from '../src/generated/prisma/client.js';
import {
  ClaimStatus,
  FoodCategory,
  FoodUnit,
  ListingStatus,
  NotificationType,
  OrgStatus,
  OrgType,
  ReportStatus,
  ReportTarget,
  Role,
} from '../src/generated/prisma/enums.js';

/**
 * Rich test data for the Food Surplus Redistribution Platform (Nairobi).
 *
 * Usage:
 *   npx prisma db seed                 -> removes ONLY previously seeded users, then re-creates them
 *   SEED_RESET=true npx prisma db seed -> wipes EVERY table first (never on a shared database!)
 *
 * All accounts use the password: Password123
 */

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: (process.env.DIRECT_URL ?? process.env.DATABASE_URL)!,
  }),
});

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const now = Date.now();
const inHours = (n: number) => new Date(now + n * HOUR);
const daysAgo = (n: number) => new Date(now - n * DAY);

const sha256 = (v: string) => createHash('sha256').update(v, 'utf8').digest('hex');
const KG_PER_MEAL = 0.4;
const CO2_PER_KG = 2.5;

// Known pickup codes so you can test "complete handover" by hand.
export const CODES = {
  pending: 'PEND8K2M9X',
  confirmed: 'CONF4T7Q2N',
  confirmedSecond: 'CONF9R3W5H',
};

const SEED_EMAILS = [
  'admin@foodsurplus.local',
  'donor@hopekitchen.local',
  'receiver@community.org',
  'bakery@seed.test',
  'supermarket@seed.test',
  'grocer@seed.test',
  'donor.solo@seed.test',
  'shelter@seed.test',
  'halal.receiver@seed.test',
  'noshow@seed.test',
  'suspended@seed.test',
  'volunteer@seed.test',
];

async function clean(): Promise<void> {
  if (process.env.SEED_RESET === 'true') {
    await prisma.$transaction([
      prisma.report.deleteMany(),
      prisma.notification.deleteMany(),
      prisma.impactRecord.deleteMany(),
      prisma.review.deleteMany(),
      prisma.claim.deleteMany(),
      prisma.listing.deleteMany(),
      prisma.refreshToken.deleteMany(),
      prisma.organization.deleteMany(),
      prisma.user.deleteMany(),
    ]);
    return;
  }
  // Safe mode: reports have no FK to the target, so remove ours first.
  const users = await prisma.user.findMany({
    where: { email: { in: SEED_EMAILS } },
    select: { id: true },
  });
  const ids = users.map((u) => u.id);
  if (ids.length) {
    await prisma.report.deleteMany({
      where: { OR: [{ reporterId: { in: ids } }, { targetId: { in: ids } }] },
    });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  }
}

async function main(): Promise<void> {
  await clean();

  const passwordHash = await argon2.hash('Password123', {
    type: argon2.argon2id,
    memoryCost: 19_456,
    timeCost: 2,
    parallelism: 1,
  });

  // ------------------------------------------------------------------ USERS
  const mkUser = (
    name: string,
    email: string,
    role: Role,
    lat: number | null,
    lng: number | null,
    extra: Record<string, unknown> = {},
  ) =>
    prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role,
        latitude: lat,
        longitude: lng,
        radiusKm: 15,
        phone: '+2547' + Math.floor(10_000_000 + Math.random() * 89_999_999),
        ...extra,
      },
    });

  const admin = await mkUser('Platform Administrator', 'admin@foodsurplus.local', Role.ADMIN, null, null);

  // Donors (Nairobi neighbourhoods)
  const hope = await mkUser('Hope Kitchen Owner', 'donor@hopekitchen.local', Role.DONOR, -1.2921, 36.8219, { radiusKm: 50 }); // CBD
  const bakery = await mkUser('Mama Njeri', 'bakery@seed.test', Role.DONOR, -1.2634, 36.8029); // Westlands
  const market = await mkUser('Savanna Supermarket Manager', 'supermarket@seed.test', Role.DONOR, -1.3192, 36.7041); // Karen side
  const grocer = await mkUser('Green Grocer Owner', 'grocer@seed.test', Role.DONOR, -1.2195, 36.8979); // Kasarani
  const solo = await mkUser('Individual Donor (no organization)', 'donor.solo@seed.test', Role.DONOR, -1.3001, 36.7819);

  // Receivers
  const receiver = await mkUser('Community Receiver', 'receiver@community.org', Role.RECEIVER, -1.2991, 36.8219, { radiusKm: 25, dietaryPrefs: ['VEGAN'] });
  const shelter = await mkUser('Kibera Shelter Coordinator', 'shelter@seed.test', Role.RECEIVER, -1.3133, 36.7889, { radiusKm: 20 });
  const halal = await mkUser('Halal Household', 'halal.receiver@seed.test', Role.RECEIVER, -1.2741, 36.8142, { dietaryPrefs: ['HALAL', 'NO_PORK'] });
  const noshow = await mkUser('Often Late Receiver', 'noshow@seed.test', Role.RECEIVER, -1.2900, 36.8000, { noShowCount: 2 });
  const suspended = await mkUser('Suspended Receiver', 'suspended@seed.test', Role.RECEIVER, -1.2800, 36.8100, {
    isSuspended: true,
    suspensionReason: 'Repeated no-shows (seed data)',
    suspendedUntil: inHours(24 * 14),
    noShowCount: 3,
  });
  await mkUser('Volunteer Driver', 'volunteer@seed.test', Role.VOLUNTEER, -1.2850, 36.8150);

  // ---------------------------------------------------------- ORGANIZATIONS
  const mkOrg = (ownerId: string, name: string, type: OrgType, status: OrgStatus, extra: Record<string, unknown> = {}) =>
    prisma.organization.create({
      data: {
        ownerId,
        name,
        type,
        status,
        description: `${name} (seed data)`,
        contactEmail: 'info@' + name.toLowerCase().replace(/[^a-z]/g, '') + '.org',
        ...(status !== OrgStatus.PENDING ? { reviewedById: admin.id, reviewedAt: daysAgo(10) } : {}),
        ...extra,
      },
    });

  const hopeOrg = await mkOrg(hope.id, 'Hope Kitchen', OrgType.FOOD_BANK, OrgStatus.APPROVED, { address: '12 Market Street, Nairobi', registrationNumber: 'REG-2026-0142' });
  const bakeryOrg = await mkOrg(bakery.id, "Mama Njeri's Bakery", OrgType.BAKERY, OrgStatus.APPROVED, { address: 'Westlands, Nairobi' });
  const marketOrg = await mkOrg(market.id, 'Savanna Supermarket', OrgType.SUPERMARKET, OrgStatus.APPROVED, { address: 'Karen, Nairobi' });
  await mkOrg(grocer.id, 'Green Grocer', OrgType.GROCERY, OrgStatus.PENDING, { address: 'Kasarani, Nairobi' }); // test admin approval
  await mkOrg(shelter.id, 'Kibera Community Shelter', OrgType.SHELTER, OrgStatus.APPROVED, { address: 'Kibera, Nairobi' });
  await mkOrg(noshow.id, 'Late Receiver Group', OrgType.INDIVIDUAL, OrgStatus.REJECTED, { reviewNote: 'Missing registration document (seed data)' });

  // ---------------------------------------------------------------- LISTINGS
  type L = {
    donor: { id: string };
    org?: { id: string };
    title: string;
    description: string;
    category: FoodCategory;
    quantity: number;
    left: number;
    unit: FoodUnit;
    tags?: string[];
    allergens?: string[];
    lat: number;
    lng: number;
    address: string;
    status: ListingStatus;
    start: Date;
    end: Date;
    expires: Date;
    extra?: Record<string, unknown>;
  };

  const mkListing = (l: L) =>
    prisma.listing.create({
      data: {
        donorId: l.donor.id,
        organizationId: l.org?.id ?? null,
        title: l.title,
        description: l.description,
        category: l.category,
        quantity: l.quantity,
        quantityLeft: l.left,
        unit: l.unit,
        dietaryTags: l.tags ?? [],
        allergens: l.allergens ?? [],
        latitude: l.lat,
        longitude: l.lng,
        address: l.address,
        pickupInstructions: 'Ask for the duty manager at the back entrance.',
        pickupStart: l.start,
        pickupEnd: l.end,
        expiresAt: l.expires,
        status: l.status,
        ...(l.extra ?? {}),
      },
    });

  // Open listings (all in the future so they appear in search)
  const bread = await mkListing({ donor: bakery, org: bakeryOrg, title: 'Fresh bread and buns, 10 kg', description: 'Unsold loaves from today.', category: FoodCategory.BAKERY, quantity: 10, left: 10, unit: FoodUnit.KG, tags: ['VEGETARIAN'], allergens: ['GLUTEN', 'EGGS'], lat: -1.2634, lng: 36.8029, address: 'Westlands, Nairobi', status: ListingStatus.AVAILABLE, start: inHours(1), end: inHours(5), expires: inHours(6) });
  const veg = await mkListing({ donor: market, org: marketOrg, title: 'Mixed vegetables, 25 kg', description: 'Cosmetically imperfect produce.', category: FoodCategory.PRODUCE, quantity: 25, left: 25, unit: FoodUnit.KG, tags: ['VEGAN', 'GLUTEN_FREE', 'ORGANIC'], lat: -1.3192, lng: 36.7041, address: 'Karen, Nairobi', status: ListingStatus.AVAILABLE, start: inHours(2), end: inHours(8), expires: inHours(10) });
  const meals = await mkListing({ donor: hope, org: hopeOrg, title: 'Cooked meals (rice and beans), 40 portions', description: 'Prepared this afternoon.', category: FoodCategory.PREPARED_MEALS, quantity: 40, left: 40, unit: FoodUnit.PORTIONS, tags: ['VEGAN', 'HALAL'], lat: -1.2921, lng: 36.8219, address: '12 Market Street, Nairobi', status: ListingStatus.AVAILABLE, start: inHours(1), end: inHours(4), expires: inHours(5) });
  await mkListing({ donor: market, org: marketOrg, title: 'Milk and yoghurt, 30 litres', description: 'Short-dated dairy, still safe.', category: FoodCategory.DAIRY, quantity: 30, left: 30, unit: FoodUnit.LITRES, tags: ['VEGETARIAN', 'HALAL'], allergens: ['DAIRY'], lat: -1.3192, lng: 36.7041, address: 'Karen, Nairobi', status: ListingStatus.AVAILABLE, start: inHours(1), end: inHours(6), expires: inHours(7) });
  await mkListing({ donor: solo, title: 'Home-cooked pilau, 12 portions', description: 'Cooked for an event, leftovers.', category: FoodCategory.PREPARED_MEALS, quantity: 12, left: 12, unit: FoodUnit.PORTIONS, tags: ['HALAL', 'NO_PORK'], lat: -1.3001, lng: 36.7819, address: 'Lang\'ata, Nairobi', status: ListingStatus.AVAILABLE, start: inHours(1), end: inHours(3), expires: inHours(4) });
  await mkListing({ donor: grocer, title: 'Canned beans and pasta, 15 boxes', description: 'Pantry goods, packaging damaged.', category: FoodCategory.PANTRY, quantity: 15, left: 15, unit: FoodUnit.BOXES, tags: ['VEGAN'], lat: -1.2195, lng: 36.8979, address: 'Kasarani, Nairobi', status: ListingStatus.AVAILABLE, start: inHours(3), end: inHours(24), expires: inHours(48) });
  // Far away (Mombasa), to test radius filtering
  await mkListing({ donor: solo, title: 'Mombasa surplus bananas, 20 kg', description: 'Far from Nairobi: should NOT appear in a 15 km Nairobi search.', category: FoodCategory.PRODUCE, quantity: 20, left: 20, unit: FoodUnit.KG, tags: ['VEGAN'], lat: -4.0435, lng: 39.6682, address: 'Mombasa', status: ListingStatus.AVAILABLE, start: inHours(1), end: inHours(8), expires: inHours(12) });
  // Recurring template
  await mkListing({ donor: bakery, org: bakeryOrg, title: 'Nightly bakery surplus (recurring)', description: 'Posted every evening at 8pm.', category: FoodCategory.BAKERY, quantity: 6, left: 6, unit: FoodUnit.KG, tags: ['VEGETARIAN'], lat: -1.2634, lng: 36.8029, address: 'Westlands, Nairobi', status: ListingStatus.AVAILABLE, start: inHours(20), end: inHours(23), expires: inHours(24), extra: { isRecurring: true, recurringCron: '0 20 * * *', recurringTimezone: 'Africa/Nairobi', recurringUntil: inHours(24 * 30), nextRecurringAt: inHours(20) } });

  // Listings in other states
  const partial = await mkListing({ donor: hope, org: hopeOrg, title: 'Fresh bakery surplus, 8 kg (partly claimed)', description: 'Sourdough loaves.', category: FoodCategory.BAKERY, quantity: 8, left: 3, unit: FoodUnit.KG, tags: ['VEGAN'], allergens: ['GLUTEN'], lat: -1.2921, lng: 36.8219, address: '12 Market Street, Nairobi', status: ListingStatus.PARTIALLY_CLAIMED, start: inHours(1), end: inHours(6), expires: inHours(7) });
  const claimedFull = await mkListing({ donor: bakery, org: bakeryOrg, title: 'Croissants, 5 kg (fully claimed)', description: 'All reserved.', category: FoodCategory.BAKERY, quantity: 5, left: 0, unit: FoodUnit.KG, tags: ['VEGETARIAN'], lat: -1.2634, lng: 36.8029, address: 'Westlands, Nairobi', status: ListingStatus.CLAIMED, start: inHours(1), end: inHours(5), expires: inHours(6) });
  await mkListing({ donor: market, org: marketOrg, title: 'Expired salad packs (expired)', description: 'Past its expiry.', category: FoodCategory.PRODUCE, quantity: 10, left: 10, unit: FoodUnit.ITEMS, lat: -1.3192, lng: 36.7041, address: 'Karen, Nairobi', status: ListingStatus.EXPIRED, start: daysAgo(2), end: daysAgo(2), expires: daysAgo(2) });
  await mkListing({ donor: solo, title: 'Cancelled party food', description: 'Donor cancelled.', category: FoodCategory.PREPARED_MEALS, quantity: 20, left: 20, unit: FoodUnit.PORTIONS, lat: -1.3001, lng: 36.7819, address: 'Lang\'ata, Nairobi', status: ListingStatus.CANCELLED, start: inHours(2), end: inHours(4), expires: inHours(5), extra: { cancelledAt: new Date(), cancellationReason: 'Event postponed (seed data)' } });

  // ------------------------------------------------------------------ CLAIMS
  const mkClaim = (
    listingId: string,
    receiverId: string,
    quantity: number,
    status: ClaimStatus,
    code: string,
    expiresAt: Date,
    extra: Record<string, unknown> = {},
  ) =>
    prisma.claim.create({
      data: {
        listingId,
        receiverId,
        quantity,
        status,
        pickupCodeHash: sha256(code),
        pickupCodeLast4: code.slice(-4),
        expiresAt,
        note: 'Seed data claim',
        ...extra,
      },
    });

  // 1) PENDING: donor must confirm. Code: PEND8K2M9X
  const cPending = await mkClaim(partial.id, receiver.id, 5, ClaimStatus.PENDING, CODES.pending, partial.pickupEnd, { createdAt: new Date() });
  // 2) CONFIRMED: donor can complete with the code. Code: CONF4T7Q2N
  const cConfirmed = await mkClaim(claimedFull.id, shelter.id, 5, ClaimStatus.CONFIRMED, CODES.confirmed, claimedFull.pickupEnd, { confirmedAt: new Date() });
  // 3) Two more actions on a live listing, for the concurrency demo you can claim `meals` and `veg` yourself.

  // History: completed, cancelled, expired, no-show claims on past listings
  const histories: Array<{ donor: { id: string }; org?: { id: string }; receiver: { id: string }; kg: number; ago: number; title: string }> = [
    { donor: hope, org: hopeOrg, receiver: shelter, kg: 12, ago: 170, title: 'Rice and beans' },
    { donor: bakery, org: bakeryOrg, receiver: receiver, kg: 6, ago: 140, title: 'Bread' },
    { donor: market, org: marketOrg, receiver: shelter, kg: 30, ago: 110, title: 'Vegetables' },
    { donor: hope, org: hopeOrg, receiver: halal, kg: 8, ago: 80, title: 'Pilau' },
    { donor: bakery, org: bakeryOrg, receiver: shelter, kg: 9, ago: 50, title: 'Buns' },
    { donor: market, org: marketOrg, receiver: receiver, kg: 22, ago: 25, title: 'Fruit' },
    { donor: hope, org: hopeOrg, receiver: shelter, kg: 15, ago: 12, title: 'Cooked meals' },
    { donor: bakery, org: bakeryOrg, receiver: halal, kg: 5, ago: 4, title: 'Croissants' },
  ];

  let reviewed = 0;
  for (const [i, h] of histories.entries()) {
    const when = daysAgo(h.ago);
    const listing = await mkListing({ donor: h.donor, org: h.org, title: `${h.title} (completed)`, description: 'Historic donation (seed data).', category: FoodCategory.PREPARED_MEALS, quantity: h.kg, left: 0, unit: FoodUnit.KG, lat: -1.29, lng: 36.82, address: 'Nairobi', status: ListingStatus.PICKED_UP, start: when, end: new Date(when.getTime() + 4 * HOUR), expires: new Date(when.getTime() + 5 * HOUR), extra: { createdAt: when } });
    const claim = await mkClaim(listing.id, h.receiver.id, h.kg, ClaimStatus.COMPLETED, `HIST${String(i).padStart(2, '0')}XK7M2P`, listing.pickupEnd, { createdAt: when, confirmedAt: when, completedAt: new Date(when.getTime() + 2 * HOUR) });
    await prisma.impactRecord.create({
      data: { claimId: claim.id, donorId: h.donor.id, receiverId: h.receiver.id, listingId: listing.id, kgSaved: h.kg, mealsSaved: Math.round((h.kg / KG_PER_MEAL) * 10) / 10, co2Avoided: Math.round(h.kg * CO2_PER_KG * 10) / 10, createdAt: claim.completedAt! },
    });
    if (reviewed < 4) {
      await prisma.review.create({ data: { claimId: claim.id, reviewerId: h.receiver.id, revieweeId: h.donor.id, rating: 5 - (i % 2), comment: i % 2 ? 'Smooth pickup, thank you!' : 'Fresh food and very friendly.' } });
      reviewed += 1;
    }
  }

  const cancelledListing = await mkListing({ donor: solo, title: 'Soup (claim cancelled)', description: 'Receiver cancelled.', category: FoodCategory.PREPARED_MEALS, quantity: 6, left: 6, unit: FoodUnit.PORTIONS, lat: -1.3, lng: 36.78, address: 'Lang\'ata', status: ListingStatus.EXPIRED, start: daysAgo(3), end: daysAgo(3), expires: daysAgo(3) });
  await mkClaim(cancelledListing.id, receiver.id, 2, ClaimStatus.CANCELLED, 'CANC7H3K9P', cancelledListing.pickupEnd, { cancelledAt: daysAgo(3), cancellationReason: 'Could not travel in time' });
  await mkClaim(cancelledListing.id, noshow.id, 2, ClaimStatus.NO_SHOW, 'NOSH2M8Q4T', cancelledListing.pickupEnd, { cancelledAt: daysAgo(3) });
  await mkClaim(cancelledListing.id, halal.id, 1, ClaimStatus.EXPIRED, 'EXPI6W9R5Y', cancelledListing.pickupEnd, { cancelledAt: daysAgo(3) });

  // ----------------------------------------------------------- NOTIFICATIONS
  await prisma.notification.createMany({
    data: [
      { userId: hope.id, type: NotificationType.CLAIM_CREATED, title: 'New claim on your listing', body: 'Community Receiver claimed 5 kg of bakery surplus.', payload: { claimId: cPending.id } },
      { userId: shelter.id, type: NotificationType.CLAIM_CONFIRMED, title: 'Your claim was confirmed', body: 'Show your pickup code at handover.', payload: { claimId: cConfirmed.id } },
      { userId: receiver.id, type: NotificationType.LISTING_CREATED, title: 'New vegan food nearby', body: 'Cooked meals (rice and beans) are available.', payload: { listingId: meals.id } },
      { userId: receiver.id, type: NotificationType.LISTING_CREATED, title: 'Fresh bread nearby', body: 'Westlands bakery posted 10 kg.', payload: { listingId: bread.id }, readAt: new Date() },
      { userId: market.id, type: NotificationType.LISTING_EXPIRING, title: 'Listing expiring soon', body: 'Mixed vegetables expire in under 10 hours.', payload: { listingId: veg.id } },
      { userId: grocer.id, type: NotificationType.SYSTEM, title: 'Organization under review', body: 'An admin will review Green Grocer shortly.' },
    ],
  });

  // ------------------------------------------------------------------ REPORT
  await prisma.report.create({
    data: { reporterId: receiver.id, targetType: ReportTarget.USER, targetId: noshow.id, reason: 'Did not show up for pickup', details: 'Seed data: use this to test the admin reports queue.', status: ReportStatus.OPEN },
  });

  console.log('\nSeed complete. Password for every account: Password123\n');
  console.table([
    { role: 'ADMIN', email: admin.email },
    { role: 'DONOR (approved org)', email: hope.email },
    { role: 'DONOR (approved org)', email: bakery.email },
    { role: 'DONOR (approved org)', email: market.email },
    { role: 'DONOR (org PENDING)', email: grocer.email },
    { role: 'DONOR (no org)', email: solo.email },
    { role: 'RECEIVER (vegan)', email: receiver.email },
    { role: 'RECEIVER (shelter)', email: shelter.email },
    { role: 'RECEIVER (halal)', email: halal.email },
    { role: 'RECEIVER (2 no-shows)', email: noshow.email },
    { role: 'RECEIVER (SUSPENDED)', email: suspended.email },
  ]);
  console.log('Claim you can confirm as donor@hopekitchen.local :', cPending.id, ' (code', CODES.pending + ')');
  console.log('Claim you can complete as bakery@seed.test        :', cConfirmed.id, ' (code', CODES.confirmed + ')');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());