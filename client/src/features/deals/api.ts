import { api } from '@/lib/api';
import type { Deal, Paginated, ActivityLog, Task } from '@/types';

export interface DealFilters { pipelineStageId?: string; ownerId?: string; companyId?: string; contactId?: string; page?: number; pageSize?: number; }
export interface DealInput {
  title: string; value?: number; currency?: string; pipelineStageId: string;
  contactId?: string; companyId?: string; expectedCloseDate?: string; probability?: number;
  ownerId?: string; customFields?: Record<string, unknown>;
}
export type DealDetailData = Deal & { tasks: Task[]; activities: ActivityLog[] };

export const dealsApi = {
  list: (filters: DealFilters) => api.get<Paginated<Deal>>('/deals', { params: filters }).then((r) => r.data),
  get: (id: string) => api.get<DealDetailData>(`/deals/${id}`).then((r) => r.data),
  create: (input: DealInput) => api.post<Deal>('/deals', input).then((r) => r.data),
  update: (id: string, input: Partial<DealInput>) => api.patch<Deal>(`/deals/${id}`, input).then((r) => r.data),
  moveStage: (id: string, pipelineStageId: string) => api.patch<Deal>(`/deals/${id}/stage`, { pipelineStageId }).then((r) => r.data),
  remove: (id: string) => api.delete(`/deals/${id}`).then(() => undefined),
};
