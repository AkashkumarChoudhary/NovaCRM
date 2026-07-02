import { api } from '@/lib/api';
import type { Contact, Paginated, ActivityLog, Deal, Task } from '@/types';

export interface ContactFilters { q?: string; status?: string; ownerId?: string; page?: number; pageSize?: number; }
export interface ContactInput {
  firstName: string; lastName: string; email?: string; phone?: string; jobTitle?: string;
  companyId?: string; leadSource?: string; status?: string; notes?: string; ownerId?: string;
  customFields?: Record<string, unknown>;
}
export type ContactDetail = Contact & {
  deals: Deal[]; tasks: Task[]; activities: ActivityLog[];
  company?: { id: string; name: string } | null;
};

export const contactsApi = {
  list: (filters: ContactFilters) => api.get<Paginated<Contact>>('/contacts', { params: filters }).then((r) => r.data),
  get: (id: string) => api.get<ContactDetail>(`/contacts/${id}`).then((r) => r.data),
  create: (input: ContactInput) => api.post<Contact>('/contacts', input).then((r) => r.data),
  update: (id: string, input: Partial<ContactInput>) => api.patch<Contact>(`/contacts/${id}`, input).then((r) => r.data),
  remove: (id: string) => api.delete(`/contacts/${id}`).then(() => undefined),
};
