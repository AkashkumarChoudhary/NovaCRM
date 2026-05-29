import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRegister } from './hooks';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToastStore } from '@/store/toastStore';

const schema = z.object({
  fullName: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['ADMIN', 'MANAGER', 'SALES_REP']),
});
type FormData = z.infer<typeof schema>;

export function RegisterPage() {
  const register = useRegister();
  const push = useToastStore((s) => s.push);
  const form = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { role: 'SALES_REP' } });

  const onSubmit = form.handleSubmit(async (data) => {
    await register.mutateAsync(data);
    push('User created', 'success');
    form.reset();
  });

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-4">
      <h2 className="text-xl font-semibold">Create a user</h2>
      <Input id="fullName" label="Full name" {...form.register('fullName')} error={form.formState.errors.fullName?.message} />
      <Input id="email" label="Email" type="email" {...form.register('email')} error={form.formState.errors.email?.message} />
      <Input id="password" label="Temp password" type="password" {...form.register('password')} error={form.formState.errors.password?.message} />
      <div className="flex flex-col gap-1">
        <label htmlFor="role" className="text-sm font-medium text-slate-700">Role</label>
        <select id="role" className="rounded-md border border-slate-300 px-3 py-2 text-sm" {...form.register('role')}>
          <option value="SALES_REP">Sales Rep</option>
          <option value="MANAGER">Manager</option>
          <option value="ADMIN">Admin</option>
        </select>
      </div>
      <Button type="submit" loading={register.isPending}>Create user</Button>
    </form>
  );
}
