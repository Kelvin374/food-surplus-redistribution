export interface AppConfiguration {
  app: {
    env: 'development' | 'test' | 'production';
    port: number;
    name: string;
    baseUrl: string;
    corsOrigins: string[];
  };
  database: {
    url: string;
  };
  redis: {
    url: string;
    queueEnabled: boolean;
  };
  jwt: {
    accessSecret: string;
    refreshSecret: string;
    accessExpiresIn: string;
    refreshExpiresIn: string;
  };
  throttle: {
    ttlMs: number;
    limit: number;
  };
  claims: {
    bulkThreshold: number;
    noShowSuspensionThreshold: number;
    noShowSuspensionDays: number;
  };
  impact: {
    co2PerKgFood: number;
    kgPerMeal: number;
    kgPerPortion: number;
    kgPerItem: number;
    kgPerLitre: number;
  };
  listings: {
    expiryReminderHours: number;
    searchCacheTtlSeconds: number;
  };
  cloudinary: {
    cloudName: string;
    apiKey: string;
    apiSecret: string;
  };
  mail: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    password: string;
    from: string;
  };
  uploads: {
    maxSizeBytes: number;
  };
}

const csv = (value: string | undefined): string[] =>
  (value ?? '*')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const int = (value: string | undefined, fallback: number): number => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const float = (value: string | undefined, fallback: number): number => {
  const parsed = Number.parseFloat(value ?? '');
  return Number.isFinite(parsed) ? parsed : fallback;
};

const bool = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined) return fallback;
  return value === 'true' || value === '1';
};

export const configuration = (): AppConfiguration => ({
  app: {
    env: (process.env.NODE_ENV as AppConfiguration['app']['env']) ?? 'development',
    port: int(process.env.PORT, 3000),
    name: process.env.APP_NAME ?? 'Food Surplus Redistribution API',
    baseUrl: process.env.PUBLIC_BASE_URL ?? 'http://localhost:3000',
    corsOrigins: csv(process.env.CORS_ORIGINS),
  },
  database: {
    url: process.env.DATABASE_URL ?? '',
  },
  redis: {
    url: process.env.REDIS_URL ?? 'redis://localhost:6379',
    queueEnabled: bool(process.env.QUEUE_ENABLED, true),
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? '',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? '',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
  },
  throttle: {
    ttlMs: int(process.env.THROTTLE_TTL_MS, 60_000),
    limit: int(process.env.THROTTLE_LIMIT, 120),
  },
  claims: {
    bulkThreshold: float(process.env.BULK_CLAIM_THRESHOLD, 20),
    noShowSuspensionThreshold: int(process.env.NO_SHOW_SUSPENSION_THRESHOLD, 3),
    noShowSuspensionDays: int(process.env.NO_SHOW_SUSPENSION_DAYS, 7),
  },
  impact: {
    co2PerKgFood: float(process.env.CO2_KG_PER_KG_FOOD, 2.5),
    kgPerMeal: float(process.env.KG_PER_MEAL, 0.4),
    kgPerPortion: float(process.env.KG_PER_PORTION, 0.4),
    kgPerItem: float(process.env.KG_PER_ITEM, 0.5),
    kgPerLitre: float(process.env.KG_PER_LITRE, 1),
  },
  listings: {
    expiryReminderHours: int(process.env.LISTING_EXPIRY_REMINDER_HOURS, 2),
    searchCacheTtlSeconds: int(process.env.SEARCH_CACHE_TTL_SECONDS, 60),
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? '',
    apiKey: process.env.CLOUDINARY_API_KEY ?? '',
    apiSecret: process.env.CLOUDINARY_API_SECRET ?? '',
  },
  mail: {
    host: process.env.SMTP_HOST ?? '',
    port: int(process.env.SMTP_PORT, 587),
    secure: bool(process.env.SMTP_SECURE, false),
    user: process.env.SMTP_USER ?? '',
    password: process.env.SMTP_PASSWORD ?? '',
    from: process.env.MAIL_FROM ?? 'Food Surplus <no-reply@foodsurplus.local>',
  },
  uploads: {
    maxSizeBytes: int(process.env.MAX_UPLOAD_SIZE_BYTES, 5 * 1024 * 1024),
  },
});
