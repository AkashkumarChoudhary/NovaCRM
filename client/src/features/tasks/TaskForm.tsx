import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/authStore';
import type { TaskInput } from './api';

const schema = z.object({
  title: z.string().min(1, 'Required'),
  description: z.string().optional(),
  dueDate: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  assignedToId: z.string().uuid(),
});
type FormData = z.infer<typeof schema>;

export function TaskForm({ onSubmit, submitting, relatedDealId, relatedContactId }: {
  onSubmit: (d: TaskInput) => void | Promise<void>; submitting?: boolean;
  relatedDealId?: string; relatedContactId?: string;
}) {
  const user = useAuthStore((s) => s.user);
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'MEDIUM', assignedToId: user?.id },
  });
  return (
    <form onSubmit={handleSubmit((d) => onSubmit({ ...d, relatedDealId, relatedContactId } as TaskInput))} className="space-y-3">
      <Input id="title" label="Title" {...register('title')} error={errors.title?.message} />
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Description</label>
        <textarea className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-slate-400 focus:border-brand-500" rows={2} {...register('description')} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input id="dueDate" label="Due date" type="date" {...register('dueDate')} />
        <Select id="priority" label="Priority" {...register('priority')}>
          {['LOW', 'MEDIUM', 'HIGH'].map((p) => <option key={p} value={p}>{p}</option>)}
        </Select>
      </div>
      <Button type="submit" loading={submitting}>Save task</Button>
    </form>
  );
}
