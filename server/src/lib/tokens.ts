import jwt, { type SignOptions } from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env';
import type { Role } from '@prisma/client';

export interface TokenPayload { sub: string; role: Role }
export interface AccessClaims extends TokenPayload { iat: number; exp: number }
export interface RefreshClaims extends TokenPayload { jti: string; iat: number; exp: number }

export function signAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: env.ACCESS_TOKEN_TTL } as SignOptions);
}

export function signRefreshToken(payload: TokenPayload): { token: string; jti: string } {
  const jti = randomUUID();
  const token = jwt.sign({ ...payload, jti }, env.JWT_REFRESH_SECRET, { expiresIn: env.REFRESH_TOKEN_TTL } as SignOptions);
  return { token, jti };
}

export function verifyAccessToken(token: string): AccessClaims {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessClaims;
}

export function verifyRefreshToken(token: string): RefreshClaims {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshClaims;
}

/** Convert a JWT-style duration string ("15m","7d","3600s","2h") to seconds. */
export function durationToSeconds(value: string): number {
  const m = /^(\d+)\s*([smhd])$/.exec(value.trim());
  if (!m) {
    const n = Number(value);
    if (Number.isFinite(n)) return n; // bare number = seconds
    throw new Error(`Invalid duration: ${value}`);
  }
  const n = Number(m[1]);
  const unit = m[2];
  const mult = unit === 's' ? 1 : unit === 'm' ? 60 : unit === 'h' ? 3600 : 86400;
  return n * mult;
}

export const refreshTtlSeconds = durationToSeconds(env.REFRESH_TOKEN_TTL);
