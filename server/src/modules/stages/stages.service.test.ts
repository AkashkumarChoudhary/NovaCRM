import { describe, it, expect } from 'vitest';
import { stageService } from './stages.service';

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
});
