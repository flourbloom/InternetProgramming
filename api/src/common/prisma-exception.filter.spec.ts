import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { toHttpException } from './prisma-exception.filter.js';

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError('Database error', {
    code,
    clientVersion: 'test',
  });
}

describe('toHttpException', () => {
  it('maps P2002 (unique constraint) to ConflictException (409)', () => {
    const result = toHttpException(prismaError('P2002'));
    expect(result).toBeInstanceOf(ConflictException);
    expect(result?.getStatus()).toBe(409);
  });

  it('maps P2025 (row not found) to NotFoundException (404)', () => {
    const result = toHttpException(prismaError('P2025'));
    expect(result).toBeInstanceOf(NotFoundException);
    expect(result?.getStatus()).toBe(404);
  });

  it('maps P2003 (foreign key) to ConflictException (409)', () => {
    const result = toHttpException(prismaError('P2003'));
    expect(result).toBeInstanceOf(ConflictException);
    expect(result?.getStatus()).toBe(409);
  });

  it('returns undefined for unknown Prisma error codes', () => {
    expect(toHttpException(prismaError('P2000'))).toBeUndefined();
  });
});
