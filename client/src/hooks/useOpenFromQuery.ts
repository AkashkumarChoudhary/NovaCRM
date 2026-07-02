import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useOpenFromQuery(param: string, open: () => void) {
  const [params, setParams] = useSearchParams();
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    if (params.get(param) === '1') {
      openRef.current();
      const next = new URLSearchParams(params);
      next.delete(param);
      setParams(next, { replace: true });
    }
  }, [param, params, setParams]);
}
