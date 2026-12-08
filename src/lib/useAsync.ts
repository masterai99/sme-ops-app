import { useCallback, useEffect, useState } from 'react';

type State<T> = {
  data: T | undefined;
  loading: boolean;
  error: unknown;
  reload: () => void;
};

/** 某次抓取的結果，記著是用哪組 deps / 第幾次 reload 抓的。 */
type Result<T> = { deps: unknown[]; tick: number; data: T | undefined; error: unknown };

const sameDeps = (a: unknown[] | undefined, b: unknown[]) =>
  !!a && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));

/** 極簡資料抓取 hook。不引 react-query —— 這些頁面都是「進來抓一次、
 *  可下拉重整」，一個 useEffect 就夠，不值得多養一個相依。
 *
 *  loading / data 從「最後一次結果是哪組 deps 抓的」推出來，不在 effect 裡
 *  同步 setState：
 *  - deps 變了（換月份、換一筆）→ 舊資料立刻不給，不會先閃上一筆的內容
 *  - reload（同一組 deps）→ 抓新的期間保留舊資料；重抓失敗也保留 */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []): State<T> {
  const [result, setResult] = useState<Result<T> | null>(null);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let alive = true;
    const forDeps = deps;
    const forTick = tick;
    fn().then(
      (data) => {
        if (alive) setResult({ deps: forDeps, tick: forTick, data, error: null });
      },
      (error) => {
        if (!alive) return;
        setResult((prev) => ({
          deps: forDeps,
          tick: forTick,
          data: sameDeps(prev?.deps, forDeps) ? prev?.data : undefined,
          error,
        }));
      }
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const same = sameDeps(result?.deps, deps);
  const fresh = same && result?.tick === tick;
  return {
    data: same ? result?.data : undefined,
    loading: !fresh,
    error: fresh ? result?.error : null,
    reload,
  };
}
