import { describe, it, expect } from 'vitest';
import { makeUser, makeContact, makeDeal, makeStage } from '../../test/factories';
import { commentService } from './comments.service';
import { ApiError } from '../../lib/ApiError';

describe('commentService', () => {
  it('creates and lists comments for an entity the user owns', async () => {
    const u = await makeUser();
    const contact = await makeContact(u.id);
    await commentService.create({ id: u.id, role: 'SALES_REP' }, { entityType: 'contact', entityId: contact.id, body: 'Hello' });
    const list = await commentService.listByEntity({ id: u.id, role: 'SALES_REP' }, 'contact', contact.id);
    expect(list).toHaveLength(1);
    expect(list[0].body).toBe('Hello');
  });

  it('only owner or admin can delete', async () => {
    const author = await makeUser({ role: 'SALES_REP' });
    const intruder = await makeUser({ role: 'SALES_REP' });
    const contact = await makeContact(author.id);
    const c = await commentService.create({ id: author.id, role: 'SALES_REP' }, { entityType: 'contact', entityId: contact.id, body: 'mine' });
    await expect(commentService.remove({ id: intruder.id, role: 'SALES_REP' }, c.id)).rejects.toBeInstanceOf(ApiError);
    await commentService.remove({ id: author.id, role: 'SALES_REP' }, c.id); // ok
  });

  it('SALES_REP gets 403 reading/creating comments on a contact owned by an unrelated user', async () => {
    const owner = await makeUser({ role: 'SALES_REP' });
    const intruder = await makeUser({ role: 'SALES_REP' });
    const contact = await makeContact(owner.id);
    await expect(
      commentService.listByEntity({ id: intruder.id, role: 'SALES_REP' }, 'contact', contact.id),
    ).rejects.toBeInstanceOf(ApiError);
    await expect(
      commentService.create({ id: intruder.id, role: 'SALES_REP' }, { entityType: 'contact', entityId: contact.id, body: 'sneaky' }),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it('SALES_REP gets 403 reading comments on a deal owned by an unrelated user, succeeds on own', async () => {
    const owner = await makeUser({ role: 'SALES_REP' });
    const intruder = await makeUser({ role: 'SALES_REP' });
    const stage = await makeStage('Lead');
    const theirDeal = await makeDeal(owner.id, stage.id);
    const myDeal = await makeDeal(intruder.id, stage.id);
    await expect(
      commentService.listByEntity({ id: intruder.id, role: 'SALES_REP' }, 'deal', theirDeal.id),
    ).rejects.toBeInstanceOf(ApiError);
    const ok = await commentService.listByEntity({ id: intruder.id, role: 'SALES_REP' }, 'deal', myDeal.id);
    expect(ok).toHaveLength(0);
  });

  it('MANAGER can comment on an entity owned by a direct report', async () => {
    const manager = await makeUser({ role: 'MANAGER' });
    const report = await makeUser({ role: 'SALES_REP', managerId: manager.id });
    const contact = await makeContact(report.id);
    const c = await commentService.create({ id: manager.id, role: 'MANAGER' }, { entityType: 'contact', entityId: contact.id, body: 'mgr note' });
    expect(c.body).toBe('mgr note');
  });
});
