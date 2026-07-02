import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contactsApi, ContactFilters, ContactInput } from './api';

export function useContacts(filters: ContactFilters) {
  return useQuery({ queryKey: ['contacts', filters], queryFn: () => contactsApi.list(filters) });
}
export function useContact(id: string) {
  return useQuery({ queryKey: ['contact', id], queryFn: () => contactsApi.get(id), enabled: !!id });
}
export function useCreateContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ContactInput) => contactsApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contacts'] }),
  });
}
export function useUpdateContact(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<ContactInput>) => contactsApi.update(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['contact', id] });
      qc.invalidateQueries({ queryKey: ['contacts'] });
    },
  });
}
export function useDeleteContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => contactsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contacts'] }),
  });
}
