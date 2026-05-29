import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useStages } from '@/features/stages/hooks';
import type { DealInput } from './api';

const schema = z.object({
  title: z.string().min(1, 'Required'),
  value: z.coerce.number().min(0),
  currency: z.string().length(3),
  pipelineStageId: z.string().uuid(),
  probability: z.coerce.number().int().min(0).max(100),
  expectedCloseDate: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function DealForm({ defaultStageId, onSubmit, submitting }: {
  defaultStageId?: string; onSubmit: (d: DealInput) => void | Promise<void>; submitting?: boolean;
}) {
  const { data: stages } = useStages();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { currency: 'USD', value: 0, probability: 0, pipelineStageId: defaultStageId },
  });
  return (
    <form onSubmit={handleSubmit((d) => onSubmit(d as DealInput))} className="space-y-3">
      <Input id="title" label="Title" {...register('title')} error={errors.title?.message} />
      <div className="grid grid-cols-2 gap-3">
        <Input id="value" label="Value" type="number" step="0.01" {...register('value')} error={errors.value?.message} />
        <Input id="currency" label="Currency" {...register('currency')} error={errors.currency?.message} />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Stage</label>
        <select className="rounded-md border border-slate-300 px-3 py-2 text-sm" {...register('pipelineStageId')}>
          {stages?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input id="probability" label="Probability %" type="number" {...register('probability')} error={errors.probability?.message} />
        <Input id="expectedCloseDate" label="Expected close" type="date" {...register('expectedCloseDate')} />
      </div>
      <Button type="submit" loading={submitting}>Save deal</Button>
    </form>
  );
}
