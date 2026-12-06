import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ImpactService } from './impact.service.js';
import { ImpactResponseDto } from './dto/impact-response.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';

@ApiTags('Impact')
@Controller('impact')
export class ImpactController {
  constructor(private readonly impact: ImpactService) {}

  @ApiBearerAuth('bearer')
  @Get('me')
  @ApiOperation({ summary: 'Get donation impact records for the current user' })
  @ApiOkResponse({ type: ImpactResponseDto, isArray: true })
  getMyImpact(@CurrentUser('id') userId: string) {
    return this.impact.getMyRecords(userId);
  }

  @Public()
  @ApiOperation({ summary: 'Get platform impact summary' })
  @Get('summary')
  @ApiOkResponse({ type: ImpactResponseDto })
  getSummary() {
    return this.impact.getSummary();
  }

  @Public()
  @ApiOperation({ summary: 'Get platform impact metrics for the dashboard' })
  @Get('metrics')
  getMetrics() {
    return this.impact.getMetrics();
  }

  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Get impact metrics for food the current user donated' })
  @Get('my-donor')
  getMyDonorImpact(@CurrentUser('id') userId: string) {
    return this.impact.getMetrics({ donorId: userId });
  }

  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Get impact metrics for food the current user received' })
  @Get('my-receiver')
  getMyReceiverImpact(@CurrentUser('id') userId: string) {
    return this.impact.getMetrics({ receiverId: userId });
  }
}
