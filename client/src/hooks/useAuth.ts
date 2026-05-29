import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

/** On app load, try to restore a session via the refresh cookie. */
export function useBootstrapAuth() {
  const [ready, setReady] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const clear = useAuthStore((s) => s.clear);
  useEffect(() => {
    (async () => {
      try {
        const res = await api.post('/auth/refresh');
        setAuth(res.data.accessToken, res.data.user);
      } catch {
        clear();
      } finally {
        setReady(true);
      }
    })();
  }, [setAuth, clear]);
  return ready;
}
