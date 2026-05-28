import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { activityService } from './activity.service';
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
