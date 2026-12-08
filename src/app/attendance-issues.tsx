import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, InfoRow, Loading, SoftCard, StatusChip } from '@/components/kit';
import { useI18n } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 打卡異常（月結核對）。缺卡、工時對不上班表的日子，方便月底補單。
export default function AttendanceIssuesScreen() {
  const { t, tOr, monthYearLabel } = useI18n();
  const api = useApi();
  const [month, setMonth] = useState(() => {
    const n = new Date();
    return { y: n.getFullYear(), m: n.getMonth() + 1 };
  });
  const ym = `${month.y}-${String(month.m).padStart(2, '0')}`;
  const q = useAsync(() => api.attendanceDiff(ym), [ym]);

  const shift = (d: number) => {
    let { y, m } = month;
    m += d;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    setMonth({ y, m });
  };

  const list = q.data ?? [];
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title={t('打卡異常')} />
      <View style={{ paddingHorizontal: 18 }}>
        <View style={styles.monthBar}>
          <Pressable onPress={() => shift(-1)} style={styles.arrow}><Text style={styles.arrowText}>‹</Text></Pressable>
          <Text style={styles.monthLabel}>{monthYearLabel(month.y, month.m)}</Text>
          <Pressable onPress={() => shift(1)} style={styles.arrow}><Text style={styles.arrowText}>›</Text></Pressable>
        </View>
        {q.loading ? <Loading /> : list.length === 0 ? (
          <EmptyState title={t('這個月沒有打卡異常')} hint={t('缺卡或工時對不上的日子會列在這裡')} />
        ) : (
          list.map((d, i) => (
            <SoftCard key={i} colors={C.plainCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.date}>{String(d.diff_date ?? '')}</Text>
                <View style={{ flex: 1, minWidth: 8 }} />
                <StatusChip label={tOr(d.diff_type, t('異常'))} color={C.danger} />
              </View>
              {d.message ? <Text style={styles.msg}>{t(String(d.message))}</Text> : null}
              <View style={{ marginTop: 8 }}>
                {d.expected_shift ? <InfoRow label={t('應上班表')} value={String(d.expected_shift)} /> : null}
                {d.actual_clock_in || d.actual_clock_out ? (
                  <InfoRow label={t('實際打卡')} value={`${hhmm(d.actual_clock_in) ?? '—'} → ${hhmm(d.actual_clock_out) ?? '—'}`} />
                ) : null}
              </View>
            </SoftCard>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function hhmm(v: any): string | null {
  const s = String(v ?? '');
  if (!s || s === 'null') return null;
  return s.length >= 5 ? s.slice(0, 5) : s;
}

const styles = StyleSheet.create({
  monthBar: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, marginTop: 4 },
  arrow: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 24, color: C.text, lineHeight: 28 },
  monthLabel: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: C.text },
  date: { fontSize: 16, fontWeight: '700', color: C.text },
  msg: { fontSize: 14, color: C.textSecondary, marginTop: 8, lineHeight: 20 },
});
