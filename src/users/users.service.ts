import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { round } from '../common/utils/pagination.util.js';
import { toPublicProfile, toUserResponse } from './mappers/user.mapper.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { UserResponseDto } from './dto/user-response.dto.js';
import type { PublicUserProfileDto } from './dto/user-response.dto.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { organization: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return toUserResponse(user);
  }

  async updateMe(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<UserResponseDto> {
    const hasLat = dto.latitude !== undefined;
    const hasLng = dto.longitude !== undefined;
    if (hasLat !== hasLng) {
      throw new BadRequestException(
        'latitude and longitude must be provided together',
      );
    }

    const data: Prisma.UserUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.radiusKm !== undefined) data.radiusKm = dto.radiusKm;
    if (dto.dietaryPrefs !== undefined) data.dietaryPrefs = dto.dietaryPrefs;
    if (dto.emailNotifs !== undefined) data.emailNotifs = dto.emailNotifs;
    if (dto.inAppNotifs !== undefined) data.inAppNotifs = dto.inAppNotifs;
    if (dto.latitude !== undefined && dto.longitude !== undefined) {
      data.latitude = dto.latitude;
      data.longitude = dto.longitude;
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data,
      include: { organization: true },
    });
    return toUserResponse(user);
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const valid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!valid) throw new UnauthorizedException('Current password is incorrect');

    const passwordHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
      memoryCost: 19_456,
      timeCost: 2,
      parallelism: 1,
    });

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return {
      message: 'Password changed. Please log in again on all devices.',
    };
  }

  async getPublicProfile(userId: string): Promise<PublicUserProfileDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { organization: true },
    });
    if (!user || user.isSuspended) {
      throw new NotFoundException('User not found');
    }

    const reviews = await this.prisma.review.aggregate({
      where: { revieweeId: userId },
      _avg: { rating: true },
      _count: { _all: true },
    });

    return toPublicProfile(
      user,
      round(reviews._avg.rating ?? 0, 2),
      reviews._count._all,
    );
  }
}
