import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, Scale, Trophy, XCircle, Plus, BarChart3 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import gsap from 'gsap';
import { useSalesSummary, useActivityReport } from './hooks';
import { StageBarChart } from './charts/StageBarChart';
import { ActivityLineChart } from './charts/ActivityLineChart';
import { FunnelChart } from './charts/FunnelChart';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';

function KpiCard({ icon: Icon, label, value, prefix = '' }: { icon: LucideIcon; label: string; value: number; prefix?: string }) {
  return (
    <div data-animate="card" className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</span>
      </div>
      <div className="mt-3 text-2xl font-semibold tabular-nums text-slate-900" data-countup={value} data-prefix={prefix}>
        {prefix}{value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { data: summary, isLoading, isError, refetch } = useSalesSummary();
  const { data: activity } = useActivityReport(30);
  const rootRef = useRef<HTMLDivElement>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!summary) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      if (!hasAnimated.current) {
        gsap.from('[data-animate="card"]', { y: 16, opacity: 0, duration: 0.45, stagger: 0.06, ease: 'power2.out', clearProps: 'all' });
        hasAnimated.current = true;
      }
      gsap.utils.toArray<HTMLElement>('[data-countup]').forEach((el) => {
        const target = Number(el.dataset.countup ?? '0');
        const prefix = el.dataset.prefix ?? '';
        const obj = { v: 0 };
        gsap.to(obj, {
          v: target, duration: 0.8, ease: 'power2.out',
          onUpdate: () => { el.textContent = prefix + Math.round(obj.v).toLocaleString(); },
        });
      });
    }, rootRef);
    return () => ctx.revert();
  }, [summary]);

  if (isLoading || !summary) {
    if (isError) return <ErrorState onRetry={() => refetch()} />;
    return (
      <div className="space-y-6">
        <PageHeader title="Dashboard" description="Overview of your pipeline and team activity." />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  const hasDeals = summary.byStage.some((s) => s.count > 0) || summary.dealsWon > 0 || summary.dealsLost > 0;

  return (
    <div ref={rootRef} className="space-y-6">
      <PageHeader title="Dashboard" description="Overview of your pipeline and team activity." />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard icon={TrendingUp} label="Pipeline value" value={summary.totalPipelineValue} prefix="$" />
        <KpiCard icon={Scale} label="Weighted forecast" value={summary.weightedForecast} prefix="$" />
        <KpiCard icon={Trophy} label="Deals won" value={summary.dealsWon} />
        <KpiCard icon={XCircle} label="Deals lost" value={summary.dealsLost} />
      </div>

      {!hasDeals ? (
        <div data-animate="card" className="rounded-xl border border-slate-200 bg-white shadow-card">
          <EmptyState icon={BarChart3} title="No pipeline data yet"
            description="Once you create deals, pipeline value, conversion and activity charts will appear here."
            action={<Link to="/deals?new=1"><Button icon={<Plus />}>Create your first deal</Button></Link>} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div data-animate="card" className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <h2 className="mb-3 font-semibold text-slate-900">Pipeline value by stage</h2>
            <StageBarChart byStage={summary.byStage} />
          </div>
          <div data-animate="card" className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <h2 className="mb-3 font-semibold text-slate-900">Conversion funnel</h2>
            <FunnelChart byStage={summary.byStage} />
          </div>
          <div data-animate="card" className="rounded-xl border border-slate-200 bg-white p-5 shadow-card lg:col-span-2">
            <h2 className="mb-3 font-semibold text-slate-900">Activity (last 30 days)</h2>
            {activity ? <ActivityLineChart timeline={activity.timeline} /> : <Spinner />}
          </div>
        </div>
      )}
    </div>
  );
}
