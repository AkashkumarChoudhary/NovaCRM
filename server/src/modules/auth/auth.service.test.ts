import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { authService } from './auth.service';
import { ApiError } from '../../lib/ApiError';

describe('authService', () => {
  it('login returns tokens + user for valid credentials', async () => {
    await makeUser({ email: 'a@test.dev', password: 'Passw0rd!' });
    const res = await authService.login('a@test.dev', 'Passw0rd!');
    expect(res.accessToken).toBeTruthy();
    expect(res.refreshToken).toBeTruthy();
    expect(res.user.email).toBe('a@test.dev');
    expect((res.user as any).passwordHash).toBeUndefined();
  });
  it('login rejects wrong password', async () => {
    await makeUser({ email: 'b@test.dev', password: 'Passw0rd!' });
    await expect(authService.login('b@test.dev', 'wrong')).rejects.toBeInstanceOf(ApiError);
  });
  it('login rejects inactive user', async () => {
    await makeUser({ email: 'c@test.dev', password: 'Passw0rd!', isActive: false });
    await expect(authService.login('c@test.dev', 'Passw0rd!')).rejects.toBeInstanceOf(ApiError);
  });
  it('register creates a user and hashes password', async () => {
    const user = await authService.register({ email: 'd@test.dev', password: 'Passw0rd!', fullName: 'Dee', role: 'SALES_REP' });
    expect(user.email).toBe('d@test.dev');
    expect((user as any).passwordHash).toBeUndefined();
  });
  it('refresh issues a new access token and rotates refresh', async () => {
    await makeUser({ email: 'e@test.dev', password: 'Passw0rd!' });
    const { refreshToken } = await authService.login('e@test.dev', 'Passw0rd!');
    const rotated = await authService.refresh(refreshToken);
    expect(rotated.accessToken).toBeTruthy();
    expect(rotated.refreshToken).not.toBe(refreshToken);
    // old refresh now revoked
    await expect(authService.refresh(refreshToken)).rejects.toBeInstanceOf(ApiError);
  });
});
