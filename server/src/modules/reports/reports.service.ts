import { prisma } from '../../config/prisma';
import { ownerScopeWhere, AuthUser } from '../../lib/scope';

export const reportService = {
  async salesSummary(user: AuthUser) {
    const scope = await ownerScopeWhere(user);
    const where = { deletedAt: null, ...scope };

    const stages = await prisma.pipelineStage.findMany({ orderBy: { orderIndex: 'asc' } });
    const grouped = await prisma.deal.groupBy({
      by: ['pipelineStageId'],
      where,
      _sum: { value: true },
      _count: { _all: true },
    });
    const byStage = stages.map((s) => {
      const g = grouped.find((x) => x.pipelineStageId === s.id);
      return { stageId: s.id, stageName: s.name, color: s.color, count: g?._count._all ?? 0, value: Number(g?._sum.value ?? 0) };
    });

    const agg = await prisma.deal.aggregate({ where, _sum: { value: true }, _avg: { value: true }, _count: { _all: true } });
    const totalPipelineValue = Number(agg._sum.value ?? 0);
    const avgDealSize = agg._count._all ? Number(agg._avg.value ?? 0) : 0;

    // weighted forecast = sum(value * probability/100)
    const deals = await prisma.deal.findMany({ where, select: { value: true, probability: true } });
    const weightedForecast = deals.reduce((acc, d) => acc + Number(d.value) * (d.probability / 100), 0);

    const wonStage = stages.find((s) => /won/i.test(s.name));
    const lostStage = stages.find((s) => /lost/i.test(s.name));
    const dealsWon = wonStage ? byStage.find((b) => b.stageId === wonStage.id)?.count ?? 0 : 0;
    const dealsLost = lostStage ? byStage.find((b) => b.stageId === lostStage.id)?.count ?? 0 : 0;

    return { totalPipelineValue, weightedForecast, avgDealSize, dealsWon, dealsLost, byStage };
  },

  async activity(user: AuthUser, days = 30) {
    const scope = await ownerScopeWhere(user);
    const ownerIds = scope.ownerId?.in;

    const tasksCompleted = await prisma.task.count({
      where: { status: 'COMPLETED', deletedAt: null, ...(ownerIds ? { assignedToId: { in: ownerIds } } : {}) },
    });
    const newLeads = await prisma.contact.count({
      where: { status: 'LEAD', deletedAt: null, ...(ownerIds ? { ownerId: { in: ownerIds } } : {}) },
    });

    // activities per day for the last `days` days (deterministic, raw SQL)
    const rows = await prisma.$queryRawUnsafe<{ day: string; count: bigint }[]>(
      `SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS day, count(*)::bigint AS count
       FROM "ActivityLog"
       WHERE "createdAt" >= now() - ($1 || ' days')::interval
       GROUP BY 1 ORDER BY 1`,
      String(days),
    );
    const timeline = rows.map((r) => ({ day: r.day, count: Number(r.count) }));
    return { tasksCompleted, newLeads, timeline };
  },
};
