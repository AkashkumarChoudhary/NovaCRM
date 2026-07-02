import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { userService } from './users.service';

describe('userService', () => {
  it('lists users without password hashes', async () => {
    await makeUser();
    const res = await userService.list({ page: 1, pageSize: 20 });
    expect((res.data[0] as any).passwordHash).toBeUndefined();
  });
  it('updates a user role and active flag', async () => {
    const u = await makeUser({ role: 'SALES_REP' });
    const updated = await userService.update(u.id, { role: 'MANAGER', isActive: false });
    expect(updated.role).toBe('MANAGER');
    expect(updated.isActive).toBe(false);
  });
});
