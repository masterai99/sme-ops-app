import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, InfoRow, Loading, SectionLabel, SoftCard } from '@/components/kit';
import { useI18n } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE, Radii } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 月曆週一起始：欄位依序對應 Date#getDay() 的 1…6, 0
const WEEK_DAYS = [1, 2, 3, 4, 5, 6, 0];

// 我的班表。月曆而不是清單 —— 排班要看的是形狀（連上幾天、休在哪）。
export default function ScheduleScreen() {
  const { t, monthYearLabel } = useI18n();
  const api = useApi();
  const router = useRouter();
  const [month, setMonth] = useState(() => {
    const n = new Date();
    return { y: n.getFullYear(), m: n.getMonth() + 1 };
  });
  const ym = `${month.y}-${String(month.m).padStart(2, '0')}`;
  const q = useAsync(() => api.scheduleMonth(ym), [ym]);

  const shift = (d: number) => {
    let { y, m } = month;
    m += d;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    setMonth({ y, m });
  };

  const byDay = index(q.data ?? []);
  const today = new Date();
  const thisMonth = today.getFullYear() === month.y && today.getMonth() + 1 === month.m;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title={t('我的班表')} />
      <View style={{ paddingHorizontal: 18 }}>
        <View style={styles.monthBar}>
          <Pressable onPress={() => shift(-1)} style={styles.arrow}><Text style={styles.arrowText}>‹</Text></Pressable>
          <Text style={styles.monthLabel}>{monthYearLabel(month.y, month.m)}</Text>
          <Pressable onPress={() => shift(1)} style={styles.arrow}><Text style={styles.arrowText}>›</Text></Pressable>
        </View>

        {q.loading ? <Loading /> : (
          <>
            <Calendar y={month.y} m={month.m} byDay={byDay} thisMonth={thisMonth} today={today.getDate()}
              onSwap={(d) => router.push(`/swap?date=${month.y}-${String(month.m).padStart(2,'0')}-${String(d).padStart(2,'0')}` as any)} />
            {Object.keys(byDay).length > 0 ? (
              <Text style={styles.swapHint}>{t('點未來有班的日期可申請換班')}</Text>
            ) : null}
            {Object.keys(byDay).length === 0 ? (
              <EmptyState title={t('這個月還沒有班表')} hint={t('排班發布後才看得到')} />
            ) : (
              <Summary y={month.y} m={month.m} byDay={byDay} thisMonth={thisMonth} today={today.getDate()} />
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function Calendar({ y, m, byDay, thisMonth, today, onSwap }: { y: number; m: number; byDay: Record<number, string>; thisMonth: boolean; today: number; onSwap: (d: number) => void }) {
  const { t, weekdayShort } = useI18n();
  const days = new Date(y, m, 0).getDate();
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7; // 週一起始
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  return (
    <SoftCard>
      <View style={{ flexDirection: 'row' }}>
        {WEEK_DAYS.map((wd, i) => (
          <Text key={wd} numberOfLines={1} style={[styles.weekHead, { color: i >= 5 ? C.textMuted : C.textSecondary }]}>{weekdayShort(wd)}</Text>
        ))}
      </View>
      <View style={styles.grid}>
        {cells.map((d, i) => {
          if (d === null) return <View key={i} style={styles.cell} />;
          const s = byDay[d];
          const on = !!s;
          const isToday = thisMonth && today === d;
          const swappable = on && (!thisMonth ? isFuture(y, m, d) : d >= today);
          return (
            <Pressable key={i} style={styles.cell} disabled={!swappable} onPress={() => onSwap(d)}>
              <View style={[styles.day, on && { backgroundColor: C.accentDim }, isToday && styles.todayRing]}>
                <Text style={[styles.dayNum, { color: on ? C.accent : C.textSecondary }]}>{d}</Text>
                <Text style={[styles.dayShift, { color: on ? C.accent : C.textMuted }]}>{on ? s.split(' – ')[0] : t('休')}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </SoftCard>
  );
}

function Summary({ y, m, byDay, thisMonth, today }: { y: number; m: number; byDay: Record<number, string>; thisMonth: boolean; today: number }) {
  const { t, weekdayShort } = useI18n();
  const hours = Object.values(byDay).reduce((a, s) => a + span(s), 0);
  const upcoming = Object.keys(byDay).map(Number).filter((d) => !thisMonth || d >= today).sort((a, b) => a - b);
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 13 }}>
        <Stat label={t('上班天數')} value={String(Object.keys(byDay).length)} unit={t('天')} />
        <Stat label={t('排定時數')} value={trim(hours)} unit={t('小時')} />
      </View>
      {upcoming.length ? (
        <>
          <SectionLabel>{t(thisMonth ? '接下來' : '全部班別')}</SectionLabel>
          <SoftCard>
            {upcoming.slice(0, thisMonth ? 8 : 31).map((d) => (
              <InfoRow key={d} label={t('{m}/{d}（{wd}）', { m, d, wd: weekdayShort(new Date(y, m - 1, d).getDay()) })} value={byDay[d]} />
            ))}
          </SoftCard>
        </>
      ) : null}
    </>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <View style={{ flex: 1 }}>
      <SoftCard>
        <Text style={{ fontSize: 12.5, fontWeight: '700', color: C.textMuted }}>{label}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 10 }}>
          <Text style={{ fontSize: 25, fontWeight: '700', color: C.text, letterSpacing: -0.8 }}>{value}</Text>
          <Text style={{ fontSize: 12, color: C.textMuted, marginLeft: 5 }}>{unit}</Text>
        </View>
      </SoftCard>
    </View>
  );
}

function isFuture(y: number, m: number, d: number): boolean {
  const t = new Date(); t.setHours(0,0,0,0);
  return new Date(y, m - 1, d) >= t;
}

function hhmm(v: any): string | null {
  const s = String(v ?? '');
  if (!s || s === 'null') return null;
  return s.length >= 5 ? s.slice(0, 5) : s;
}
function index(rows: Record<string, any>[]): Record<number, string> {
  const out: Record<number, string> = {};
  for (const r of rows) {
    const d = new Date(String(r.sched_date));
    const s = hhmm(r.start_time);
    const e = hhmm(r.end_time);
    if (!isNaN(d.getTime()) && s && e) out[d.getDate()] = `${s} – ${e}`;
  }
  return out;
}
function span(s: string): number {
  const [a, b] = s.split(' – ').map(toMin);
  if (a == null || b == null) return 0;
  const diff = b >= a ? b - a : b + 1440 - a; // 跨午夜 +1 天
  return diff / 60;
}
function toMin(hhmm: string): number | null {
  const [h, m] = hhmm.split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
}
function trim(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

const styles = StyleSheet.create({
  monthBar: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  arrow: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 24, color: C.text, lineHeight: 28 },
  monthLabel: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: C.text },
  weekHead: { flex: 1, textAlign: 'center', fontSize: 11.5, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  cell: { width: `${100 / 7}%`, aspectRatio: 0.78, padding: 2 },
  day: { flex: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  todayRing: { borderWidth: 1.4, borderColor: C.text },
  dayNum: { fontSize: 14, fontWeight: '600' },
  dayShift: { fontSize: 9.5, fontWeight: '600', marginTop: 2 },
  swapHint: { fontSize: 12, color: C.textMuted, textAlign: 'center', marginTop: 10, marginBottom: 4 },
});
