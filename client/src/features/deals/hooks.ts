import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dealsApi, DealFilters, DealInput } from './api';
import type { Paginated, Deal } from '@/types';

// Board uses the max page size so all deals appear across columns.
export const BOARD_DEAL_FILTERS = { pageSize: 200 } as const satisfies DealFilters;

export function useDeals(filters: DealFilters = {}) {
  return useQuery({ queryKey: ['deals', filters], queryFn: () => dealsApi.list(filters) });
}
export function useDeal(id: string) {
  return useQuery({ queryKey: ['deal', id], queryFn: () => dealsApi.get(id), enabled: !!id });
}
export function useCreateDeal() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (i: DealInput) => dealsApi.create(i), onSuccess: () => qc.invalidateQueries({ queryKey: ['deals'] }) });
}
export function useUpdateDeal(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (i: Partial<DealInput>) => dealsApi.update(id, i),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['deal', id] }); qc.invalidateQueries({ queryKey: ['deals'] }); },
  });
}

// Optimistic stage move keyed by the board filter (we use {} for the full board).
export function useMoveStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, stageId }: { id: string; stageId: string }) => dealsApi.moveStage(id, stageId),
    onMutate: async ({ id, stageId }) => {
      await qc.cancelQueries({ queryKey: ['deals'] });
      const prev = qc.getQueryData<Paginated<Deal>>(['deals', BOARD_DEAL_FILTERS]);
      if (prev) {
        qc.setQueryData<Paginated<Deal>>(['deals', BOARD_DEAL_FILTERS], {
          ...prev,
          data: prev.data.map((d) => (d.id === id ? { ...d, pipelineStageId: stageId } : d)),
        });
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => { if (ctx?.prev) qc.setQueryData(['deals', BOARD_DEAL_FILTERS], ctx.prev); },
    onSettled: () => qc.invalidateQueries({ queryKey: ['deals'] }),
  });
}
