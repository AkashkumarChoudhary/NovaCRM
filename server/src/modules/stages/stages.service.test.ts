import { describe, it, expect } from 'vitest';
import { stageService } from './stages.service';
import { dealService } from '../deals/deals.service';
import { makeUser } from '../../test/factories';
import { ApiError } from '../../lib/ApiError';

describe('stageService', () => {
  it('lists stages ordered by orderIndex', async () => {
    await stageService.create({ name: 'B', orderIndex: 1 });
    await stageService.create({ name: 'A', orderIndex: 0 });
    const stages = await stageService.list();
    expect(stages.map((s) => s.name)).toEqual(['A', 'B']);
  });
  it('reorders stages', async () => {
    const a = await stageService.create({ name: 'A', orderIndex: 0 });
    const b = await stageService.create({ name: 'B', orderIndex: 1 });
    await stageService.reorder([{ id: b.id, orderIndex: 0 }, { id: a.id, orderIndex: 1 }]);
    const stages = await stageService.list();
    expect(stages.map((s) => s.name)).toEqual(['B', 'A']);
  });

  it('cannot delete a stage that still has a non-deleted deal', async () => {
    const admin = await makeUser({ role: 'ADMIN' });
    const stage = await stageService.create({ name: 'Has Deals', orderIndex: 0 });
    await dealService.create({ id: admin.id, role: 'ADMIN' }, { title: 'Open', value: 1, pipelineStageId: stage.id });
    await expect(stageService.remove(stage.id)).rejects.toBeInstanceOf(ApiError);
  });
});
