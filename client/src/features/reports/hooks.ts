import { useQuery } from '@tanstack/react-query';
import { reportsApi } from './api';

export function useSalesSummary() {
  return useQuery({ queryKey: ['report', 'sales-summary'], queryFn: () => reportsApi.salesSummary() });
}
export function useActivityReport(days = 30) {
  return useQuery({ queryKey: ['report', 'activity', days], queryFn: () => reportsApi.activity(days) });
}
