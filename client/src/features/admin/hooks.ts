import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, CustomFieldsConfig } from './api';
import type { User } from '@/types';

export function useUsers(q?: string) {
  return useQuery({ queryKey: ['users', q ?? ''], queryFn: () => adminApi.listUsers(q) });
}
export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<Pick<User, 'role' | 'isActive' | 'fullName' | 'managerId'>> }) => adminApi.updateUser(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}
export function useCustomFields() {
  return useQuery({ queryKey: ['custom-fields'], queryFn: () => adminApi.getCustomFields() });
}
export function useSaveCustomFields() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (config: CustomFieldsConfig) => adminApi.setCustomFields(config),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['custom-fields'] }),
  });
}
