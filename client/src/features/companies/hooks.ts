import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { companiesApi, CompanyFilters, CompanyInput } from './api';

export function useCompanies(filters: CompanyFilters) {
  return useQuery({ queryKey: ['companies', filters], queryFn: () => companiesApi.list(filters) });
}
export function useCompany(id: string) {
  return useQuery({ queryKey: ['company', id], queryFn: () => companiesApi.get(id), enabled: !!id });
}
export function useCreateCompany() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (i: CompanyInput) => companiesApi.create(i), onSuccess: () => qc.invalidateQueries({ queryKey: ['companies'] }) });
}
export function useUpdateCompany(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (i: Partial<CompanyInput>) => companiesApi.update(id, i),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['company', id] }); qc.invalidateQueries({ queryKey: ['companies'] }); },
  });
}
