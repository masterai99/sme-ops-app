import { useApi } from './identity';
// 與餘額頁同一套計算（sme-ops-liff/src/lib/leaveBalanceCalc.js）：全站以小時顯示。
import { computeAllBalances, parseBenefitExtras } from './leaveBalanceCalc';
import { useAsync } from './useAsync';

export type LeaveBal = {
  label: string; total: number; used: number; extra: number;
  isHours: boolean; pending: number; notStarted?: boolean; effectiveFrom?: string | null;
};

// 請假表單頁內要即時顯示所選假別的餘額 —— 抽成 hook，和餘額頁用同一套來源，
// 不另外算一份以免兩邊兜不攏。
export function useLeaveBalances() {
  const api = useApi();
  const year = new Date().getFullYear();

  const me = useAsync(() => api.me(), []);
  const dbBalances = useAsync(() => api.leaveBalances(), []);
  const ent = useAsync(() => api.annualEntitlement(year), []);
  const comp = useAsync(() => api.compTimeBalance(), []);
  const reqs = useAsync(() => api.leaveRequests(), []);
  const policies = useAsync(() => api.benefitPolicies(), []);

  const loading = me.loading || dbBalances.loading || ent.loading || reqs.loading || policies.loading;
  const emp: any = me.data ?? {};

  const all: LeaveBal[] = loading ? [] : computeAllBalances({
    joinDate: emp.join_date,
    leaveRequests: reqs.data ?? [],
    benefitExtras: parseBenefitExtras(policies.data ?? []),
    calendarYear: year,
    isPartTime: emp.salary_type === 'hourly',
    weeklyHours: Number(emp.weekly_hours) || 0,
    dbBalances: dbBalances.data ?? [],
    annualEnt: ent.data ?? null,
    gender: emp.gender,
  });

  const compData: any = comp.data && (comp.data as any).ok !== false ? comp.data : null;

  return { loading, all, compData };
}
