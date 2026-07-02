import { prisma } from '../../config/prisma';
import { ApiError } from '../../lib/ApiError';
import type { CreateStageInput } from './stages.schemas';

export const stageService = {
  list() { return prisma.pipelineStage.findMany({ orderBy: { orderIndex: 'asc' } }); },
  create(input: CreateStageInput) { return prisma.pipelineStage.create({ data: input }); },
  async reorder(order: { id: string; orderIndex: number }[]) {
    await prisma.$transaction(order.map((o) => prisma.pipelineStage.update({ where: { id: o.id }, data: { orderIndex: o.orderIndex } })));
    return this.list();
  },
  async remove(id: string) {
    const stage = await prisma.pipelineStage.findUnique({ where: { id } });
    if (!stage) throw ApiError.notFound('Stage not found');
    const deals = await prisma.deal.count({ where: { pipelineStageId: id, deletedAt: null } });
    if (deals > 0) throw ApiError.conflict('Cannot delete a stage that still has deals');
    await prisma.pipelineStage.delete({ where: { id } });
  },
};
