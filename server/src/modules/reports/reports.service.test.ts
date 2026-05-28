import { describe, it, expect } from 'vitest';
import { makeUser, makeStage } from '../../test/factories';
import { dealService } from '../deals/deals.service';
import { reportService } from './reports.service';

describe('reportService.salesSummary', () => {
  it('aggregates pipeline value by stage and avg deal size', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const lead = await makeStage('Lead', 0);
    const won = await makeStage('Won', 1);
    await dealService.create({ id: admin.id, role: 'ADMIN' }, { title: 'a', value: 100, pipelineStageId: lead.id });
    await dealService.create({ id: admin.id, role: 'ADMIN' }, { title: 'b', value: 300, pipelineStageId: won.id });
    const summary = await reportService.salesSummary({ id: admin.id, role: 'ADMIN' });
    expect(summary.totalPipelineValue).toBe(400);
    expect(summary.avgDealSize).toBe(200);
    const leadBucket = summary.byStage.find((s) => s.stageName === 'Lead');
    expect(leadBucket?.value).toBe(100);
  });
});
