import { format } from 'date-fns';
import { useActivity } from '@/features/activity/hooks';
import { Spinner } from '@/components/ui/Spinner';

const labels: Record<string, string> = {
  created: 'created this', updated: 'updated fields', deleted: 'deleted this',
  stage_changed: 'moved stage', assigned: 'reassigned',
};

export function ActivityFeed({ entityType, entityId }: { entityType: string; entityId: string }) {
  const { data, isLoading } = useActivity(entityType, entityId);
  if (isLoading) return <Spinner />;
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Activity</h3>
      <ol className="space-y-2 border-l border-slate-200 pl-4">
        {data?.map((a) => (
          <li key={a.id} className="relative text-sm">
            <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brand-400" />
            <span className="font-medium text-slate-700">{a.user?.fullName ?? 'Someone'}</span>{' '}
            {labels[a.action] ?? a.action}
            <span className="ml-2 text-xs text-slate-400">{format(new Date(a.createdAt), 'MMM d, HH:mm')}</span>
          </li>
        ))}
        {data?.length === 0 && <li className="text-sm text-slate-400">No activity yet.</li>}
      </ol>
    </div>
  );
}
