import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import type { AuthResponse } from '@/types';

/** On app load, try to restore a session via the refresh cookie. */
export function useBootstrapAuth() {
  const [ready, setReady] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const clear = useAuthStore((s) => s.clear);
  // Guard against React 18 StrictMode double-invoking the effect in dev.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const res = await api.post<AuthResponse>('/auth/refresh');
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
