import { useCallback, useEffect, useState } from 'react';

type Result<T> = { url: string; version: number; data?: T; error?: number };

/** Never display a previous query's result under new filters. */
export function useResource<T>(url: string | null, delay = 0) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Result<T>>();
  const retry = useCallback(() => setVersion(v => v + 1), []);
  useEffect(() => {
    if (!url) {
      setResult(undefined);
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(url, { signal, cache: 'no-store' });
        if (!response.ok) throw response.status;
        const data = await response.json();
        if (!signal.aborted) setResult({ url, version, data });
      } catch (error) {
        if (!signal.aborted) setResult({ url, version, error: typeof error === 'number' ? error : 500 });
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, version, delay]);

  const current = result?.url === url && result.version === version ? result : undefined;
  return { data: current?.data, error: current?.error, loading: !!url && !current, retry };
}

export interface LabConfig {
  dokters: string[];
  petugas: string[];
  logo_url: string;
  doctor_signature: string;
  tech_signature: string;
  print_template: string;
}
