import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import type { User } from '../generated/prisma/client.js';
import type { JwtPayload } from './auth-user.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

export type PublicUser = Omit<User, 'passwordHash'>;

// Never send the hash to the client, not even to its owner
export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _passwordHash, ...publicUser } = user;
  return publicUser;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) { }

  // TODO B1: register
  //  - lower-case the email; 409 ConflictException if a user with it already exists
  //  - store argon2.hash(dto.password) as passwordHash (never the password itself)
  //  - return toPublicUser(user)
  async register(dto: RegisterDto): Promise<PublicUser> {
    const email = dto.email.toLowerCase();
    const existEmail = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existEmail) {
      throw new ConflictException('An account with this email already exists');
    }
    const user = await this.prisma.user.create({
      data: {
        email,
        name: dto.name,
        passwordHash: await argon2.hash(dto.password),
      }
    })
    return toPublicUser(user);
    // void [dto, ConflictException, argon2];
    // throw new Error('TODO B1');
  }

  // TODO B2: login
  //  - find the user by (lower-cased) email and check argon2.verify(user.passwordHash, dto.password)
  //  - if either fails: 401 UnauthorizedException('Invalid email or password'), the SAME message for both
  //  - sign a JwtPayload { sub, email, role } with this.jwt.signAsync
  //  - return { accessToken, user: toPublicUser(user) }
  async login(dto: LoginDto): Promise<{ accessToken: string; user: PublicUser }> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (!user) throw new UnauthorizedException('Invalid email or password');
    const isPasswordValid = await argon2.verify(user.passwordHash, dto.password);
    if (!isPasswordValid) throw new UnauthorizedException('Invalid email or password');

    const jwtPayload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role
    }

    const accessToken = await this.jwt.signAsync(jwtPayload);
    return {
      accessToken,
      user: toPublicUser(user),
    }
    // void [dto, {} as JwtPayload];
    // throw new Error('TODO B2');
  }

  async me(id: number): Promise<PublicUser> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new UnauthorizedException(); // the account was deleted after login
    return toPublicUser(user);
  }
}
