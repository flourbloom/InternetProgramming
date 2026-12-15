import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { createPrismaMock, type PrismaMock } from '../testing/prisma-mock.js';
import { aUser } from '../testing/fixtures.js';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaMock;
  // A fake JwtService: we test our code, not the jsonwebtoken library
  const jwt = { signAsync: vi.fn().mockResolvedValue('signed.token.here') };

  beforeEach(async () => {
    prisma = createPrismaMock();
    jwt.signAsync.mockClear();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  it('can be created', () => {
    expect(service).toBeDefined();
  });

  let validHash: string;

  beforeAll(async () => {
    validHash = await argon2.hash('student-pass');
  });

  describe('register', () => {
    it('stores a lower-case email and an argon2 hash, never the password', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockImplementation(async ({ data }) =>
        aUser({
          email: data.email,
          name: data.name,
          passwordHash: data.passwordHash,
        }),
      );

      const user = await service.register({
        email: 'Dara@Example.EDU',
        name: 'Dara',
        password: 'student-pass',
      });

      expect(prisma.user.create).toHaveBeenCalledTimes(1);
      const createData = prisma.user.create.mock.calls[0][0].data;
      expect(createData.email).toBe('dara@example.edu');
      expect(createData.passwordHash).toMatch(/^\$argon2/);
      expect(createData).not.toHaveProperty('password');
      expect(user).not.toHaveProperty('passwordHash');
    });

    it('409 if the email is taken, in any letter case', async () => {
      prisma.user.findUnique.mockResolvedValue(aUser());

      await expect(
        service.register({
          email: 'DARA@EXAMPLE.EDU',
          name: 'Dara',
          password: 'student-pass',
        }),
      ).rejects.toThrow(
        new ConflictException('An account with this email already exists'),
      );

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'dara@example.edu' },
      });
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('signs a token with the user id as `sub`, and returns the user without the hash', async () => {
      prisma.user.findUnique.mockResolvedValue(
        aUser({ passwordHash: validHash }),
      );

      const result = await service.login({
        email: 'Dara@Example.EDU',
        password: 'student-pass',
      });

      expect(jwt.signAsync).toHaveBeenCalledWith({
        sub: 3,
        email: 'dara@example.edu',
        role: 'STUDENT',
      });
      expect(result.accessToken).toBe('signed.token.here');
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('the same 401 for a wrong password and for an unknown email', async () => {
      prisma.user.findUnique.mockResolvedValue(
        aUser({ passwordHash: validHash }),
      );
      await expect(
        service.login({ email: 'dara@example.edu', password: 'wrong-pass' }),
      ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));

      prisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.login({
          email: 'unknown@example.edu',
          password: 'student-pass',
        }),
      ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
    });
  });

  describe('me', () => {
    it('returns the user without the hash', async () => {
      prisma.user.findUnique.mockResolvedValue(aUser());

      const user = await service.me(3);

      expect(user).not.toHaveProperty('passwordHash');
      expect(user.email).toBe('dara@example.edu');
    });

    it('401 if the account was deleted after the token was issued', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.me(3)).rejects.toThrow(UnauthorizedException);
    });
  });
});
