import { useSalesSummary, useActivityReport } from './hooks';
import { StageBarChart } from './charts/StageBarChart';
import { ActivityLineChart } from './charts/ActivityLineChart';
import { FunnelChart } from './charts/FunnelChart';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-white p-4">
      <div className="text-xs uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-slate-800">{value}</div>
    </div>
  );
}

export function DashboardPage() {
  const { data: summary, isLoading, isError } = useSalesSummary();
  const { data: activity } = useActivityReport(30);
  if (isLoading) return <Spinner />;
  if (isError) return <ErrorState />;
  if (!summary) return <Spinner />;
  const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 0 });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card label="Pipeline value" value={`$${fmt(summary.totalPipelineValue)}`} />
        <Card label="Weighted forecast" value={`$${fmt(summary.weightedForecast)}`} />
        <Card label="Deals won" value={fmt(summary.dealsWon)} />
        <Card label="Deals lost" value={fmt(summary.dealsLost)} />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border bg-white p-4">
          <h2 className="mb-3 font-semibold">Pipeline value by stage</h2>
          <StageBarChart byStage={summary.byStage} />
        </div>
        <div className="rounded-lg border bg-white p-4">
          <h2 className="mb-3 font-semibold">Conversion funnel</h2>
          <FunnelChart byStage={summary.byStage} />
        </div>
        <div className="rounded-lg border bg-white p-4 lg:col-span-2">
          <h2 className="mb-3 font-semibold">Activity (last 30 days)</h2>
          {activity ? <ActivityLineChart timeline={activity.timeline} /> : <Spinner />}
        </div>
      </div>
    </div>
  );
}
