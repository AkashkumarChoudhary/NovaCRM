import { useQuery } from '@tanstack/react-query';
import { stagesApi } from './api';
export function useStages() {
  return useQuery({ queryKey: ['stages'], queryFn: () => stagesApi.list(), staleTime: 5 * 60_000 });
}
