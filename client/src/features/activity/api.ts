import { api } from '@/lib/api';
import type { ActivityLog } from '@/types';
export const activityApi = {
  list: (entityType: string, entityId: string) =>
    api.get<ActivityLog[]>('/activity', { params: { entityType, entityId } }).then((r) => r.data),
};
