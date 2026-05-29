import { api } from '@/lib/api';

export interface SalesSummary {
  totalPipelineValue: number; weightedForecast: number; avgDealSize: number;
  dealsWon: number; dealsLost: number;
  byStage: { stageId: string; stageName: string; color?: string | null; count: number; value: number }[];
}
export interface ActivityReport {
  tasksCompleted: number; newLeads: number; timeline: { day: string; count: number }[];
}

export const reportsApi = {
  salesSummary: () => api.get<SalesSummary>('/reports/sales-summary').then((r) => r.data),
  activity: (days = 30) => api.get<ActivityReport>('/reports/activity', { params: { days } }).then((r) => r.data),
};
