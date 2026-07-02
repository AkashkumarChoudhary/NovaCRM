import { describe, it, expect } from 'vitest';
import { makeUser, makeContact } from '../../test/factories';
import { activityService } from './activity.service';
import { assertCanAccessEntity } from '../../lib/scope';
import { ApiError } from '../../lib/ApiError';
import { prisma } from '../../config/prisma';

describe('activityService.log', () => {
  it('writes an activity row', async () => {
    const user = await makeUser();
    const entityId = (await makeUser()).id; // any uuid
    await activityService.log({
      userId: user.id, entityType: 'contact', entityId, action: 'created', changes: { name: 'X' },
    });
    const rows = await prisma.activityLog.findMany({ where: { entityType: 'contact', entityId } });
    expect(rows).toHaveLength(1);
    expect(rows[0].action).toBe('created');
  });
});

describe('activity timeline entity-access gate', () => {
  it('SALES_REP gets 403 reading the timeline of an entity they do not own, succeeds on own', async () => {
    const owner = await makeUser({ role: 'SALES_REP' });
    const intruder = await makeUser({ role: 'SALES_REP' });
    const theirs = await makeContact(owner.id);
    const mine = await makeContact(intruder.id);
    await expect(
      assertCanAccessEntity({ id: intruder.id, role: 'SALES_REP' }, 'contact', theirs.id),
    ).rejects.toBeInstanceOf(ApiError);
    // own entity: no throw
    await assertCanAccessEntity({ id: intruder.id, role: 'SALES_REP' }, 'contact', mine.id);
  });

  it('MANAGER can read the timeline of an entity owned by a direct report', async () => {
    const manager = await makeUser({ role: 'MANAGER' });
    const report = await makeUser({ role: 'SALES_REP', managerId: manager.id });
    const contact = await makeContact(report.id);
    await assertCanAccessEntity({ id: manager.id, role: 'MANAGER' }, 'contact', contact.id);
  });
});
