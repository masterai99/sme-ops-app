import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, Loading, SoftCard, StatusChip } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 團隊請假總覽（主管）—— 當月誰請假、什麼假、幾天，一眼看。liff_list_team_leaves_in_month。
// 假別 → 顏色（跟系統語意一致：事假橘、病假紅、特休青…其餘灰）。
function leaveColor(type: string): string {
  if (type.includes('病')) return C.red;
  if (type.includes('事')) return C.orange;
  if (type.includes('特休') || type.includes('年假')) return C.accent;
  if (type.includes('補休')) return C.purple;
  if (type.includes('婚') || type.includes('產') || type.includes('陪產') || type.includes('喪')) return C.pink;
  if (type.includes('公') || type.includes('出差')) return C.blue;
  return C.textMuted;
}

export default function TeamLeavesScreen() {
  const api = useApi();
  const [month, setMonth] = useState(() => {
    const n = new Date();
    return { y: n.getFullYear(), m: n.getMonth() + 1 };
  });
  const ym = `${month.y}-${String(month.m).padStart(2, '0')}`;
  const q = useAsync(() => api.teamLeaves(ym), [ym]);

  const shift = (d: number) => {
    let { y, m } = month;
    m += d;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    setMonth({ y, m });
  };

  const list = q.data ?? [];
  const totalDays = useMemo(() => list.reduce((s, l) => s + num(l.days), 0), [list]);
  const people = useMemo(() => new Set(list.map((l) => String(l.employee))).size, [list]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="團隊請假" />
      <View style={{ paddingHorizontal: 18 }}>
        <View style={styles.monthBar}>
          <Pressable onPress={() => shift(-1)} style={styles.arrow}><Text style={styles.arrowText}>‹</Text></Pressable>
          <Text style={styles.monthLabel}>{month.y} 年 {month.m} 月</Text>
          <Pressable onPress={() => shift(1)} style={styles.arrow}><Text style={styles.arrowText}>›</Text></Pressable>
        </View>

        {q.loading ? <Loading /> : list.length === 0 ? (
          <EmptyState title="這個月沒有人請假" hint="團隊成員的請假會列在這裡" />
        ) : (
          <>
            <View style={styles.summary}>
              <Stat label="請假人次" value={`${list.length}`} />
              <Stat label="涉及人數" value={`${people}`} />
              <Stat label="合計天數" value={trim(totalDays)} />
            </View>
            {list.map((l, i) => (
              <SoftCard key={i} colors={C.plainCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.name}>{String(l.employee)}{l.is_me ? '（你）' : ''}</Text>
                  <View style={{ flex: 1 }} />
                  <StatusChip label={String(l.type)} color={leaveColor(String(l.type))} />
                </View>
                <Text style={styles.sub}>
                  {dateRange(String(l.start_date), String(l.end_date))}　·　{trim(num(l.days))} 天
                </Text>
              </SoftCard>
            ))}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <SoftCard padded={false} style={{ padding: 12 }}>
        <Text style={styles.statLabel}>{label}</Text>
        <Text style={styles.statNum}>{value}</Text>
      </SoftCard>
    </View>
  );
}

function dateRange(s: string, e: string): string {
  const f = (d: string) => d.length >= 10 ? d.slice(5, 10).replace('-', '/') : d;
  return s === e ? f(s) : `${f(s)} – ${f(e)}`;
}
function num(v: any): number { const n = typeof v === 'number' ? v : parseFloat(String(v ?? 0)); return Number.isFinite(n) ? n : 0; }
function trim(v: number): string { return Number.isInteger(v) ? String(v) : v.toFixed(1); }

const styles = StyleSheet.create({
  monthBar: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, marginTop: 4 },
  arrow: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 24, color: C.text, lineHeight: 28 },
  monthLabel: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: C.text },
  summary: { flexDirection: 'row', gap: 10, marginBottom: 6 },
  statLabel: { fontSize: 11, fontWeight: '700', color: C.textMuted },
  statNum: { fontSize: 20, fontWeight: '800', color: C.text, marginTop: 6 },
  name: { fontSize: 15.5, fontWeight: '700', color: C.text },
  sub: { fontSize: 12.5, color: C.textMuted, marginTop: 6 },
});
