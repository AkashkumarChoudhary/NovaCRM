import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useLogin } from './hooks';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });
type FormData = z.infer<typeof schema>;

export function LoginPage() {
  const navigate = useNavigate();
  const login = useLogin();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (data) => {
    await login.mutateAsync(data);
    navigate('/');
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-slate-100">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-xl bg-white p-8 shadow-lg">
        <h1 className="text-center text-2xl font-bold text-brand-700">NovaCRM</h1>
        <Input id="email" label="Email" type="email" {...register('email')} error={errors.email?.message} />
        <Input id="password" label="Password" type="password" {...register('password')} error={errors.password?.message} />
        {login.isError && <p className="text-sm text-red-600">Invalid email or password.</p>}
        <Button type="submit" className="w-full" loading={login.isPending}>Sign in</Button>
      </form>
    </div>
  );
}
