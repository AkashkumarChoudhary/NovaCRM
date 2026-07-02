import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app';
import { makeUser } from '../../test/factories';
import { signAccessToken } from '../../lib/tokens';

const app = createApp();
const authFor = (u: { id: string; role: any }) => `Bearer ${signAccessToken({ sub: u.id, role: u.role })}`;

describe('contacts routes', () => {
  it('requires authentication', async () => {
    expect((await request(app).get('/api/v1/contacts')).status).toBe(401);
  });
  it('creates and lists a contact', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const create = await request(app).post('/api/v1/contacts').set('Authorization', authFor(rep))
      .send({ firstName: 'Ada', lastName: 'Lovelace' });
    expect(create.status).toBe(201);
    const list = await request(app).get('/api/v1/contacts').set('Authorization', authFor(rep));
    expect(list.status).toBe(200);
    expect(list.body.meta.total).toBe(1);
  });
  it('rejects invalid body with 400', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const res = await request(app).post('/api/v1/contacts').set('Authorization', authFor(rep)).send({ firstName: '' });
    expect(res.status).toBe(400);
  });
});
