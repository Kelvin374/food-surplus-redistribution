import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from './prisma/prisma.service.js';
import { RedisService } from './redis/redis.service.js';
import { Public } from './common/decorators/public.decorator.js';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'API metadata' })
  root(): Record<string, unknown> {
    return {
      name: this.config.get<string>('app.name'),
      version: '1.0.0',
      docs: '/docs',
      sdg: ['SDG 2 - Zero Hunger', 'SDG 12 - Responsible Consumption'],
    };
  }

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Health check (database and cache)' })
  @ApiOkResponse({ description: 'All dependencies available' })
  async health(): Promise<Record<string, unknown>> {
    let database = false;
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      database = true;
    } catch {
      database = false;
    }

    const cache = await this.redis.ping();

    if (!database) {
      throw new ServiceUnavailableException('Database is unavailable', {
        cause: 'database',
      });
    }

    return {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      database: 'up',
      redis: cache ? 'up' : 'degraded',
      timestamp: new Date().toISOString(),
    };
  }
}
