import type { SalesSummary } from '../api';

export function FunnelChart({ byStage }: { byStage: SalesSummary['byStage'] }) {
  const max = Math.max(1, ...byStage.map((s) => s.count));
  return (
    <div className="space-y-2">
      {byStage.map((s) => (
        <div key={s.stageId} className="flex items-center gap-3 text-sm">
          <span className="w-28 truncate text-slate-600">{s.stageName}</span>
          <div className="flex-1">
            <div className="h-5 rounded" style={{ width: `${(s.count / max) * 100}%`, background: s.color ?? '#6366f1', minWidth: s.count ? 8 : 0 }} />
          </div>
          <span className="w-8 text-right text-slate-500">{s.count}</span>
        </div>
      ))}
    </div>
  );
}
