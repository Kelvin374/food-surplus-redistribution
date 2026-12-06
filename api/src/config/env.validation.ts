import Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development'),
  PORT: Joi.number().port().default(3000),
  APP_NAME: Joi.string().default('Food Surplus Redistribution API'),
  PUBLIC_BASE_URL: Joi.string().uri().default('http://localhost:3000'),

  DATABASE_URL: Joi.string().required(),
  DIRECT_URL: Joi.string().optional().allow(''),

  REDIS_URL: Joi.string().uri().default('redis://localhost:6379'),
  QUEUE_ENABLED: Joi.boolean().truthy('true').falsy('false').default(true),

  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_EXPIRES_IN: Joi.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),

  CORS_ORIGINS: Joi.string().default('*'),
  THROTTLE_TTL_MS: Joi.number().integer().min(1000).default(60_000),
  THROTTLE_LIMIT: Joi.number().integer().min(1).default(120),

  BULK_CLAIM_THRESHOLD: Joi.number().min(0).default(20),
  NO_SHOW_SUSPENSION_THRESHOLD: Joi.number().integer().min(1).default(3),
  NO_SHOW_SUSPENSION_DAYS: Joi.number().integer().min(1).default(7),

  CO2_KG_PER_KG_FOOD: Joi.number().min(0).default(2.5),
  KG_PER_MEAL: Joi.number().min(0).default(0.4),
  KG_PER_PORTION: Joi.number().min(0).default(0.4),
  KG_PER_ITEM: Joi.number().min(0).default(0.5),
  KG_PER_LITRE: Joi.number().min(0).default(1),
  LISTING_EXPIRY_REMINDER_HOURS: Joi.number().min(1).default(2),
  SEARCH_CACHE_TTL_SECONDS: Joi.number().integer().min(0).default(60),

  CLOUDINARY_CLOUD_NAME: Joi.string().optional().allow(''),
  CLOUDINARY_API_KEY: Joi.string().optional().allow(''),
  CLOUDINARY_API_SECRET: Joi.string().optional().allow(''),

  SMTP_HOST: Joi.string().optional().allow(''),
  SMTP_PORT: Joi.number().port().default(587),
  SMTP_SECURE: Joi.boolean().truthy('true').falsy('false').default(false),
  SMTP_USER: Joi.string().optional().allow(''),
  SMTP_PASSWORD: Joi.string().optional().allow(''),
  MAIL_FROM: Joi.string().default('Food Surplus <no-reply@foodsurplus.local>'),

  MAX_UPLOAD_SIZE_BYTES: Joi.number().integer().min(1024).default(5 * 1024 * 1024),
}).unknown(true);
