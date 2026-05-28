import { describe, it, expect } from 'vitest';
import { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken } from './tokens';

describe('tokens', () => {
  const payload = { sub: 'user-1', role: 'ADMIN' as const };
  it('signs and verifies an access token', () => {
    const t = signAccessToken(payload);
    const decoded = verifyAccessToken(t);
    expect(decoded.sub).toBe('user-1');
    expect(decoded.role).toBe('ADMIN');
  });
  it('refresh token carries a jti', () => {
    const { token, jti } = signRefreshToken(payload);
    const decoded = verifyRefreshToken(token);
    expect(decoded.jti).toBe(jti);
    expect(decoded.sub).toBe('user-1');
  });
  it('access secret cannot verify a refresh token', () => {
    const { token } = signRefreshToken(payload);
    expect(() => verifyAccessToken(token)).toThrow();
  });
});
