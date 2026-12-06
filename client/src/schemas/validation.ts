import { z } from 'zod';
import {
  FoodCategory,
  FoodUnit,
  OrganizationType,
  Role,
} from '@/types/api';

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
  role: z.enum([Role.DONOR, Role.RECEIVER, Role.VOLUNTEER]),
  phone: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^\+?[0-9\s\-()]{7,20}$/.test(val),
      'Please enter a valid phone number',
    ),
});

export const profileUpdateSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  phone: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^\+?[0-9\s\-()]{7,20}$/.test(val),
      'Please enter a valid phone number',
    ),
  radiusKm: z.coerce
    .number()
    .min(1, 'Radius must be at least 1 km')
    .max(50, 'Maximum radius is 50 km'),
  dietaryPrefs: z.array(z.string()).default([]),
  address: z.string().optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  notificationSettings: z.object({
    emailEnabled: z.boolean(),
    pushEnabled: z.boolean(),
    expiringAlerts: z.boolean(),
    claimUpdates: z.boolean(),
    newListingsNearby: z.boolean(),
  }),
});

export const organizationSchema = z.object({
  name: z.string().min(2, 'Organization name must be at least 2 characters').max(120),
  type: z.nativeEnum(OrganizationType),
  description: z.string().max(500).optional(),
  registrationNumber: z.string().max(60).optional(),
  address: z.string().min(5, 'Please provide a full street address'),
  phone: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^\+?[0-9\s\-()]{7,20}$/.test(val),
      'Invalid phone number format',
    ),
  email: z.string().email('Invalid contact email').optional().or(z.literal('')),
  website: z.string().url('Must be a valid URL (https://...)').optional().or(z.literal('')),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
});

const cronRegex =
  /^(\*|([0-9]|[1-5][0-9])|\*\/[0-9]+|([0-9]+-[0-9]+)|([0-9]+(,[0-9]+)+))\s+(\*|([0-9]|1[0-9]|2[0-3])|\*\/[0-9]+|([0-9]+-[0-9]+)|([0-9]+(,[0-9]+)+))\s+(\*|([1-9]|[12][0-9]|3[01])|\*\/[0-9]+)\s+(\*|([1-9]|1[0-2])|\*\/[0-9]+)\s+(\*|([0-6])(,[0-6])*)$/;

export const listingSchema = z
  .object({
    title: z.string().min(3, 'Title must be at least 3 characters').max(120),
    description: z.string().max(1000).optional(),
    category: z.nativeEnum(FoodCategory),
    quantity: z.coerce.number().positive('Quantity must be greater than 0'),
    unit: z.nativeEnum(FoodUnit),
    expiresAt: z.string().min(1, 'Expiration date & time is required'),
    pickupStart: z.string().min(1, 'Pickup start is required'),
    pickupEnd: z.string().min(1, 'Pickup end is required'),
    pickupInstructions: z.string().max(400).optional(),
    allergens: z.array(z.string()).default([]),
    dietaryTags: z.array(z.string()).default([]),
    lat: z.coerce
      .number()
      .min(-90, 'Latitude must be between -90 and 90')
      .max(90, 'Latitude must be between -90 and 90'),
    lng: z.coerce
      .number()
      .min(-180, 'Longitude must be between -180 and 180')
      .max(180, 'Longitude must be between -180 and 180'),
    address: z.string().optional(),
    isRecurring: z.boolean().default(false),
    recurringCron: z.string().optional(),
    recurringUntil: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const exp = new Date(data.expiresAt);
    if (Number.isNaN(exp.getTime()) || exp.getTime() <= Date.now()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Expiration date must be in the future',
        path: ['expiresAt'],
      });
    }
    if (data.pickupStart && data.pickupEnd) {
      const start = new Date(data.pickupStart);
      const end = new Date(data.pickupEnd);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Pickup start and end must be valid dates',
          path: ['pickupEnd'],
        });
      } else if (start.getTime() >= end.getTime()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Pickup start must be before pickup end',
          path: ['pickupEnd'],
        });
      }
      const endDate = new Date(data.pickupEnd);
      if (!Number.isNaN(endDate.getTime()) && !Number.isNaN(exp.getTime()) && exp.getTime() < endDate.getTime()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Expiration must be on or after pickup end',
          path: ['expiresAt'],
        });
      }
    }
    if (data.isRecurring) {
      if (!data.recurringCron || !cronRegex.test(data.recurringCron.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Enter a valid 5-part cron expression (e.g. "0 18 * * *")',
          path: ['recurringCron'],
        });
      }
      if (data.recurringUntil) {
        const until = new Date(data.recurringUntil);
        if (Number.isNaN(until.getTime()) || until.getTime() <= Date.now()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Recurring end date must be in the future',
            path: ['recurringUntil'],
          });
        }
      }
    }
  });

export const createClaimSchema = (maxQuantity: number) =>
  z.object({
    quantity: z.coerce
      .number()
      .positive('Quantity must be greater than 0')
      .max(maxQuantity, `Cannot exceed available quantity (${maxQuantity})`),
    note: z.string().max(300, 'Note must be 300 characters or fewer').optional(),
  });

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Select a rating').max(5),
  comment: z.string().max(500, 'Comment must be 500 characters or fewer').optional(),
});

export const reportSchema = z.object({
  reason: z.string().min(3, 'Please select or enter a reason'),
  details: z
    .string()
    .min(10, 'Please provide at least 10 characters of detail')
    .max(1000),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ProfileFormValues = z.infer<typeof profileUpdateSchema>;
export type OrganizationFormValues = z.infer<typeof organizationSchema>;
export type ListingFormValues = z.infer<typeof listingSchema>;
export type ReviewFormValues = z.infer<typeof reviewSchema>;
export type ReportFormValues = z.infer<typeof reportSchema>;
