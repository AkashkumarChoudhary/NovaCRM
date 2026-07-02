import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { contactService } from './contacts.service';
import { ApiError } from '../../lib/ApiError';

describe('contactService', () => {
  it('creates a contact owned by the creator by default', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const c = await contactService.create({ id: rep.id, role: 'SALES_REP' }, { firstName: 'Ada', lastName: 'Lovelace', status: 'LEAD' });
    expect(c.ownerId).toBe(rep.id);
    expect(c.firstName).toBe('Ada');
  });

  it('lists only own contacts for SALES_REP', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const other = await makeUser({ role: 'SALES_REP' });
    await contactService.create({ id: rep.id, role: 'SALES_REP' }, { firstName: 'Mine', lastName: 'X', status: 'LEAD' });
    await contactService.create({ id: other.id, role: 'SALES_REP' }, { firstName: 'Theirs', lastName: 'Y', status: 'LEAD' });
    const res = await contactService.list({ id: rep.id, role: 'SALES_REP' }, { page: 1, pageSize: 20 });
    expect(res.data).toHaveLength(1);
    expect(res.data[0].firstName).toBe('Mine');
    expect(res.meta.total).toBe(1);
  });

  it('ADMIN sees all contacts', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const admin = await makeUser({ role: 'ADMIN' });
    await contactService.create({ id: rep.id, role: 'SALES_REP' }, { firstName: 'A', lastName: 'B', status: 'LEAD' });
    const res = await contactService.list({ id: admin.id, role: 'ADMIN' }, { page: 1, pageSize: 20 });
    expect(res.meta.total).toBe(1);
  });

  it('full-text search matches by name', async () => {
    const rep = await makeUser({ role: 'ADMIN' });
    await contactService.create({ id: rep.id, role: 'ADMIN' }, { firstName: 'Grace', lastName: 'Hopper', status: 'LEAD' });
    await contactService.create({ id: rep.id, role: 'ADMIN' }, { firstName: 'Alan', lastName: 'Turing', status: 'LEAD' });
    const res = await contactService.list({ id: rep.id, role: 'ADMIN' }, { q: 'Hopper', page: 1, pageSize: 20 });
    expect(res.data).toHaveLength(1);
    expect(res.data[0].lastName).toBe('Hopper');
  });

  it('soft-deletes and hides the contact afterward', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const c = await contactService.create({ id: admin.id, role: 'ADMIN' }, { firstName: 'Z', lastName: 'Q', status: 'LEAD' });
    await contactService.remove({ id: admin.id, role: 'ADMIN' }, c.id);
    await expect(contactService.getById({ id: admin.id, role: 'ADMIN' }, c.id)).rejects.toBeInstanceOf(ApiError);
  });

  it('SALES_REP cannot list by another rep\'s ownerId', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const other = await makeUser({ role: 'SALES_REP' });
    await contactService.create({ id: other.id, role: 'SALES_REP' }, { firstName: 'Secret', lastName: 'Z', status: 'LEAD' });
    await expect(
      contactService.list({ id: rep.id, role: 'SALES_REP' }, { ownerId: other.id, page: 1, pageSize: 20 }),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it('SALES_REP full-text search returns only own matching contacts', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const other = await makeUser({ role: 'SALES_REP' });
    await contactService.create({ id: rep.id, role: 'SALES_REP' }, { firstName: 'Katherine', lastName: 'Johnson', status: 'LEAD' });
    await contactService.create({ id: other.id, role: 'SALES_REP' }, { firstName: 'Katherine', lastName: 'Johnson', status: 'LEAD' });
    const res = await contactService.list({ id: rep.id, role: 'SALES_REP' }, { q: 'Johnson', page: 1, pageSize: 20 });
    expect(res.data).toHaveLength(1);
    expect(res.data[0].ownerId).toBe(rep.id);
    expect(res.meta.total).toBe(1);
  });

  it('SALES_REP cannot update another rep\'s contact', async () => {
    const owner = await makeUser({ role: 'SALES_REP' });
    const intruder = await makeUser({ role: 'SALES_REP' });
    const c = await contactService.create({ id: owner.id, role: 'SALES_REP' }, { firstName: 'P', lastName: 'R', status: 'LEAD' });
    await expect(
      contactService.update({ id: intruder.id, role: 'SALES_REP' }, c.id, { notes: 'hacked' }),
    ).rejects.toBeInstanceOf(ApiError);
  });
});
