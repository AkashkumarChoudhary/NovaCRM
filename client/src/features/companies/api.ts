import { api } from '@/lib/api';
import type { Company, Contact, Deal, Paginated } from '@/types';

export interface CompanyFilters { q?: string; page?: number; pageSize?: number; }
export interface CompanyInput {
  name: string; website?: string; industry?: string; size?: string;
  address?: Record<string, unknown>; customFields?: Record<string, unknown>; ownerId?: string;
}
export type CompanyDetail = Company & { contacts: Contact[]; deals: Deal[]; owner?: { id: string; fullName: string } };

export const companiesApi = {
  list: (filters: CompanyFilters) => api.get<Paginated<Company>>('/companies', { params: filters }).then((r) => r.data),
  get: (id: string) => api.get<CompanyDetail>(`/companies/${id}`).then((r) => r.data),
  create: (input: CompanyInput) => api.post<Company>('/companies', input).then((r) => r.data),
  update: (id: string, input: Partial<CompanyInput>) => api.patch<Company>(`/companies/${id}`, input).then((r) => r.data),
  remove: (id: string) => api.delete(`/companies/${id}`).then(() => undefined),
};
