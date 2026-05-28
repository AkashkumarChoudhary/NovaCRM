import { describe, it, expect } from 'vitest';
import { makeUser } from '../../test/factories';
import { companyService } from './companies.service';
import { ApiError } from '../../lib/ApiError';

describe('companyService', () => {
  it('creates and gets a company with contacts included', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const co = await companyService.create({ id: admin.id, role: 'ADMIN' }, { name: 'Acme', industry: 'Tech' });
    const fetched = await companyService.getById({ id: admin.id, role: 'ADMIN' }, co.id);
    expect(fetched.name).toBe('Acme');
    expect(Array.isArray(fetched.contacts)).toBe(true);
  });
  it('SALES_REP only lists own companies', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const other = await makeUser({ role: 'SALES_REP' });
    await companyService.create({ id: rep.id, role: 'SALES_REP' }, { name: 'Mine' });
    await companyService.create({ id: other.id, role: 'SALES_REP' }, { name: 'Theirs' });
    const res = await companyService.list({ id: rep.id, role: 'SALES_REP' }, { page: 1, pageSize: 20 });
    expect(res.meta.total).toBe(1);
  });

  it('SALES_REP cannot getById another rep\'s company', async () => {
    const repA = await makeUser({ role: 'SALES_REP' });
    const repB = await makeUser({ role: 'SALES_REP' });
    const co = await companyService.create({ id: repA.id, role: 'SALES_REP' }, { name: 'OwnedByA' });
    await expect(
      companyService.getById({ id: repB.id, role: 'SALES_REP' }, co.id),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it('SALES_REP cannot update another rep\'s company', async () => {
    const repA = await makeUser({ role: 'SALES_REP' });
    const repB = await makeUser({ role: 'SALES_REP' });
    const co = await companyService.create({ id: repA.id, role: 'SALES_REP' }, { name: 'OwnedByA2' });
    await expect(
      companyService.update({ id: repB.id, role: 'SALES_REP' }, co.id, { name: 'hijacked' }),
    ).rejects.toBeInstanceOf(ApiError);
  });
});
