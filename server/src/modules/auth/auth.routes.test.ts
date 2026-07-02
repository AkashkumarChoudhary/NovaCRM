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

  it('POST /refresh rotates token and rejects reuse', async () => {
    await makeUser({ email: 'refresh@test.dev', password: 'Passw0rd!' });
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'refresh@test.dev', password: 'Passw0rd!' });
    expect(loginRes.status).toBe(200);

    // Extract the refreshToken cookie from set-cookie header
    const cookies = loginRes.headers['set-cookie'] as unknown as string[];
    const refreshCookie = cookies.find((c: string) => c.startsWith('refreshToken='))!;

    // First /refresh call — should succeed and return a new accessToken
    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshCookie);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.accessToken).toBeTruthy();

    // Second /refresh call with the SAME original cookie — must be rejected (rotation)
    const replayRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshCookie);
    expect(replayRes.status).toBe(401);
  });

  it('POST /logout revokes refresh token so subsequent /refresh returns 401', async () => {
    await makeUser({ email: 'logout@test.dev', password: 'Passw0rd!' });
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'logout@test.dev', password: 'Passw0rd!' });
    expect(loginRes.status).toBe(200);

    const cookies = loginRes.headers['set-cookie'] as unknown as string[];
    const refreshCookie = cookies.find((c: string) => c.startsWith('refreshToken='))!;

    // Logout
    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', refreshCookie);
    expect(logoutRes.status).toBe(204);

    // Refresh after logout must be rejected
    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshCookie);
    expect(refreshRes.status).toBe(401);
  });
});
