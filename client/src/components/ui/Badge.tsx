import { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'gray' | 'blue' | 'green' | 'red' | 'amber' | 'indigo';
const tones: Record<Tone, string> = {
  gray: 'bg-slate-100 text-slate-700', blue: 'bg-blue-100 text-blue-700',
  green: 'bg-green-100 text-green-700', red: 'bg-red-100 text-red-700',
  amber: 'bg-amber-100 text-amber-700', indigo: 'bg-brand-100 text-brand-700',
};
export function Badge({ tone = 'gray', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>;
}
