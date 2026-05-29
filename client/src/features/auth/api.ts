import { api } from '@/lib/api';
import type { AuthResponse, User, Role } from '@/types';

export const authApi = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }).then((r) => r.data),
  logout: () => api.post('/auth/logout').then(() => undefined),
  me: () => api.get<User>('/auth/me').then((r) => r.data),
  register: (input: { email: string; password: string; fullName: string; role: Role; managerId?: string }) =>
    api.post<User>('/auth/register', input).then((r) => r.data),
};
