import { describe, it, expect, beforeEach } from 'vitest';
import { makeUser } from '../test/factories';
import { ownerScopeWhere } from './scope';

describe('ownerScopeWhere', () => {
  it('ADMIN gets an empty filter (all records)', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    expect(await ownerScopeWhere({ id: admin.id, role: 'ADMIN' })).toEqual({});
  });
  it('SALES_REP is restricted to own ownerId', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    expect(await ownerScopeWhere({ id: rep.id, role: 'SALES_REP' })).toEqual({ ownerId: { in: [rep.id] } });
  });
  it('MANAGER sees self plus direct reports', async () => {
    const mgr = await makeUser({ role: 'MANAGER' });
    const rep = await makeUser({ role: 'SALES_REP', managerId: mgr.id });
    const scope = await ownerScopeWhere({ id: mgr.id, role: 'MANAGER' });
    expect(scope.ownerId!.in).toEqual(expect.arrayContaining([mgr.id, rep.id]));
    expect(scope.ownerId!.in).toHaveLength(2);
  });
});
