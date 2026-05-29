import { api } from '@/lib/api';
import type { User, Paginated, Role } from '@/types';

export interface CustomFieldDef { key: string; label: string; type: 'text' | 'number' | 'date' | 'select'; options?: string[]; }
export interface CustomFieldsConfig { contact: CustomFieldDef[]; company: CustomFieldDef[]; deal: CustomFieldDef[]; }

export const adminApi = {
  listUsers: (q?: string) => api.get<Paginated<User>>('/users', { params: { q } }).then((r) => r.data),
  updateUser: (id: string, input: Partial<Pick<User, 'role' | 'isActive' | 'fullName' | 'managerId'>>) =>
    api.patch<User>(`/users/${id}`, input).then((r) => r.data),
  getCustomFields: () => api.get<CustomFieldsConfig>('/settings/custom-fields').then((r) => r.data),
  setCustomFields: (config: CustomFieldsConfig) => api.put<CustomFieldsConfig>('/settings/custom-fields', config).then((r) => r.data),
};
export type { Role };
