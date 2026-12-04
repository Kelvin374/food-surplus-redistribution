import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { Role } from '../generated/prisma/enums.js';
import type { AuthUser } from '../common/types/auth-user.js';
import {
  generateOpaqueToken,
  normalizeEmail,
  sha256,
} from '../common/utils/crypto.util.js';
import { isUniqueConstraintError } from '../common/utils/pagination.util.js';
import { toUserResponse } from '../users/mappers/user.mapper.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RefreshTokenDto } from './dto/refresh-token.dto.js';
import type { LogoutDto } from './dto/logout.dto.js';
import type { AuthResponseDto } from './dto/auth-response.dto.js';
import type {
  AccessTokenPayload,
  RefreshTokenPayload,
} from './interfaces/jwt-payload.interface.js';

type UserWithOrganization = Prisma.UserGetPayload<{
  include: { organization: true };
}>;

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  refreshTokenHash: string;
  refreshTokenExpiresAt: Date;
  familyId: string;
}

type RefreshOutcome =
  | { kind: 'ok'; user: UserWithOrganization; pair: TokenPair }
  | { kind: 'reuse' }
  | { kind: 'suspended'; until: Date | null };

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    if (dto.role === Role.ADMIN) {
      throw new ForbiddenException('Administrator accounts cannot self-register');
    }

    const email = normalizeEmail(dto.email);
    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
      memoryCost: 19_456,
      timeCost: 2,
      parallelism: 1,
    });

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: dto.name.trim(),
            email,
            passwordHash,
            role: dto.role,
            phone: dto.phone,
            latitude: dto.latitude,
            longitude: dto.longitude,
            radiusKm: dto.radiusKm,
            dietaryPrefs: dto.dietaryPrefs,
          },
          include: { organization: true },
        });

        const pair = await this.buildTokenPair(user, randomUUID());
        await tx.refreshToken.create({
          data: {
            userId: user.id,
            tokenHash: pair.refreshTokenHash,
            familyId: pair.familyId,
            expiresAt: pair.refreshTokenExpiresAt,
          },
        });

        return { user, pair };
      });

      return this.toAuthResponse(result.user, result.pair);
    } catch (error) {
      if (isUniqueConstraintError(error, 'email')) {
        throw new ConflictException('An account with this email already exists');
      }
      throw error;
    }
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    let user = await this.prisma.user.findUnique({
      where: { email: normalizeEmail(dto.email) },
      include: { organization: true },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordValid = await argon2.verify(user.passwordHash, dto.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.isSuspended) {
      if (user.suspendedUntil && user.suspendedUntil.getTime() <= Date.now()) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: {
            isSuspended: false,
            suspendedUntil: null,
            suspensionReason: null,
          },
          include: { organization: true },
        });
      } else {
        throw new ForbiddenException(
          `Account suspended until ${
            user.suspendedUntil?.toISOString() ?? 'further notice'
          }. Reason: ${user.suspensionReason ?? 'policy violation'}`,
        );
      }
    }

    user = await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
      include: { organization: true },
    });

    const pair = await this.buildTokenPair(user, randomUUID());
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: pair.refreshTokenHash,
        familyId: pair.familyId,
        expiresAt: pair.refreshTokenExpiresAt,
      },
    });

    return this.toAuthResponse(user, pair);
  }

  async refresh(dto: RefreshTokenDto): Promise<AuthResponseDto> {
    let payload: RefreshTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<RefreshTokenPayload>(
        dto.refreshToken,
        { secret: this.config.getOrThrow<string>('jwt.refreshSecret') },
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh' || !payload.sub || !payload.familyId) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenHash = sha256(dto.refreshToken);
    const now = new Date();

    const outcome = await this.prisma.$transaction(
      async (tx): Promise<RefreshOutcome> => {
        const stored = await tx.refreshToken.findUnique({
          where: { tokenHash },
          include: { user: { include: { organization: true } } },
        });

        if (!stored) {
          await tx.refreshToken.updateMany({
            where: { familyId: payload.familyId, revokedAt: null },
            data: { revokedAt: now },
          });
          return { kind: 'reuse' };
        }

        if (stored.revokedAt || stored.expiresAt.getTime() <= now.getTime()) {
          await tx.refreshToken.updateMany({
            where: { familyId: stored.familyId, revokedAt: null },
            data: { revokedAt: now },
          });
          return { kind: 'reuse' };
        }

        if (stored.user.isSuspended) {
          await tx.refreshToken.updateMany({
            where: { familyId: stored.familyId, revokedAt: null },
            data: { revokedAt: now },
          });
          return { kind: 'suspended', until: stored.user.suspendedUntil };
        }

        const revoked = await tx.refreshToken.updateMany({
          where: { id: stored.id, revokedAt: null },
          data: { revokedAt: now },
        });

        if (revoked.count !== 1) {
          await tx.refreshToken.updateMany({
            where: { familyId: stored.familyId, revokedAt: null },
            data: { revokedAt: now },
          });
          return { kind: 'reuse' };
        }

        const pair = await this.buildTokenPair(stored.user, stored.familyId);
        const created = await tx.refreshToken.create({
          data: {
            userId: stored.userId,
            tokenHash: pair.refreshTokenHash,
            familyId: pair.familyId,
            expiresAt: pair.refreshTokenExpiresAt,
          },
        });

        await tx.refreshToken.update({
          where: { id: stored.id },
          data: { replacedByTokenId: created.id },
        });

        return { kind: 'ok', user: stored.user, pair };
      },
    );

    if (outcome.kind === 'reuse') {
      this.logger.warn(`Refresh token reuse detected for user ${payload.sub}`);
      throw new UnauthorizedException(
        'Refresh token reuse detected; all sessions in this family were revoked',
      );
    }
    if (outcome.kind === 'suspended') {
      throw new ForbiddenException(
        `Account suspended until ${
          outcome.until?.toISOString() ?? 'further notice'
        }`,
      );
    }

    return this.toAuthResponse(outcome.user, outcome.pair);
  }

  async logout(userId: string, dto: LogoutDto): Promise<{ message: string }> {
    const now = new Date();

    if (dto.refreshToken) {
      try {
        const payload = await this.jwt.verifyAsync<RefreshTokenPayload>(
          dto.refreshToken,
          { secret: this.config.getOrThrow<string>('jwt.refreshSecret') },
        );
        if (payload.familyId) {
          await this.prisma.refreshToken.updateMany({
            where: {
              userId,
              familyId: payload.familyId,
              revokedAt: null,
            },
            data: { revokedAt: now },
          });
        }
      } catch {
        // Logout is idempotent even for an expired/forged token.
      }
    } else {
      await this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
    }

    return { message: 'Logged out successfully' };
  }

  async validateUser(userId: string): Promise<AuthUser> {
    let user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { organization: true },
    });

    if (!user) throw new UnauthorizedException('Account no longer exists');

    if (user.isSuspended) {
      if (user.suspendedUntil && user.suspendedUntil.getTime() <= Date.now()) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: {
            isSuspended: false,
            suspendedUntil: null,
            suspensionReason: null,
          },
          include: { organization: true },
        });
      } else {
        throw new ForbiddenException(
          `Account suspended until ${
            user.suspendedUntil?.toISOString() ?? 'further notice'
          }`,
        );
      }
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organization?.id ?? null,
      organizationStatus: user.organization?.status ?? null,
      isSuspended: false,
    };
  }

  private async buildTokenPair(
    user: Pick<UserWithOrganization, 'id' | 'email' | 'role'>,
    familyId: string,
  ): Promise<TokenPair> {
    const accessPayload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access',
    };

    const refreshPayload: RefreshTokenPayload = {
      sub: user.id,
      jti: randomUUID(),
      familyId,
      type: 'refresh',
    };

    const accessToken = await this.jwt.signAsync(accessPayload, {
      secret: this.config.getOrThrow<string>('jwt.accessSecret'),
      expiresIn: this.config.getOrThrow<string>(
        'jwt.accessExpiresIn',
      ) as unknown as number,
    });

    const refreshToken = await this.jwt.signAsync(refreshPayload, {
      secret: this.config.getOrThrow<string>('jwt.refreshSecret'),
      expiresIn: this.config.getOrThrow<string>(
        'jwt.refreshExpiresIn',
      ) as unknown as number,
    });

    const decoded = this.jwt.decode<RefreshTokenPayload>(refreshToken);
    if (!decoded?.exp) {
      throw new Error('Refresh token was signed without an expiry');
    }

    return {
      accessToken,
      refreshToken,
      refreshTokenHash: sha256(refreshToken),
      refreshTokenExpiresAt: new Date(decoded.exp * 1000),
      familyId,
    };
  }

  private toAuthResponse(
    user: UserWithOrganization,
    pair: TokenPair,
  ): AuthResponseDto {
    return {
      user: toUserResponse(user),
      accessToken: pair.accessToken,
      refreshToken: pair.refreshToken,
      tokenType: 'Bearer',
      accessTokenExpiresIn: this.config.getOrThrow<string>(
        'jwt.accessExpiresIn',
      ),
      refreshTokenExpiresIn: this.config.getOrThrow<string>(
        'jwt.refreshExpiresIn',
      ),
    };
  }
}
