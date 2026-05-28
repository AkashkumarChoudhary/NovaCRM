import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { commentService } from './comments.service';
import { ApiError } from '../../lib/ApiError';

describe('commentService', () => {
  it('creates and lists comments for an entity', async () => {
    const u = await makeUser();
    const entityId = (await makeUser()).id;
    await commentService.create(u.id, { entityType: 'contact', entityId, body: 'Hello' });
    const list = await commentService.listByEntity('contact', entityId);
    expect(list).toHaveLength(1);
    expect(list[0].body).toBe('Hello');
  });
  it('only owner or admin can delete', async () => {
    const author = await makeUser({ role: 'SALES_REP' });
    const intruder = await makeUser({ role: 'SALES_REP' });
    const entityId = (await makeUser()).id;
    const c = await commentService.create(author.id, { entityType: 'deal', entityId, body: 'mine' });
    await expect(commentService.remove({ id: intruder.id, role: 'SALES_REP' }, c.id)).rejects.toBeInstanceOf(ApiError);
    await commentService.remove({ id: author.id, role: 'SALES_REP' }, c.id); // ok
  });
});
