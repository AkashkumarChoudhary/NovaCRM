import { describe, it, expect } from 'vitest';
import { resolveSocketUser } from './socketAuth';
import { signAccessToken } from '../lib/tokens';

describe('resolveSocketUser', () => {
  it('returns the user from a valid token', () => {
    const token = signAccessToken({ sub: 'u1', role: 'ADMIN' });
    const user = resolveSocketUser(token);
    expect(user).toEqual({ id: 'u1', role: 'ADMIN' });
  });
  it('returns null for a missing/invalid token', () => {
    expect(resolveSocketUser(undefined)).toBeNull();
    expect(resolveSocketUser('garbage')).toBeNull();
  });
});
