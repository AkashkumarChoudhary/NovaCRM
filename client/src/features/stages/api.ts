import { api } from '@/lib/api';
import type { PipelineStage } from '@/types';
export const stagesApi = {
  list: () => api.get<PipelineStage[]>('/pipeline-stages').then((r) => r.data),
};
