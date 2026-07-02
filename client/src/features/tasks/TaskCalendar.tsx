import { useMemo, useState } from 'react';
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, format, isSameMonth, isSameDay, addMonths } from 'date-fns';
import { useTasks } from './hooks';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import type { TaskPriority } from '@/types';

const priorityColor: Record<TaskPriority, string> = { LOW: 'bg-slate-300', MEDIUM: 'bg-amber-400', HIGH: 'bg-red-500' };

export function TaskCalendar() {
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));
  const { data, isLoading } = useTasks({ mine: true, page: 1, pageSize: 200 });

  const days = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(cursor));
    const gridEnd = endOfWeek(endOfMonth(cursor));
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [cursor]);

  const tasksFor = (day: Date) => data?.data.filter((t) => t.dueDate && isSameDay(new Date(t.dueDate), day)) ?? [];

  if (isLoading) return <Spinner />;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">{format(cursor, 'MMMM yyyy')}</h2>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => setCursor((c) => addMonths(c, -1))}>‹</Button>
          <Button size="sm" variant="secondary" onClick={() => setCursor(startOfMonth(new Date()))}>Today</Button>
          <Button size="sm" variant="secondary" onClick={() => setCursor((c) => addMonths(c, 1))}>›</Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 text-sm shadow-card">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="bg-slate-50 px-2 py-1 text-xs font-medium text-slate-500">{d}</div>
        ))}
        {days.map((day) => (
          <div key={day.toISOString()} className={`min-h-[88px] bg-white p-1 ${isSameMonth(day, cursor) ? '' : 'bg-slate-50 text-slate-400'}`}>
            <div className="text-xs">{format(day, 'd')}</div>
            <div className="mt-1 space-y-1">
              {tasksFor(day).map((t) => (
                <div key={t.id} className="flex items-center gap-1 truncate text-xs">
                  <span className={`h-2 w-2 rounded-full ${priorityColor[t.priority]}`} />
                  <span className="truncate">{t.title}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
