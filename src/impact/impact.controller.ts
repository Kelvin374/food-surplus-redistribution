import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ImpactService } from './impact.service.js';
import { ImpactResponseDto } from './dto/impact-response.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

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

  @ApiOperation({ summary: 'Get platform impact summary' })
  @Get('summary')
  @ApiOkResponse({ type: ImpactResponseDto })
  getSummary() {
    return this.impact.getSummary();
  }
}
