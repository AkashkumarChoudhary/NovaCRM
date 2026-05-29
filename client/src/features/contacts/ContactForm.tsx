import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { CustomFieldsInputs } from '@/components/CustomFieldsInputs';
import type { ContactInput } from './api';
import type { Contact } from '@/types';

const schema = z.object({
  firstName: z.string().min(1, 'Required'),
  lastName: z.string().min(1, 'Required'),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  jobTitle: z.string().optional(),
  status: z.enum(['LEAD', 'ACTIVE', 'INACTIVE', 'CUSTOMER']),
  leadSource: z.string().optional(),
  notes: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function ContactForm({ initial, onSubmit, submitting }: {
  initial?: Partial<Contact>;
  onSubmit: (data: ContactInput) => void | Promise<void>;
  submitting?: boolean;
}) {
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: initial?.firstName ?? '', lastName: initial?.lastName ?? '',
      email: initial?.email ?? '', phone: initial?.phone ?? '', jobTitle: initial?.jobTitle ?? '',
      status: (initial?.status as FormData['status']) ?? 'LEAD',
      leadSource: initial?.leadSource ?? '', notes: initial?.notes ?? '',
    },
  });

  const [custom, setCustom] = useState<Record<string, unknown>>((initial?.customFields as Record<string, unknown>) ?? {});

  const submit = handleSubmit((data) =>
    onSubmit({ ...data, email: data.email || undefined, customFields: custom } as ContactInput),
  );

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Input id="firstName" label="First name" {...register('firstName')} error={errors.firstName?.message} />
        <Input id="lastName" label="Last name" {...register('lastName')} error={errors.lastName?.message} />
      </div>
      <Input id="email" label="Email" {...register('email')} error={errors.email?.message} />
      <div className="grid grid-cols-2 gap-3">
        <Input id="phone" label="Phone" {...register('phone')} />
        <Input id="jobTitle" label="Job title" {...register('jobTitle')} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-700">Status</label>
          <select className="rounded-md border border-slate-300 px-3 py-2 text-sm" {...register('status')}>
            {['LEAD', 'ACTIVE', 'INACTIVE', 'CUSTOMER'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <Input id="leadSource" label="Lead source" {...register('leadSource')} />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">Notes</label>
        <textarea className="rounded-md border border-slate-300 px-3 py-2 text-sm" rows={3} {...register('notes')} />
      </div>
      <CustomFieldsInputs entity="contact" values={custom} onChange={setCustom} />
      <Button type="submit" loading={submitting}>Save contact</Button>
    </form>
  );
}
