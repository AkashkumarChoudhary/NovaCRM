import { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'gray' | 'blue' | 'green' | 'red' | 'amber' | 'indigo';
const tones: Record<Tone, string> = {
  gray: 'bg-slate-100 text-slate-700 ring-slate-500/10',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/10',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/10',
  red: 'bg-red-50 text-red-700 ring-red-600/10',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/10',
  indigo: 'bg-brand-50 text-brand-700 ring-brand-600/10',
};
export function Badge({ tone = 'gray', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', tones[tone])}>
      {children}
    </span>
  );
}
