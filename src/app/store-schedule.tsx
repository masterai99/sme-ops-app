import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, Loading, SoftCard } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 排班管理（主管・唯讀）—— 選門市 + 以「週」檢視某門市班表。liff_view_store_schedule。
// 一天一區塊，列出當天排班的人與班別（有時段顯示時間，休假/例假顯示假別）。唯讀，不編輯。
const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
const REST_WORDS = ['休', '休息', '例假', '排休', '國定', '特休', '月休'];

export default function StoreScheduleScreen() {
  const api = useApi();
  const stores = useAsync(() => api.stores(), []);
  const [storeId, setStoreId] = useState<number | null>(null);
  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));

  // 預設選第一間門市
  const sid = storeId ?? (stores.data?.[0]?.id != null ? Number(stores.data[0].id) : null);
  const start = ymd(weekStart);
  const end = ymd(addDays(weekStart, 6));

  const sched = useAsync(
    () => (sid != null ? api.storeSchedule(sid, start, end) : Promise.resolve([])),
    [sid, start, end],
  );

  // 依日期分組
  const byDate = useMemo(() => {
    const m: Record<string, any[]> = {};
    for (const r of sched.data ?? []) {
      const d = String(r.date);
      (m[d] ??= []).push(r);
    }
    return m;
  }, [sched.data]);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const storeName = stores.data?.find((s) => Number(s.id) === sid)?.name as string | undefined;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="排班管理" />
      <View style={{ paddingHorizontal: 18 }}>
        {/* 門市選擇 */}
        {stores.loading ? <Loading /> : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
            {(stores.data ?? []).map((s) => {
              const on = Number(s.id) === sid;
              return (
                <Pressable key={String(s.id)} onPress={() => setStoreId(Number(s.id))}
                  style={[styles.storeChip, { backgroundColor: on ? C.text : C.surface, borderColor: on ? C.text : C.border }]}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: on ? C.white : C.textSecondary }}>{String(s.name)}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* 週切換 */}
        <View style={styles.weekBar}>
          <Pressable onPress={() => setWeekStart(addDays(weekStart, -7))} style={styles.arrow}><Text style={styles.arrowText}>‹</Text></Pressable>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.weekLabel}>{mdLabel(weekStart)} – {mdLabel(addDays(weekStart, 6))}</Text>
            {storeName ? <Text style={styles.storeSub}>{storeName}</Text> : null}
          </View>
          <Pressable onPress={() => setWeekStart(addDays(weekStart, 7))} style={styles.arrow}><Text style={styles.arrowText}>›</Text></Pressable>
        </View>

        {sched.loading ? <Loading /> : (sched.data ?? []).length === 0 ? (
          <EmptyState title="這一週沒有排班" hint="換週或換門市看看" />
        ) : (
          days.map((d) => {
            const key = ymd(d);
            const rows = (byDate[key] ?? []).slice().sort(sortRows);
            const isToday = key === ymd(new Date());
            return (
              <SoftCard key={key} colors={C.plainCard}>
                <View style={styles.dayHead}>
                  <Text style={[styles.dayDate, isToday && { color: C.accent }]}>{d.getMonth() + 1}/{d.getDate()}（{WEEK[d.getDay()]}）</Text>
                  {isToday ? <Text style={styles.todayTag}>今天</Text> : null}
                  <View style={{ flex: 1 }} />
                  <Text style={styles.dayCount}>{rows.filter((r) => !isRest(r)).length} 人上班</Text>
                </View>
                {rows.length === 0 ? (
                  <Text style={styles.empty}>—</Text>
                ) : rows.map((r, i) => {
                  const rest = isRest(r);
                  return (
                    <View key={i} style={styles.row}>
                      <Text style={styles.emp}>{String(r.employee)}</Text>
                      <View style={{ flex: 1 }} />
                      <Text style={[styles.shift, { color: rest ? C.textMuted : C.text }]}>{shiftLabel(r)}</Text>
                    </View>
                  );
                })}
              </SoftCard>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

function isRest(r: any): boolean {
  if (r.absence_type) return true;
  const sh = String(r.shift ?? '');
  if (!r.actual_start && REST_WORDS.some((w) => sh.includes(w))) return true;
  return false;
}
function shiftLabel(r: any): string {
  if (isRest(r)) return String(r.absence_type || r.shift || '休');
  const s = hhmm(r.actual_start), e = hhmm(r.actual_end);
  if (s && e) {
    let label = `${s}–${e}`;
    if (r.actual_start_2 && r.actual_end_2) label += `, ${hhmm(r.actual_start_2)}–${hhmm(r.actual_end_2)}`;
    return label;
  }
  return String(r.shift ?? '—');
}
function sortRows(a: any, b: any): number {
  const ra = isRest(a) ? 1 : 0, rb = isRest(b) ? 1 : 0;
  if (ra !== rb) return ra - rb;
  return String(a.actual_start ?? '99').localeCompare(String(b.actual_start ?? '99'));
}

function hhmm(v: any): string { const s = String(v ?? ''); return s.length >= 5 ? s.slice(0, 5) : ''; }
function ymd(d: Date): string { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function mdLabel(d: Date): string { return `${d.getMonth() + 1}/${d.getDate()}`; }
function addDays(d: Date, n: number): Date { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function mondayOf(d: Date): Date { const x = new Date(d); const dow = x.getDay(); x.setDate(x.getDate() - ((dow + 6) % 7)); x.setHours(0, 0, 0, 0); return x; }

const styles = StyleSheet.create({
  storeChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  weekBar: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  arrow: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 24, color: C.text, lineHeight: 28 },
  weekLabel: { fontSize: 16, fontWeight: '800', color: C.text },
  storeSub: { fontSize: 12, color: C.textMuted, marginTop: 2 },
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  dayDate: { fontSize: 14.5, fontWeight: '800', color: C.text },
  todayTag: { fontSize: 10, fontWeight: '700', color: C.accent, backgroundColor: C.accentDim, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6 },
  dayCount: { fontSize: 11.5, color: C.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderTopWidth: 1, borderTopColor: C.border },
  emp: { fontSize: 14, color: C.text, fontWeight: '600' },
  shift: { fontSize: 13.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
  empty: { fontSize: 13, color: C.textMuted, paddingVertical: 6 },
});
