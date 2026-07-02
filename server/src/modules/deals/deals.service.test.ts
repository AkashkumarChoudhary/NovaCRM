import { describe, it, expect } from 'vitest';
import { makeUser, makeStage } from '../../test/factories';
import { dealService } from './deals.service';
import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';

describe('dealService', () => {
  it('creates a deal and logs activity', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const stage = await makeStage('Lead', 0);
    const deal = await dealService.create({ id: admin.id, role: 'ADMIN' }, { title: 'Big Deal', value: 1000, pipelineStageId: stage.id, probability: 20 });
    expect(deal.title).toBe('Big Deal');
    const logs = await prisma.activityLog.findMany({ where: { entityType: 'deal', entityId: deal.id } });
    expect(logs.some((l) => l.action === 'created')).toBe(true);
  });

  it('moveStage updates stage and logs a stage change', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const lead = await makeStage('Lead', 0);
    const won = await makeStage('Won', 1);
    const deal = await dealService.create({ id: admin.id, role: 'ADMIN' }, { title: 'X', value: 1, pipelineStageId: lead.id });
    const moved = await dealService.moveStage({ id: admin.id, role: 'ADMIN' }, deal.id, won.id);
    expect(moved.pipelineStageId).toBe(won.id);
    const logs = await prisma.activityLog.findMany({ where: { entityType: 'deal', entityId: deal.id, action: 'stage_changed' } });
    expect(logs).toHaveLength(1);
  });

  it('filters deals by stage', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const s1 = await makeStage('A', 0);
    const s2 = await makeStage('B', 1);
    await dealService.create({ id: admin.id, role: 'ADMIN' }, { title: 'd1', value: 1, pipelineStageId: s1.id });
    await dealService.create({ id: admin.id, role: 'ADMIN' }, { title: 'd2', value: 1, pipelineStageId: s2.id });
    const res = await dealService.list({ id: admin.id, role: 'ADMIN' }, { pipelineStageId: s1.id, page: 1, pageSize: 20 });
    expect(res.meta.total).toBe(1);
  });

  it('SALES_REP cannot getById another rep\'s deal', async () => {
    const repA = await makeUser({ role: 'SALES_REP' });
    const repB = await makeUser({ role: 'SALES_REP' });
    const stage = await makeStage('Lead', 0);
    const deal = await dealService.create({ id: repA.id, role: 'SALES_REP' }, { title: 'Secret', value: 1, pipelineStageId: stage.id });
    await expect(
      dealService.getById({ id: repB.id, role: 'SALES_REP' }, deal.id),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it('SALES_REP cannot list by another rep\'s ownerId', async () => {
    const repA = await makeUser({ role: 'SALES_REP' });
    const repB = await makeUser({ role: 'SALES_REP' });
    const stage = await makeStage('Lead', 0);
    await dealService.create({ id: repA.id, role: 'SALES_REP' }, { title: 'Secret', value: 1, pipelineStageId: stage.id });
    await expect(
      dealService.list({ id: repB.id, role: 'SALES_REP' }, { pipelineStageId: stage.id, ownerId: repA.id, page: 1, pageSize: 20 }),
    ).rejects.toBeInstanceOf(ApiError);
  });
});
