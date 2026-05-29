import { useQuery } from '@tanstack/react-query';
import { activityApi } from './api';
export function useActivity(entityType: string, entityId: string) {
  return useQuery({
    queryKey: ['activity', entityType, entityId],
    queryFn: () => activityApi.list(entityType, entityId),
    enabled: !!entityId,
  });
}
