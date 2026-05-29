import { api } from '@/lib/api';
import type { Comment } from '@/types';

export const commentsApi = {
  list: (entityType: string, entityId: string) =>
    api.get<Comment[]>('/comments', { params: { entityType, entityId } }).then((r) => r.data),
  create: (input: { entityType: string; entityId: string; body: string }) =>
    api.post<Comment>('/comments', input).then((r) => r.data),
  remove: (id: string) => api.delete(`/comments/${id}`).then(() => undefined),
};
