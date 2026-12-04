import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { OrganizationsService } from './organizations.service.js';
import {
  CreateOrganizationDto,
  UpdateOrganizationDto,
} from './dto/organization.dto.js';
import {
  OrganizationResponseDto,
  PublicOrganizationDto,
} from './dto/organization-response.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/enums.js';

@ApiTags('Organizations')
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @ApiBearerAuth('bearer')
  @Roles(Role.DONOR, Role.RECEIVER, Role.VOLUNTEER)
  @Post()
  @ApiOperation({
    summary: 'Submit an organization for verification',
    description:
      'Upload the proof document with POST /files/upload first, then submit its URL here. ' +
      'Only approved donors can publish listings; approved receivers can make bulk claims.',
  })
  @ApiCreatedResponse({ type: OrganizationResponseDto })
  @ApiConflictResponse({ description: 'The user already has an organization' })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateOrganizationDto,
  ): Promise<OrganizationResponseDto> {
    return this.organizationsService.create(userId, dto);
  }

  @ApiBearerAuth('bearer')
  @Get('me')
  @ApiOperation({ summary: 'Get my organization profile' })
  @ApiOkResponse({ type: OrganizationResponseDto })
  @ApiNotFoundResponse()
  getMine(
    @CurrentUser('id') userId: string,
  ): Promise<OrganizationResponseDto> {
    return this.organizationsService.getMine(userId);
  }

  @ApiBearerAuth('bearer')
  @Roles(Role.DONOR, Role.RECEIVER, Role.VOLUNTEER)
  @Patch('me')
  @ApiOperation({
    summary: 'Update my organization profile',
    description:
      'Changing name, type, registration number or proof document resets the organization to PENDING.',
  })
  @ApiOkResponse({ type: OrganizationResponseDto })
  updateMine(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateOrganizationDto,
  ): Promise<OrganizationResponseDto> {
    return this.organizationsService.updateMine(userId, dto);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Public profile of an approved organization' })
  @ApiOkResponse({ type: PublicOrganizationDto })
  @ApiNotFoundResponse()
  getPublic(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PublicOrganizationDto> {
    return this.organizationsService.getPublic(id);
  }
}
