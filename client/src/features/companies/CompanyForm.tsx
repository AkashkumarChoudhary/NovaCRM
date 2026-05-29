import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type { CompanyInput } from './api';
import type { Company } from '@/types';

const schema = z.object({
  name: z.string().min(1, 'Required'),
  website: z.string().url().optional().or(z.literal('')),
  industry: z.string().optional(),
  size: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function CompanyForm({ initial, onSubmit, submitting }: {
  initial?: Partial<Company>; onSubmit: (d: CompanyInput) => void | Promise<void>; submitting?: boolean;
}) {
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: initial?.name ?? '', website: initial?.website ?? '', industry: initial?.industry ?? '', size: initial?.size ?? '' },
  });
  return (
    <form onSubmit={handleSubmit((d) => onSubmit({ ...d, website: d.website || undefined } as CompanyInput))} className="space-y-3">
      <Input id="name" label="Company name" {...register('name')} error={errors.name?.message} />
      <Input id="website" label="Website" {...register('website')} error={errors.website?.message} />
      <div className="grid grid-cols-2 gap-3">
        <Input id="industry" label="Industry" {...register('industry')} />
        <Input id="size" label="Size" {...register('size')} />
      </div>
      <Button type="submit" loading={submitting}>Save company</Button>
    </form>
  );
}
