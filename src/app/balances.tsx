import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, Eyebrow, InfoRow, Loading, SectionLabel, SoftCard } from '@/components/kit';
import { useT } from '@/i18n';
import { useApi } from '@/lib/identity';
import { leaveTypeName } from '@/lib/leaveCodes';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 假期額度。特休取 §38 單一真相，其餘取 leave_balances，補休另列
// （它一筆一筆有到期日，只給總額等於沒提醒誰快過期）。
export default function BalancesScreen() {
  const t = useT();
  const api = useApi();
  const balances = useAsync(() => api.leaveBalances(), []);
  const ent = useAsync(() => api.annualEntitlement(), []);
  const comp = useAsync(() => api.compTimeBalance(), []);

  const loading = balances.loading || ent.loading || comp.loading;

  const rows = balances.data ?? [];
  const annual = rows.filter((b) => String(b.leave_type) === 'annual');
  const others = rows.filter((b) => String(b.leave_type) !== 'annual');
  const e = ent.data;
  const isPt = e?.is_pt === true;
  // 照各假別本來的單位 —— 特休是以「天」為單位發的（§38），一天的工時又因
  // 排班而異，硬 ×8 換小時不準。兼職的 pt_hours 後端已按實際工時算成小時。
  // 「小時為最小單位」是請假當下的事（表單填小時），不是餘額顯示。
  const quota = num(e?.[isPt ? 'pt_hours' : 'ft_days']);
  const used = num(annual[0]?.used_days);
  const unit = isPt ? '小時' : '天';
  const qty = (v: number) => t(isPt ? '{n} 小時' : '{n} 天', { n: trim(v) });
  const hasAnnual = e && e.ok !== false;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title={t('假期額度')} />
      <View style={{ paddingHorizontal: 18 }}>
        <Text style={styles.sub}>{t('依到職日與年度週年期計算')}</Text>
        {loading ? <Loading /> : (
          <>
            {hasAnnual ? (
              <SoftCard colors={C.greenCard}>
                <Eyebrow color={C.accent}>
                  {t('特休')}
                  {num(e?.years_worked) > 0 ? '　·　' + t('年資 {n} 年', { n: trim(num(e?.years_worked)) }) : ''}
                </Eyebrow>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 12 }}>
                  <Text style={styles.big}>{trim(quota - used)}</Text>
                  <Text style={styles.unit}>{t(unit)}</Text>
                  <Text style={styles.canUse}>{t('可休')}</Text>
                </View>
                <View style={styles.bar}>
                  <View style={[styles.barFill, { width: `${quota <= 0 ? 0 : Math.min(100, (used / quota) * 100)}%` }]} />
                </View>
                <Text style={styles.meta}>
                  {t('共 {total}　·　已用 {used}', { total: qty(quota), used: qty(used) })}
                  {annual[0]?.expires_at ? '　·　' + t('{date} 到期', { date: String(annual[0].expires_at) }) : ''}
                </Text>
              </SoftCard>
            ) : null}

            {comp.data && comp.data.ok !== false ? <CompCard comp={comp.data} /> : null}

            {others.length ? (
              <>
                <SectionLabel>{t('其他假別')}</SectionLabel>
                <SoftCard>
                  {others.map((b, i) => (
                    <InfoRow
                      key={i}
                      label={t(leaveTypeName(b.leave_type))}
                      value={t('剩 {left} 天　/　共 {total} 天', {
                        left: trim(num(b.total_days) - num(b.used_days)),
                        total: trim(num(b.total_days)),
                      })}
                    />
                  ))}
                </SoftCard>
              </>
            ) : null}

            {!hasAnnual && !others.length ? <EmptyState title={t('還沒有額度資料')} hint={t('到職滿半年後才會有特休')} /> : null}
            <Text style={styles.foot}>{t('實際可請天數／時數以人資核定為準。')}</Text>
          </>
        )}
      </View>
    </ScrollView>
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
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 12 }}>
        <Text style={styles.big}>{trim(remain)}</Text>
        <Text style={styles.unit}>{t('小時')}</Text>
        {reserved > 0 ? <Text style={styles.reserved}>{t('已排定 {n} 小時', { n: trim(reserved) })}</Text> : null}
      </View>
      {soon.length ? (
        <View style={styles.soonBox}>
          <Text style={styles.soonText}>
            {t('有 {count} 筆 30 天內到期，共 {hours} 小時', {
              count: soon.length,
              hours: trim(soon.reduce((a, l) => a + num(l.hours_remaining), 0)),
            })}
          </Text>
        </View>
      ) : null}
      {ledgers.slice(0, 8).map((l, i) => (
        <InfoRow
          key={i}
          label={t('{date} 加班', { date: md(l.ot_date) })}
          value={
            t('剩 {n} 小時', { n: trim(num(l.hours_remaining)) }) +
            (l.expires_at ? '　·　' + t('{date} 到期', { date: md(l.expires_at) }) : '')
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
function trim(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}
function md(v: any): string {
  const s = String(v ?? '');
  return s.length >= 10 ? s.slice(5).replace(/-/g, '/') : s;
}

const styles = StyleSheet.create({
  sub: { fontSize: 13, color: C.textMuted, marginBottom: 14, marginTop: 2 },
  big: { fontSize: 42, fontWeight: '800', color: C.text, letterSpacing: -2, lineHeight: 42 },
  unit: { fontSize: 15, fontWeight: '600', color: C.textSecondary, marginLeft: 6, marginBottom: 4 },
  canUse: { fontSize: 13, color: C.textSecondary, marginLeft: 10, marginBottom: 6 },
  bar: { height: 7, borderRadius: 999, backgroundColor: C.white, marginTop: 16, overflow: 'hidden' },
  barFill: { height: 7, backgroundColor: C.accent, borderRadius: 999 },
  meta: { fontSize: 12.5, color: C.textSecondary, marginTop: 10 },
  reserved: { fontSize: 12.5, color: C.textMuted, marginLeft: 12, marginBottom: 4 },
  soonBox: { backgroundColor: C.warningDim, borderRadius: 14, padding: 11, marginTop: 14 },
  soonText: { fontSize: 13, color: C.warning, lineHeight: 19 },
  foot: { fontSize: 12, color: C.textMuted, textAlign: 'center', marginTop: 6 },
});
