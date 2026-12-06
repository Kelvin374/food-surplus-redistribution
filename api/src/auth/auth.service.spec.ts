import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, jest } from '@jest/globals';
import { AuthService } from './auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

describe('AuthService', () => {
  const prisma = {
    user: {
      create: jest.fn(),
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  const jwt = { signAsync: jest.fn(), decode: jest.fn() };
  const config = { getOrThrow: () => 'value' };

  const service = new AuthService(
    prisma as unknown as PrismaService,
    jwt as unknown as JwtService,
    config as unknown as ConfigService,
  );

  it('maps duplicate email registrations to a conflict', async () => {
    prisma.user.create.mockRejectedValue(
      Object.assign(new Error('Unique constraint failed'), {
        code: 'P2002',
        meta: { target: ['email'] },
      }),
    );

    prisma.$transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) =>
      callback({ user: prisma.user }),
    );

    await expect(
      service.register({
        name: 'Amina Yusuf',
        email: 'amina@example.com',
        password: 'StrongPass1',
        role: 'DONOR',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects login for an unknown user', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login({
        email: 'missing@example.com',
        password: 'StrongPass1',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
