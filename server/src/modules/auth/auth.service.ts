import { prisma } from '../../config/prisma';
import { hashPassword, verifyPassword } from '../../lib/password';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../lib/tokens';
import { tokenStore } from '../../lib/tokenStore';
import { ApiError } from '../../lib/ApiError';
import type { RegisterInput } from './auth.schemas';
import type { User } from '@prisma/client';

const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

function publicUser(u: User) {
  const { passwordHash, ...rest } = u;
  return rest;
}

async function issueTokens(user: Pick<User, 'id' | 'role'>) {
  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const { token: refreshToken, jti } = signRefreshToken({ sub: user.id, role: user.role });
  await tokenStore.add(jti, REFRESH_TTL_SECONDS);
  return { accessToken, refreshToken };
}

export const authService = {
  async register(input: RegisterInput) {
    const exists = await prisma.user.findUnique({ where: { email: input.email } });
    if (exists) throw ApiError.conflict('Email already registered');
    const user = await prisma.user.create({
      data: {
        email: input.email,
        fullName: input.fullName,
        role: input.role,
        managerId: input.managerId ?? null,
        passwordHash: await hashPassword(input.password),
      },
    });
    return publicUser(user);
  },

  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw ApiError.unauthorized('Invalid credentials');
    if (!user.isActive) throw ApiError.forbidden('Account is deactivated');
    if (!(await verifyPassword(password, user.passwordHash))) throw ApiError.unauthorized('Invalid credentials');
    const tokens = await issueTokens(user);
    return { ...tokens, user: publicUser(user) };
  },

  async refresh(refreshToken: string) {
    let claims;
    try { claims = verifyRefreshToken(refreshToken); }
    catch { throw ApiError.unauthorized('Invalid refresh token'); }
    if (await tokenStore.isRevoked(claims.jti)) throw ApiError.unauthorized('Refresh token revoked');
    await tokenStore.revoke(claims.jti); // rotate
    const user = await prisma.user.findUnique({ where: { id: claims.sub } });
    if (!user || !user.isActive) throw ApiError.unauthorized('User unavailable');
    const tokens = await issueTokens(user);
    return { ...tokens, user: publicUser(user) };
  },

  async logout(refreshToken?: string) {
    if (!refreshToken) return;
    try {
      const claims = verifyRefreshToken(refreshToken);
      await tokenStore.revoke(claims.jti);
    } catch { /* already invalid — nothing to do */ }
  },

  async me(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw ApiError.notFound('User not found');
    return publicUser(user);
  },
};
