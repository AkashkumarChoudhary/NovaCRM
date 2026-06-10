import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Plus, CheckSquare, List, Calendar } from 'lucide-react';
import { useTasks, useCreateTask, useUpdateTask } from './hooks';
import { useOpenFromQuery } from '@/hooks/useOpenFromQuery';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Drawer } from '@/components/ui/Drawer';
import { Select } from '@/components/ui/Select';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { TaskForm } from './TaskForm';
import { TaskCalendar } from './TaskCalendar';
import { useToastStore } from '@/store/toastStore';
import { cn } from '@/lib/cn';
import type { TaskPriority, TaskStatus } from '@/types';

const priorityTone: Record<TaskPriority, 'gray' | 'amber' | 'red'> = { LOW: 'gray', MEDIUM: 'amber', HIGH: 'red' };
const STATUSES: TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

export function TaskList() {
  const [mine, setMine] = useState(true);
  const [status, setStatus] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const push = useToastStore((s) => s.push);
  useOpenFromQuery('new', () => setDrawer(true));
  const { data, isLoading, isError, refetch } = useTasks({ mine, status: status || undefined, page: 1, pageSize: 50 });
  const create = useCreateTask();
  const update = useUpdateTask();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tasks"
        description="Follow-ups and to-dos across your pipeline."
        actions={<Button icon={<Plus />} onClick={() => setDrawer(true)}>New task</Button>}
      />

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 shadow-sm">
          <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600" />
          My tasks
        </label>
        <div className="w-44">
          <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
        <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shadow-sm">
          {(['list', 'calendar'] as const).map((v) => (
            <button key={v} onClick={() => setView(v)}
              className={cn('inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors',
                view === v ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:text-slate-700')}>
              {v === 'list' ? <List className="h-4 w-4" /> : <Calendar className="h-4 w-4" />}
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === 'calendar' ? <TaskCalendar /> : isLoading ? <TableSkeleton /> : isError ? <ErrorState onRetry={() => refetch()} /> : (
        <Table>
          <THead><TR><TH>Title</TH><TH>Priority</TH><TH>Due</TH><TH>Assignee</TH><TH>Status</TH></TR></THead>
          <tbody>
            {data?.data.map((t) => (
              <TR key={t.id}>
                <TD><span className="font-medium text-slate-900">{t.title}</span></TD>
                <TD><Badge tone={priorityTone[t.priority]}>{t.priority}</Badge></TD>
                <TD>{t.dueDate ? formatDistanceToNow(new Date(t.dueDate), { addSuffix: true }) : '—'}</TD>
                <TD>{t.assignedTo?.fullName ?? '—'}</TD>
                <TD>
                  <div className="w-40">
                    <Select aria-label={`Status for ${t.title}`} value={t.status} className="h-8 text-xs"
                      onChange={(e) => update.mutate({ id: t.id, input: { status: e.target.value } })}>
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </Select>
                  </div>
                </TD>
              </TR>
            ))}
            {data?.data.length === 0 && (
              <tr>
                <TD colSpan={5}>
                  <EmptyState icon={CheckSquare} title="No tasks"
                    description={status || !mine ? 'No tasks match these filters.' : 'Stay on top of follow-ups by creating your first task.'}
                    action={<Button icon={<Plus />} onClick={() => setDrawer(true)}>New task</Button>} />
                </TD>
              </tr>
            )}
          </tbody>
        </Table>
      )}

      <Drawer open={drawer} onClose={() => setDrawer(false)} title="New task" width="max-w-md">
        <TaskForm submitting={create.isPending} onSubmit={async (input) => {
          await create.mutateAsync(input); push('Task created', 'success'); setDrawer(false);
        }} />
      </Drawer>
    </div>
  );
}
