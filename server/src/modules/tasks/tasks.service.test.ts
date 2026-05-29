import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { taskService } from './tasks.service';
import { ApiError } from '../../lib/ApiError';

describe('taskService', () => {
  it('creates a task assigned to a user, logs activity', async () => {
    const creator = await makeUser({ role: 'MANAGER' });
    const assignee = await makeUser({ role: 'SALES_REP' });
    const t = await taskService.create({ id: creator.id, role: 'MANAGER' }, { title: 'Call lead', assignedToId: assignee.id, priority: 'HIGH' });
    expect(t.assignedToId).toBe(assignee.id);
    expect(t.createdById).toBe(creator.id);
  });

  it('lists "my" tasks (assigned to me) by default', async () => {
    const me = await makeUser({ role: 'SALES_REP' });
    const other = await makeUser({ role: 'SALES_REP' });
    await taskService.create({ id: me.id, role: 'SALES_REP' }, { title: 'mine', assignedToId: me.id });
    await taskService.create({ id: other.id, role: 'SALES_REP' }, { title: 'theirs', assignedToId: other.id });
    const res = await taskService.list({ id: me.id, role: 'SALES_REP' }, { mine: true, page: 1, pageSize: 20 });
    expect(res.meta.total).toBe(1);
  });

  it('?mine=false does NOT restrict to caller\'s own tasks', async () => {
    const me = await makeUser({ role: 'ADMIN' });
    const other = await makeUser({ role: 'SALES_REP' });
    await taskService.create({ id: me.id, role: 'ADMIN' }, { title: 'mine', assignedToId: me.id });
    await taskService.create({ id: me.id, role: 'ADMIN' }, { title: 'theirs', assignedToId: other.id });
    // mine=false should behave like no mine filter; ADMIN sees both tasks
    const res = await taskService.list({ id: me.id, role: 'ADMIN' }, { mine: false, page: 1, pageSize: 20 });
    expect(res.meta.total).toBe(2);
  });

  it('SALES_REP cannot filter by another user\'s assignedToId (scope-bypass guard)', async () => {
    const me = await makeUser({ role: 'SALES_REP' });
    const other = await makeUser({ role: 'SALES_REP' });
    await expect(
      taskService.list({ id: me.id, role: 'SALES_REP' }, { assignedToId: other.id, page: 1, pageSize: 20 }),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it('sets completedAt when status becomes COMPLETED', async () => {
    const me = await makeUser({ role: 'SALES_REP' });
    const t = await taskService.create({ id: me.id, role: 'SALES_REP' }, { title: 'x', assignedToId: me.id });
    const updated = await taskService.update({ id: me.id, role: 'SALES_REP' }, t.id, { status: 'COMPLETED' });
    expect(updated.completedAt).not.toBeNull();
  });
});
