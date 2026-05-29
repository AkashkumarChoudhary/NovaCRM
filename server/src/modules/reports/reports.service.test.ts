import { describe, it, expect } from 'vitest';
import { makeUser, makeStage, makeTask, makeContact } from '../../test/factories';
import { dealService } from '../deals/deals.service';
import { reportService } from './reports.service';
import { prisma } from '../../config/prisma';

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

  it('scopes pipeline value to a non-admin\'s own deals', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const other = await makeUser({ role: 'SALES_REP' });
    const lead = await makeStage('Lead', 0);
    await dealService.create({ id: rep.id, role: 'SALES_REP' }, { title: 'mine', value: 100, pipelineStageId: lead.id });
    await dealService.create({ id: other.id, role: 'SALES_REP' }, { title: 'theirs', value: 999, pipelineStageId: lead.id });
    const summary = await reportService.salesSummary({ id: rep.id, role: 'SALES_REP' });
    expect(summary.totalPipelineValue).toBe(100);
    const leadBucket = summary.byStage.find((s) => s.stageName === 'Lead');
    expect(leadBucket?.value).toBe(100);
  });
});

describe('reportService.activity', () => {
  it('counts completed tasks and new leads within the user\'s scope', async () => {
    const rep = await makeUser({ role: 'SALES_REP' });
    const other = await makeUser({ role: 'SALES_REP' });
    // a completed task assigned to rep, plus a completed one for other
    const t1 = await makeTask(rep.id, rep.id);
    await prisma.task.update({ where: { id: t1.id }, data: { status: 'COMPLETED' } });
    const t2 = await makeTask(other.id, other.id);
    await prisma.task.update({ where: { id: t2.id }, data: { status: 'COMPLETED' } });
    // a LEAD contact owned by rep
    await makeContact(rep.id);
    // a LEAD contact owned by other
    await makeContact(other.id);

    const res = await reportService.activity({ id: rep.id, role: 'SALES_REP' });
    expect(res.tasksCompleted).toBe(1);
    expect(res.newLeads).toBe(1);
    expect(Array.isArray(res.timeline)).toBe(true);
  });
});
