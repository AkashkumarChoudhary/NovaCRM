import { useMutation } from '@tanstack/react-query';
import { authApi } from './api';
import { useAuthStore } from '@/store/authStore';
import { queryClient } from '@/lib/queryClient';
import { disconnectSocket } from '@/lib/socket';

export function useLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  return useMutation({
    mutationFn: (vars: { email: string; password: string }) => authApi.login(vars.email, vars.password),
    onSuccess: (data) => setAuth(data.accessToken, data.user),
  });
}

export function useLogout() {
  const clear = useAuthStore((s) => s.clear);
  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => { clear(); queryClient.clear(); disconnectSocket(); },
  });
}

export function useRegister() {
  return useMutation({ mutationFn: authApi.register });
}
