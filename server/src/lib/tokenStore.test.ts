import { describe, it, expect } from 'vitest';
import { tokenStore } from './tokenStore';

describe('tokenStore (memory)', () => {
  it('records a jti as valid then revokes it', async () => {
    await tokenStore.add('jti-1', 1000);
    expect(await tokenStore.isRevoked('jti-1')).toBe(false);
    await tokenStore.revoke('jti-1');
    expect(await tokenStore.isRevoked('jti-1')).toBe(true);
  });
  it('unknown jti is treated as revoked', async () => {
    expect(await tokenStore.isRevoked('never-issued')).toBe(true);
  });
});
