import { api } from '@/lib/api';
import type { Task, Paginated } from '@/types';

export interface TaskFilters {
  mine?: boolean; status?: string; priority?: string; assignedToId?: string;
  relatedDealId?: string; relatedContactId?: string; page?: number; pageSize?: number;
}
export interface TaskInput {
  title: string; description?: string; dueDate?: string; priority?: string; status?: string;
  assignedToId: string; relatedContactId?: string; relatedDealId?: string;
}

export const tasksApi = {
  list: (filters: TaskFilters) => api.get<Paginated<Task>>('/tasks', { params: filters }).then((r) => r.data),
  create: (input: TaskInput) => api.post<Task>('/tasks', input).then((r) => r.data),
  update: (id: string, input: Partial<TaskInput>) => api.patch<Task>(`/tasks/${id}`, input).then((r) => r.data),
  remove: (id: string) => api.delete(`/tasks/${id}`).then(() => undefined),
};
