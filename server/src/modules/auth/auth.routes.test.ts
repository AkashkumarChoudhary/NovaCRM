import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app';
import { makeUser } from '../../test/factories';
import { signAccessToken } from '../../lib/tokens';

const app = createApp();

describe('auth routes', () => {
  it('POST /login returns tokens and sets cookies', async () => {
    await makeUser({ email: 'login@test.dev', password: 'Passw0rd!' });
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'login@test.dev', password: 'Passw0rd!' });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    expect((res.headers['set-cookie'] as unknown as string[]).join(';')).toMatch(/refreshToken/);
  });

  it('POST /login rejects bad credentials with 401', async () => {
    await makeUser({ email: 'x@test.dev', password: 'Passw0rd!' });
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'x@test.dev', password: 'nope' });
    expect(res.status).toBe(401);
  });

  it('POST /register requires ADMIN', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const token = signAccessToken({ sub: rep.id, role: 'SALES_REP' });
    const res = await request(app).post('/api/v1/auth/register')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'new@test.dev', password: 'Passw0rd!', fullName: 'New', role: 'SALES_REP' });
    expect(res.status).toBe(403);
  });

  it('ADMIN can register a user (201)', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const token = signAccessToken({ sub: admin.id, role: 'ADMIN' });
    const res = await request(app).post('/api/v1/auth/register')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'new2@test.dev', password: 'Passw0rd!', fullName: 'New2', role: 'SALES_REP' });
    expect(res.status).toBe(201);
    expect(res.body.email).toBe('new2@test.dev');
  });

  it('GET /me requires auth', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });
});
