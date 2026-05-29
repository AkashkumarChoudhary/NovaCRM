import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { useTasks, useCreateTask, useUpdateTask } from './hooks';
import { Table, THead, TR, TH, TD } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Drawer } from '@/components/ui/Drawer';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';
import { TaskForm } from './TaskForm';
import { TaskCalendar } from './TaskCalendar';
import { useToastStore } from '@/store/toastStore';
import type { TaskPriority, TaskStatus } from '@/types';

const priorityTone: Record<TaskPriority, 'gray' | 'amber' | 'red'> = { LOW: 'gray', MEDIUM: 'amber', HIGH: 'red' };
const STATUSES: TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

export function TaskList() {
  const [mine, setMine] = useState(true);
  const [status, setStatus] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const push = useToastStore((s) => s.push);
  const { data, isLoading, isError } = useTasks({ mine, status: status || undefined, page: 1, pageSize: 50 });
  const create = useCreateTask();
  const update = useUpdateTask();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Tasks</h1>
        <Button onClick={() => setDrawer(true)}>+ New task</Button>
      </div>
      <div className="flex gap-3 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> My tasks</label>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" className="rounded-md border border-slate-300 px-3 py-1.5">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <Button size="sm" variant={view === 'list' ? 'primary' : 'secondary'} onClick={() => setView('list')}>List</Button>
        <Button size="sm" variant={view === 'calendar' ? 'primary' : 'secondary'} onClick={() => setView('calendar')}>Calendar</Button>
      </div>
      {view === 'calendar' ? <TaskCalendar /> : isLoading ? <Spinner /> : isError ? <ErrorState /> : (
        <Table>
          <THead><TR><TH>Title</TH><TH>Priority</TH><TH>Due</TH><TH>Assignee</TH><TH>Status</TH></TR></THead>
          <tbody>
            {data?.data.map((t) => (
              <TR key={t.id}>
                <TD>{t.title}</TD>
                <TD><Badge tone={priorityTone[t.priority]}>{t.priority}</Badge></TD>
                <TD>{t.dueDate ? formatDistanceToNow(new Date(t.dueDate), { addSuffix: true }) : '—'}</TD>
                <TD>{t.assignedTo?.fullName ?? '—'}</TD>
                <TD>
                  <select value={t.status} onChange={(e) => update.mutate({ id: t.id, input: { status: e.target.value } })}
                    className="rounded border border-slate-300 px-2 py-1 text-xs">
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </TD>
              </TR>
            ))}
            {data?.data.length === 0 && <TR><TD>No tasks.</TD></TR>}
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
