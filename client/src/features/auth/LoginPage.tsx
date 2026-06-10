import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useLogin } from './hooks';
import { AuthBackground } from './AuthBackground';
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
    <div className="relative flex min-h-screen items-center justify-center p-4">
      <AuthBackground />
      <form onSubmit={onSubmit} className="relative w-full max-w-sm space-y-5 rounded-2xl border border-slate-200/60 bg-white/90 p-8 shadow-pop backdrop-blur">
        <div className="flex flex-col items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-bold text-white">N</span>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sign in to NovaCRM</h1>
          <p className="text-sm text-slate-500">Your pipeline is waiting.</p>
        </div>
        <Input id="email" label="Email" type="email" {...register('email')} error={errors.email?.message} />
        <Input id="password" label="Password" type="password" {...register('password')} error={errors.password?.message} />
        {login.isError && <p className="text-sm text-red-600">Invalid email or password.</p>}
        <Button type="submit" className="w-full" loading={login.isPending}>Sign in</Button>
      </form>
    </div>
  );
}
