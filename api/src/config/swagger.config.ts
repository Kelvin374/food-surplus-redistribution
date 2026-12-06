import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Food Surplus Redistribution API')
    .setDescription(
      [
        'Backend for a food surplus redistribution platform aligned with',
        'UN SDG 2 (Zero Hunger, Target 2.1) and SDG 12 (Responsible',
        'Consumption and Production, Target 12.3).',
        '',
        'Donors publish surplus food, receivers discover and claim it nearby,',
        'and every completed handover produces a measured impact record.',
      ].join(' '),
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Paste the access token returned by /auth/login',
      },
      'bearer',
    )
    .addTag('Auth', 'Registration, login and refresh-token rotation')
    .addTag('Users', 'Profiles, location and preferences')
    .addTag('Organizations', 'Donor and charity verification')
    .addTag('Listings', 'Surplus food listings and geospatial search')
    .addTag('Claims', 'Reserve, confirm, verify and complete pickups')
    .addTag('Notifications', 'In-app notifications')
    .addTag('Reviews', 'Ratings, reports and no-show consequences')
    .addTag('Impact', 'SDG impact records and platform statistics')
    .addTag('Admin', 'Moderation and platform administration')
    .addTag('Files', 'Validated image uploads')
    .addTag('Health', 'Liveness and dependency checks')
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    deepScanRoutes: true,
  });
  SwaggerModule.setup('docs', app, document, {
    customSiteTitle: 'Food Surplus API Docs',
    swaggerOptions: { persistAuthorization: true },
    jsonDocumentUrl: 'docs/json',
  });
}
