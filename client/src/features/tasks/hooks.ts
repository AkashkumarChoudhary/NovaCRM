import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi, TaskFilters, TaskInput } from './api';

export function useTasks(filters: TaskFilters) {
  return useQuery({ queryKey: ['tasks', filters], queryFn: () => tasksApi.list(filters) });
}
export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (i: TaskInput) => tasksApi.create(i), onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }) });
}
export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<TaskInput> }) => tasksApi.update(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });
}
export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => tasksApi.remove(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }) });
}
