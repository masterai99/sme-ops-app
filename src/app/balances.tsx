import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, Eyebrow, InfoRow, Loading, SectionLabel, SoftCard } from '@/components/kit';
import { useT } from '@/i18n';
import { useApi } from '@/lib/identity';
// LIFF 端的餘額計算,原封搬過來(sme-ops-liff/src/lib/leaveBalanceCalc.js):
// 全站以「小時」顯示(天數 ×8),特休正職也一律小時 —— 對齊 LIFF / web。
import { computeAllBalances, parseBenefitExtras } from '@/lib/leaveBalanceCalc';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

type Bal = {
  label: string; total: number; used: number; extra: number;
  isHours: boolean; pending: number; notStarted?: boolean; effectiveFrom?: string | null;
};

export default function BalancesScreen() {
  const t = useT();
  const api = useApi();
  const year = new Date().getFullYear();

  const me = useAsync(() => api.me(), []);
  const dbBalances = useAsync(() => api.leaveBalances(), []);
  const ent = useAsync(() => api.annualEntitlement(year), []);
  const comp = useAsync(() => api.compTimeBalance(), []);
  const reqs = useAsync(() => api.leaveRequests(), []);
  const policies = useAsync(() => api.benefitPolicies(), []);

  const loading = me.loading || dbBalances.loading || ent.loading || reqs.loading || policies.loading;

  const emp = me.data ?? {};
  const all: Bal[] = loading ? [] : computeAllBalances({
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

  const total = all.reduce((s, b) => s + (b.total || 0), 0);
  const used = all.reduce((s, b) => s + (b.used || 0), 0);
  const remaining = total - used;

  const compData = comp.data && comp.data.ok !== false ? comp.data : null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title={t('假期與額度')} />
      <View style={{ paddingHorizontal: 18 }}>
        <Text style={styles.sub}>{t('特休依到職週年期、其餘依曆年計算 · 單位：小時')}</Text>
        {loading ? <Loading /> : (
          <>
            {/* 總計 —— 一律小時 */}
            <SoftCard colors={C.greenCard}>
              <Eyebrow color={C.accent}>{t('假期總覽')}</Eyebrow>
              <View style={styles.totalsRow}>
                <Totals label={t('總額度')} value={total} color={C.text} />
                <Totals label={t('已用')} value={used} color={C.orange} />
                <Totals label={t('剩餘')} value={remaining} color={C.green} />
              </View>
            </SoftCard>

            {/* 補休餘額 */}
            {compData && num(compData.total_remaining) > 0 ? <CompCard comp={compData} /> : null}

            {/* 各假別 */}
            <SectionLabel>{t('各假別')}</SectionLabel>
            {all.filter((b) => b.total > 0 || b.used > 0).length === 0 ? (
              <EmptyState title={t('還沒有額度資料')} hint={t('到職滿半年後才會有特休')} />
            ) : (
              all
                .filter((b) => b.total > 0 || b.used > 0)
                .map((b, i) => <BalanceRow key={b.label + i} b={b} />)
            )}

            <Text style={styles.foot}>{t('可休時數 = 總額度 − 已用 − 簽核中;實際以人資核定為準。')}</Text>
          </>
        )}
      </View>
    </ScrollView>
  );
}

function Totals({ label, value, color }: { label: string; value: number; color: string }) {
  const t = useT();
  return (
    <View style={styles.totalBox}>
      <Text style={styles.totalLabel}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <Text style={[styles.totalValue, { color }]}>{round1(value)}</Text>
        <Text style={styles.totalUnit}>{t('小時')}</Text>
      </View>
    </View>
  );
}

function BalanceRow({ b }: { b: Bal }) {
  const t = useT();
  const remain = (b.total || 0) - (b.used || 0);
  const unit = b.isHours ? t('小時') : t('天');
  const canApply = b.notStarted ? 0 : Math.max(0, round1(remain - (b.pending || 0)));
  const accent = b.notStarted ? C.orange : remain <= 0 ? C.danger : b.label === '特休' ? C.accent : C.green; // i18n-ok：比對 leaveBalanceCalc 給的原文 label
  return (
    <SoftCard colors={C.plainCard} style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={[styles.dot, { backgroundColor: accent }]} />
        <Text style={styles.rowLabel}>{t(b.label)}</Text>
        <View style={{ flex: 1 }} />
        <Text style={[styles.rowRemain, { color: accent }]}>{t('剩 {n}', { n: round1(remain) })}</Text>
        <Text style={styles.rowTotal}> / {round1(b.total)} {unit}</Text>
      </View>
      {b.notStarted ? (
        <Text style={styles.rowNote}>
          {b.effectiveFrom
            ? t('期間尚未生效（{date} 起）', { date: String(b.effectiveFrom).slice(0, 10) })
            : t('期間尚未生效')}
        </Text>
      ) : (
        <Text style={styles.rowNote}>
          {t('簽核中 {pending} {unit} · 可申請 {canApply} {unit}', { pending: round1(b.pending || 0), unit, canApply })}
        </Text>
      )}
    </SoftCard>
  );
}

function CompCard({ comp }: { comp: Record<string, any> }) {
  const t = useT();
  const remain = num(comp.total_remaining);
  const reserved = num(comp.total_reserved);
  const ledgers: any[] = Array.isArray(comp.ledgers) ? comp.ledgers : [];
  const soon = ledgers.filter((l) => num(l.days_to_expire) <= 30);
  return (
    <SoftCard>
      <Eyebrow>{t('補休餘額')}</Eyebrow>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 10 }}>
        <Text style={styles.compValue}>{round1(remain)}</Text>
        <Text style={styles.totalUnit}>{t('小時')}</Text>
        {reserved > 0 ? <Text style={styles.reserved}>{t('簽核中 {n} 小時', { n: round1(reserved) })}</Text> : null}
      </View>
      {soon.length ? (
        <View style={styles.soonBox}>
          <Text style={styles.soonText}>
            {t('有 {count} 筆 30 天內到期，共 {hours} 小時', {
              count: soon.length,
              hours: round1(soon.reduce((a, l) => a + num(l.hours_remaining), 0)),
            })}
          </Text>
        </View>
      ) : null}
      {ledgers.slice(0, 8).map((l, i) => (
        <InfoRow
          key={i}
          label={t('{date} 加班', { date: md(l.ot_date) })}
          value={
            l.expires_at
              ? `${t('剩 {n} 小時', { n: round1(num(l.hours_remaining)) })} · ${t('{date} 到期', { date: md(l.expires_at) })}`
              : t('剩 {n} 小時', { n: round1(num(l.hours_remaining)) })
          }
        />
      ))}
    </SoftCard>
  );
}

function num(v: any): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? 0));
  return Number.isFinite(n) ? n : 0;
}
function round1(v: number): number {
  return Math.round((Number(v) || 0) * 10) / 10;
}
function md(v: any): string {
  const s = String(v ?? '');
  return s.length >= 10 ? s.slice(5).replace(/-/g, '/') : s;
}

const styles = StyleSheet.create({
  sub: { fontSize: 13, color: C.textMuted, marginBottom: 14, marginTop: 2 },
  totalsRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  totalBox: { flex: 1 },
  totalLabel: { fontSize: 11.5, color: C.textMuted, fontWeight: '600', marginBottom: 6 },
  totalValue: { fontSize: 28, fontWeight: '800', letterSpacing: -1 },
  totalUnit: { fontSize: 12, color: C.textMuted, marginLeft: 3, marginBottom: 4 },
  compValue: { fontSize: 32, fontWeight: '800', color: C.purple, letterSpacing: -1 },
  reserved: { fontSize: 12.5, color: C.textMuted, marginLeft: 12, marginBottom: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 9 },
  rowLabel: { fontSize: 15.5, fontWeight: '700', color: C.text },
  rowRemain: { fontSize: 16, fontWeight: '800' },
  rowTotal: { fontSize: 12.5, color: C.textMuted },
  rowNote: { fontSize: 12, color: C.textMuted, marginTop: 8 },
  soonBox: { backgroundColor: C.warningDim, borderRadius: 14, padding: 11, marginTop: 14 },
  soonText: { fontSize: 13, color: C.warning, lineHeight: 19 },
  foot: { fontSize: 12, color: C.textMuted, textAlign: 'center', marginTop: 10, lineHeight: 18 },
});
