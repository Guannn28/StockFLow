import { useState, useEffect } from 'react';
import { api, pages } from './api';
export function useQuery<T>(path: string, all = false) {
  const [result, set] = useState<{ key: string; value?: T; error?: string }>({ key: '' });
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!path) return;
    let valid = true;
    const timer = setTimeout(() => {
      const promise = all ? (pages(path, () => valid) as Promise<T>) : api<T>(path);
      promise
        .then((value) => {
          if (valid) set({ key: path, value });
        })
        .catch((e) => {
          if (valid) set({ key: path, error: e.message });
        });
    }, 150);
    return () => {
      clearTimeout(timer);
      valid = false;
    };
  }, [path, attempt, all]);
  return {
    ...(result.key === path ? result : {}),
    retry: () => {
      set({ key: '' });
      retry(attempt + 1);
    },
  };
}
