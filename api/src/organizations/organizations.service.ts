import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Organization, Prisma } from '../generated/prisma/client.js';
import { OrgStatus } from '../generated/prisma/enums.js';
import { OrganizationReviewedEvent } from '../events/domain-events.js';
import {
  toOrganizationResponse,
  toPublicOrganization,
} from './mappers/organization.mapper.js';
import type { CreateOrganizationDto } from './dto/organization.dto.js';
import type { UpdateOrganizationDto } from './dto/organization.dto.js';
import type {
  OrganizationResponseDto,
  PublicOrganizationDto,
} from './dto/organization-response.dto.js';
import { isUniqueConstraintError } from '../common/utils/pagination.util.js';

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
  ) {}

  async create(
    userId: string,
    dto: CreateOrganizationDto,
  ): Promise<OrganizationResponseDto> {
    const existing = await this.prisma.organization.findUnique({
      where: { ownerId: userId },
    });
    if (existing) {
      throw new ConflictException(
        'You already have an organization profile; update it instead',
      );
    }

    try {
      const organization = await this.prisma.organization.create({
        data: {
          ownerId: userId,
          name: dto.name.trim(),
          type: dto.type,
          registrationNumber: dto.registrationNumber,
          description: dto.description,
          address: dto.address,
          contactEmail: dto.contactEmail,
          contactPhone: dto.contactPhone,
          website: dto.website,
          documentUrl: dto.documentUrl,
          status: OrgStatus.PENDING,
        },
      });
      return toOrganizationResponse(organization);
    } catch (error) {
      if (isUniqueConstraintError(error, 'ownerId')) {
        throw new ConflictException(
          'You already have an organization profile; update it instead',
        );
      }
      throw error;
    }
  }

  async getMine(userId: string): Promise<OrganizationResponseDto> {
    const organization = await this.prisma.organization.findUnique({
      where: { ownerId: userId },
    });
    if (!organization) {
      throw new NotFoundException('You have not submitted an organization');
    }
    return toOrganizationResponse(organization);
  }

  async updateMine(
    userId: string,
    dto: UpdateOrganizationDto,
  ): Promise<OrganizationResponseDto> {
    const organization = await this.prisma.organization.findUnique({
      where: { ownerId: userId },
    });
    if (!organization) {
      throw new NotFoundException('You have not submitted an organization');
    }

    const data: Prisma.OrganizationUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.type !== undefined) data.type = dto.type;
    if (dto.registrationNumber !== undefined) {
      data.registrationNumber = dto.registrationNumber;
    }
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.address !== undefined) data.address = dto.address;
    if (dto.contactEmail !== undefined) data.contactEmail = dto.contactEmail;
    if (dto.contactPhone !== undefined) data.contactPhone = dto.contactPhone;
    if (dto.website !== undefined) data.website = dto.website;
    if (dto.documentUrl !== undefined) data.documentUrl = dto.documentUrl;

    const criticalChange =
      (dto.name !== undefined && dto.name.trim() !== organization.name) ||
      (dto.type !== undefined && dto.type !== organization.type) ||
      (dto.registrationNumber !== undefined &&
        dto.registrationNumber !== organization.registrationNumber) ||
      (dto.documentUrl !== undefined &&
        dto.documentUrl !== organization.documentUrl);

    if (organization.status === OrgStatus.REJECTED || criticalChange) {
      data.status = OrgStatus.PENDING;
      data.reviewNote = null;
      data.reviewedAt = null;
      data.reviewedBy = { disconnect: true };
    }

    const updated = await this.prisma.organization.update({
      where: { id: organization.id },
      data,
    });
    return toOrganizationResponse(updated);
  }

  async getPublic(id: string): Promise<PublicOrganizationDto> {
    const organization = await this.prisma.organization.findFirst({
      where: { id, status: OrgStatus.APPROVED },
    });
    if (!organization) throw new NotFoundException('Organization not found');
    return toPublicOrganization(organization);
  }

  async review(
    adminId: string,
    organizationId: string,
    approved: boolean,
    note?: string,
  ): Promise<OrganizationResponseDto> {
    const organization = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });
    if (!organization) throw new NotFoundException('Organization not found');

    if (!approved && !note?.trim()) {
      throw new BadRequestException(
        'A rejection note is required so the applicant can correct the issue',
      );
    }

    const status = approved ? OrgStatus.APPROVED : OrgStatus.REJECTED;
    const updated = await this.prisma.organization.update({
      where: { id: organizationId },
      data: {
        status,
        reviewNote: note ?? null,
        reviewedAt: new Date(),
        reviewedBy: { connect: { id: adminId } },
      },
    });

    if (organization.status !== status) {
      this.events.emit(
        'organization.reviewed',
        new OrganizationReviewedEvent(
          updated.id,
          updated.ownerId,
          approved,
          note,
        ),
      );
    }

    return toOrganizationResponse(updated);
  }

  async assertApprovedForDonor(userId: string): Promise<Organization> {
    const organization = await this.prisma.organization.findUnique({
      where: { ownerId: userId },
    });
    if (!organization) {
      throw new ForbiddenException(
        'Submit an organization profile and wait for approval before posting listings',
      );
    }
    if (organization.status !== OrgStatus.APPROVED) {
      throw new ForbiddenException(
        'Your organization must be approved before you can post listings',
      );
    }
    return organization;
  }

  async isApprovedOrganizationOwner(userId: string): Promise<boolean> {
    const organization = await this.prisma.organization.findUnique({
      where: { ownerId: userId },
      select: { status: true },
    });
    return organization?.status === OrgStatus.APPROVED;
  }
}
