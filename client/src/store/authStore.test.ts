import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore } from './authStore';

describe('authStore', () => {
  beforeEach(() => useAuthStore.getState().clear());
  it('stores and clears the access token + user', () => {
    useAuthStore.getState().setAuth('tok', { id: 'u1', fullName: 'A', email: 'a@b.c', role: 'ADMIN', isActive: true, createdAt: '' });
    expect(useAuthStore.getState().accessToken).toBe('tok');
    expect(useAuthStore.getState().user?.role).toBe('ADMIN');
    useAuthStore.getState().clear();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
  });
});
