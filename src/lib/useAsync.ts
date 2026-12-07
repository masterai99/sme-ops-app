import { useCallback, useEffect, useState } from 'react';

type State<T> = {
  data: T | undefined;
  loading: boolean;
  error: unknown;
  reload: () => void;
};

/** 極簡資料抓取 hook。不引 react-query —— 這些頁面都是「進來抓一次、
 *  可下拉重整」，一個 useEffect 就夠，不值得多養一個相依。 */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []): State<T> {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let alive = true;
    // 取資料前進 loading —— fetch-in-effect 的正常用法，非 cascading render
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);
    fn()
      .then((r) => {
        if (alive) setData(r);
      })
      .catch((e) => {
        if (alive) setError(e);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return { data, loading, error, reload };
}
