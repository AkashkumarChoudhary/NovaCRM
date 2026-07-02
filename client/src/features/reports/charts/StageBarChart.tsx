import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { SalesSummary } from '../api';

export function StageBarChart({ byStage }: { byStage: SalesSummary['byStage'] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={byStage}>
        <XAxis dataKey="stageName" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip formatter={(v: number) => v.toLocaleString()} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
          {byStage.map((s) => <Cell key={s.stageId} fill={s.color ?? '#6366f1'} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
