import 'reflect-metadata';
import 'dotenv/config';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { AppModule } from './app.module.js';
import { requestIdMiddleware } from './common/middleware/request-id.middleware.js';
import { setupSwagger } from './config/swagger.config.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  app.set('trust proxy', 1);
  app.use(requestIdMiddleware);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      crossOriginEmbedderPolicy: false,
    }),
  );

  const corsOrigins = config.getOrThrow<string[]>('app.corsOrigins');
  const nodeEnv = config.get<string>('app.env') ?? 'development';
  app.enableCors({
    origin: (origin, callback) => {
      if (isAllowedCorsOrigin(origin, corsOrigins, nodeEnv)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
    exposedHeaders: ['x-request-id'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
      validationError: { target: false, value: false },
    }),
  );

  const uploadsDir = join(process.cwd(), 'uploads');
  mkdirSync(uploadsDir, { recursive: true });
  app.useStaticAssets(uploadsDir, { prefix: '/uploads/' });

  setupSwagger(app);
  app.enableShutdownHooks();

  const port = config.getOrThrow<number>('app.port');
  await app.listen(port, '0.0.0.0');
  logger.log(
    `API listening on ${config.getOrThrow<string>('app.baseUrl')} (docs: /docs)`,
  );
}

void bootstrap();

function isAllowedCorsOrigin(
  origin: string | undefined,
  allowed: string[],
  env: string,
): boolean {
  if (!origin || allowed.includes('*') || allowed.includes(origin)) {
    return true;
  }
  if (isAllowedFrontendOrigin(origin)) {
    return true;
  }
  if (env === 'production') {
    return false;
  }
  try {
    const { hostname } = new URL(origin);
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
      return true;
    }
    const parts = hostname.split('.').map((part) => Number(part));
    if (
      parts.length !== 4 ||
      parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
    ) {
      return false;
    }
    const a = parts[0];
    const b = parts[1];
    if (a === undefined || b === undefined) {
      return false;
    }
    return (
      a === 10 ||
      (a === 192 && b === 168) ||
      (a === 172 && b >= 16 && b <= 31)
    );
  } catch {
    return false;
  }
}

/**
 * The deployed frontend lives on Vercel (production domain plus per-deployment
 * preview domains, which share the project-name prefix). Allow those origins
 * in every environment so the frontend can reach the API even when the
 * CORS_ORIGINS environment variable has not been updated yet. Set
 * CORS_ORIGINS on the host (e.g. Render) to restrict this further.
 */
function isAllowedFrontendOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    if (url.protocol !== 'https:') {
      return false;
    }
    return (
      url.hostname === 'food-surplus-redistribution.vercel.app' ||
      (url.hostname.startsWith('food-surplus-redistribution-') &&
        url.hostname.endsWith('.vercel.app'))
    );
  } catch {
    return false;
  }
}
