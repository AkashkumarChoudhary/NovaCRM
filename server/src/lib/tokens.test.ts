import { describe, it, expect } from 'vitest';
import { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken, durationToSeconds } from './tokens';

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

  it('durationToSeconds parses JWT-style duration strings', () => {
    expect(durationToSeconds('15m')).toBe(900);
    expect(durationToSeconds('7d')).toBe(604800);
    expect(durationToSeconds('3600s')).toBe(3600);
    expect(durationToSeconds('2h')).toBe(7200);
    expect(durationToSeconds('3600')).toBe(3600);
  });
});
