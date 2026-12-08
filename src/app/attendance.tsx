import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, Loading, SoftCard, StatusChip } from '@/components/kit';
import { useI18n } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 出勤紀錄。一天一列並對照當天班表 —— 只列打卡時間看不出遲到，
// 而那正是會來查這頁的原因。
export default function AttendanceScreen() {
  const { t, monthYearLabel } = useI18n();
  const api = useApi();
  const [month, setMonth] = useState(() => {
    const n = new Date();
    return { y: n.getFullYear(), m: n.getMonth() + 1 };
  });
  const ym = `${month.y}-${String(month.m).padStart(2, '0')}`;
  const att = useAsync(() => api.attendanceMonth(ym), [ym]);
  const sched = useAsync(() => api.scheduleMonth(ym), [ym]);

  const shift = (d: number) => {
    let { y, m } = month;
    m += d;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    setMonth({ y, m });
  };

  const shifts = useMemo(() => {
    const out: Record<string, string> = {};
    for (const s of sched.data ?? []) out[String(s.sched_date)] = `${hhmm(s.start_time) ?? ''} – ${hhmm(s.end_time) ?? ''}`;
    return out;
  }, [sched.data]);

  const rows = [...(att.data ?? [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const lateCount = rows.filter((r) => r.is_late === true).length;
  const hours = rows.reduce((a, r) => a + num(r.total_hours), 0);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title={t('出勤紀錄')} />
      <View style={{ paddingHorizontal: 18 }}>
        <View style={styles.monthBar}>
          <Pressable onPress={() => shift(-1)} style={styles.arrow}><Text style={styles.arrowText}>‹</Text></Pressable>
          <Text style={styles.monthLabel}>{monthYearLabel(month.y, month.m)}</Text>
          <Pressable onPress={() => shift(1)} style={styles.arrow}><Text style={styles.arrowText}>›</Text></Pressable>
        </View>

        {att.loading ? <Loading /> : rows.length === 0 ? (
          <EmptyState title={t('這個月還沒有打卡紀錄')} hint={t('打卡後會出現在這裡')} />
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Stat label={t('出勤天數')} value={String(rows.length)} unit={t('天')} />
              <Stat label={t('總工時')} value={trim(hours)} unit={t('小時')} />
              <Stat label={t('遲到')} value={String(lateCount)} unit={t('次')} warn={lateCount > 0} />
            </View>
            <View style={{ height: 14 }} />
            <SoftCard>
              {rows.map((r, i) => <DayRow key={String(r.id ?? i)} r={r} shift={shifts[String(r.date)]} />)}
            </SoftCard>
          </>
        )}
      </View>
    </ScrollView>
  );
}

function DayRow({ r, shift }: { r: Record<string, any>; shift?: string }) {
  const { t, weekdayLabel } = useI18n();
  const d = new Date(String(r.date));
  const inAt = hhmm(r.clock_in);
  const outAt = hhmm(r.clock_out);
  const late = r.is_late === true;
  const outing = String(r.clock_in_mode) === 'outing';
  const status = String(r.status ?? '');
  return (
    <View style={styles.dayRow}>
      <View style={{ width: 52 }}>
        <Text style={styles.dayDate}>{isNaN(d.getTime()) ? '—' : `${d.getMonth() + 1}/${d.getDate()}`}</Text>
        <Text style={styles.dayWeek}>{isNaN(d.getTime()) ? '' : weekdayLabel(d.getDay())}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <Text style={[styles.times, { color: outAt ? C.text : C.danger }]}>
            {inAt ?? '—'}　→　{outAt ?? t('未打卡')}
          </Text>
          {outing ? <StatusChip label={t('外出')} color={C.info} /> : null}
        </View>
        {shift ? <Text style={styles.shift}>{t('班表 {shift}', { shift })}</Text> : null}
      </View>
      {late ? <StatusChip label={t('遲到')} color={C.warning} />
        : status && status !== '正常' ? <StatusChip label={t(status)} color={C.textSecondary} />
        : <Text style={styles.hrs}>{trim(num(r.total_hours))} h</Text>}
    </View>
  );
}

function Stat({ label, value, unit, warn }: { label: string; value: string; unit: string; warn?: boolean }) {
  return (
    <View style={{ flex: 1 }}>
      <SoftCard padded={false} style={{ padding: 14 }}>
        <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.textMuted }}>{label}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 9 }}>
          <Text style={{ fontSize: 22, fontWeight: '700', color: warn ? C.warning : C.text, letterSpacing: -0.6 }}>{value}</Text>
          <Text style={{ fontSize: 11, color: C.textMuted, marginLeft: 3 }}>{unit}</Text>
        </View>
      </SoftCard>
    </View>
  );
}

function hhmm(v: any): string | null {
  const s = String(v ?? '');
  if (!s || s === 'null') return null;
  return s.length >= 5 ? s.slice(0, 5) : s;
}
function num(v: any): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? 0));
  return Number.isFinite(n) ? n : 0;
}
function trim(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

const styles = StyleSheet.create({
  monthBar: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, marginTop: 4 },
  arrow: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 24, color: C.text, lineHeight: 28 },
  monthLabel: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: C.text },
  dayRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, gap: 4 },
  dayDate: { fontSize: 14.5, fontWeight: '700', color: C.text },
  dayWeek: { fontSize: 11.5, color: C.textMuted },
  times: { fontSize: 15, fontWeight: '600' },
  shift: { fontSize: 12, color: C.textMuted, marginTop: 2 },
  hrs: { fontSize: 13, fontWeight: '600', color: C.textSecondary },
});
