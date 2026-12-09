import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Eyebrow, InfoRow, Loading, PageHeader, SoftCard, StatusChip } from '@/components/kit';
import { C, NAV_SPACE } from '@/lib/theme';
import { useClock } from '@/lib/useClock';

// 打卡 —— 1:1 對齊 LIFF Clock.jsx：置中大時鐘 → GPS 定位狀態 → 打卡模式 → 大圓鈕 → 今日紀錄。
// 範圍判定在後端，這裡只負責取座標、顯示最近門市與距離，讓人按下去前心裡有底。
const MODES = [
  { key: 'normal', label: '一般', icon: '🕒', color: C.accent, dim: C.accentDim },
  { key: 'outing', label: '外出', icon: '✈️', color: C.green, dim: C.greenDim },
] as const;

export default function ClockScreen() {
  const { me, today, hasStores, time, locState, nearest, isInRange, canPunch,
    inAt, outAt, done, action, busy, outing, setOuting, getLocation, punch } = useClock();
  const router = useRouter();

  if (me.loading) return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: 80 }}><Loading /></View>;

  const radius = nearest?.radius ?? 150;
  const hrs = today.data?.total_hours != null ? num(today.data.total_hours) : null;
  const mode = outing ? 'outing' : 'normal';

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <PageHeader
        eyebrow={dateLabel()}
        title="打卡"
        right={
          <View style={styles.headActions}>
            <Pressable onPress={() => router.push('/attendance')} style={styles.headBtn} hitSlop={6}>
              <Ionicons name="document-text-outline" size={15} color={C.accent} />
              <Text style={styles.headBtnText}>紀錄</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/attendance-issues')} style={styles.headBtn} hitSlop={6}>
              <Ionicons name="alert-circle-outline" size={15} color={C.warning} />
              <Text style={[styles.headBtnText, { color: C.warning }]}>異常</Text>
            </Pressable>
          </View>
        }
      />

      <View style={{ paddingHorizontal: 18 }}>
        {/* 置中大時鐘 */}
        <Text style={styles.clock}>{time.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</Text>

        {/* GPS 定位狀態 */}
        <SoftCard colors={C.plainCard}>
          <View style={styles.cardHead}>
            <Ionicons name="location" size={16} color={C.accent} />
            <Text style={styles.cardHeadText}>GPS 定位狀態</Text>
            <Pressable onPress={getLocation} style={styles.relocate}>
              <Ionicons name="refresh" size={13} color={C.accent} />
              <Text style={styles.relocateText}>重新定位</Text>
            </Pressable>
          </View>

          {outing ? (
            <StatusBanner color={C.green} icon="checkmark-circle" title="外出模式 — 免位置驗證" sub="位置僅背景記錄，不影響打卡" />
          ) : !hasStores ? (
            <Text style={styles.muted}>讀不到打卡門市設定；若店方請你支援，可切「外出」模式打卡，或聯絡管理員確認門市指派。</Text>
          ) : locState === 'getting' || locState === 'idle' ? (
            <Text style={styles.muted}>定位中…</Text>
          ) : locState === 'denied' ? (
            <StatusBanner color={C.danger} icon="alert-circle" title="定位權限未開啟" sub="請到系統設定允許定位後重試" />
          ) : locState === 'fail' ? (
            <StatusBanner color={C.danger} icon="alert-circle" title="定位取得失敗" sub="請按「重新定位」再試一次" />
          ) : nearest ? (
            <>
              <View style={styles.storeRow}>
                <Text style={styles.storeText}>門市：{nearest.name || '—'}</Text>
                <Text style={styles.storeText}>範圍：{radius}m</Text>
              </View>
              {nearest.hasCoords ? (
                <StatusBanner
                  color={isInRange ? C.green : C.danger}
                  icon={isInRange ? 'checkmark-circle' : 'warning'}
                  title={isInRange ? '在打卡範圍內' : '不在打卡範圍內'}
                  sub={`距離門市 ${fmtDist(nearest.dist)}${!isInRange ? `（需在 ${radius}m 以內，超出 ${nearest.dist - radius}m）` : ''}`}
                />
              ) : (
                <Text style={styles.muted}>GPS 已取得（門市未設座標，不限制範圍）</Text>
              )}
            </>
          ) : (
            <Text style={styles.muted}>定位中…</Text>
          )}
        </SoftCard>

        {/* 打卡模式（完成下班後不再顯示） */}
        {!done ? (
          <SoftCard colors={C.plainCard}>
            <Text style={styles.modeLabel}>打卡模式</Text>
            <View style={styles.modeGrid}>
              {MODES.map((m) => {
                const active = mode === m.key;
                return (
                  <Pressable
                    key={m.key}
                    onPress={() => setOuting(m.key === 'outing')}
                    style={[styles.modeBtn, { backgroundColor: active ? m.dim : C.surface, borderColor: active ? m.color : C.border }]}>
                    <Text style={{ fontSize: 20 }}>{m.icon}</Text>
                    <Text style={[styles.modeBtnText, { color: active ? m.color : C.textMuted }]}>{m.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={[styles.modeHint, { backgroundColor: outing ? C.greenDim : C.accentDim, borderColor: outing ? C.green : C.accent }]}>
              <Text style={[styles.modeHintText, { color: outing ? C.green : C.textSecondary }]}>
                {outing ? '✈️ 外出打卡：免位置驗證，紀錄標籤為「外出」。' : '🕒 一般打卡：須在店內網路或 GPS 範圍內。'}
              </Text>
            </View>
          </SoftCard>
        ) : null}

        {/* 大圓鈕 */}
        <View style={styles.punchWrap}>
          {done ? (
            <View style={[styles.circle, { backgroundColor: C.greenDim, borderColor: C.green, borderWidth: 2 }]}>
              <Text style={{ fontSize: 30 }}>✅</Text>
              <Text style={[styles.circleText, { color: C.green }]}>已完成</Text>
            </View>
          ) : (
            <Pressable
              disabled={busy || !canPunch}
              onPress={() => punch(false)}
              style={[
                styles.circle,
                !canPunch
                  ? { backgroundColor: C.surface, borderColor: C.border, borderWidth: 2 }
                  : outing
                    ? { backgroundColor: C.green }
                    : { backgroundColor: C.accent },
              ]}>
              <Text style={{ fontSize: 30 }}>{!canPunch ? '📍' : outing ? '✈️' : action === 'clock_in' ? '👆' : '👋'}</Text>
              <Text style={[styles.circleText, { color: !canPunch ? C.textMuted : C.white }]}>
                {!canPunch ? '範圍外' : outing ? (action === 'clock_in' ? '外出上班' : '外出下班') : action === 'clock_in' ? '上班打卡' : '下班打卡'}
              </Text>
            </Pressable>
          )}
        </View>

        {/* 今日紀錄 */}
        <SoftCard colors={C.plainCard}>
          <Eyebrow>今日紀錄</Eyebrow>
          <View style={{ height: 10 }} />
          <InfoRow label="上班打卡" value={inAt ?? '--:--'} />
          <InfoRow label="下班打卡" value={outAt ?? '--:--'} />
          <InfoRow label="工時" value={hrs != null && hrs > 0 ? `${trim(hrs)} 小時` : '-'} />
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>狀態</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {String(today.data?.clock_in_mode) === 'outing' ? <StatusChip label="外出" color={C.info} /> : null}
              <StatusChip label={String(today.data?.status || (inAt ? '正常' : '未打卡'))} color={statusColor(String(today.data?.status || ''))} />
            </View>
          </View>
        </SoftCard>
      </View>
    </ScrollView>
  );
}

function StatusBanner({ color, icon, title, sub }: { color: string; icon: any; title: string; sub?: string }) {
  return (
    <View style={[styles.banner, { backgroundColor: color === C.green ? C.greenDim : color === C.danger ? C.dangerDim : C.accentDim, borderColor: color + '33' }]}>
      <Ionicons name={icon} size={18} color={color} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.bannerTitle, { color }]}>{title}</Text>
        {sub ? <Text style={styles.bannerSub}>{sub}</Text> : null}
      </View>
    </View>
  );
}

function fmtDist(d: number): string { return d >= 1000 ? `${(d / 1000).toFixed(1)}km` : `${d}m`; }
function num(v: any): number { const n = typeof v === 'number' ? v : parseFloat(String(v ?? 0)); return Number.isFinite(n) ? n : 0; }
function trim(v: number): string { return Number.isInteger(v) ? String(v) : v.toFixed(1); }
function statusColor(s: string): string {
  if (s === '遲到' || s === '早退') return C.warning;
  if (s === '曠職' || s.includes('異常')) return C.danger;
  if (s === '外出' || s === '正常' || s === '') return C.accent;
  return C.textSecondary;
}
function dateLabel(): string {
  const d = new Date();
  const wk = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日　星期${wk}`;
}

const styles = StyleSheet.create({
  headActions: { flexDirection: 'row', gap: 8 },
  headBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 11, borderRadius: 10, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  headBtnText: { fontSize: 12.5, fontWeight: '700', color: C.accent },
  clock: { fontSize: 56, fontWeight: '800', color: C.blue, letterSpacing: -1, textAlign: 'center', marginTop: 6, marginBottom: 18, fontVariant: ['tabular-nums'] },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  cardHeadText: { fontSize: 13.5, fontWeight: '700', color: C.textSecondary },
  relocate: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5, paddingHorizontal: 11, borderRadius: 9, backgroundColor: C.accentDim, borderWidth: 1, borderColor: C.accent },
  relocateText: { fontSize: 12, fontWeight: '700', color: C.accent },
  storeRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  storeText: { fontSize: 12.5, color: C.textMuted },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, borderWidth: 1 },
  bannerTitle: { fontSize: 14.5, fontWeight: '700' },
  bannerSub: { fontSize: 12, color: C.textMuted, marginTop: 2, lineHeight: 17 },
  muted: { fontSize: 13, color: C.textSecondary, lineHeight: 20 },
  modeLabel: { fontSize: 13.5, fontWeight: '700', color: C.textSecondary, marginBottom: 12 },
  modeGrid: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  modeBtn: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, borderRadius: 12, borderWidth: 1 },
  modeBtnText: { fontSize: 12, fontWeight: '700' },
  modeHint: { padding: 12, borderRadius: 12, borderWidth: 1 },
  modeHintText: { fontSize: 12.5, lineHeight: 19 },
  punchWrap: { alignItems: 'center', marginVertical: 26 },
  circle: { width: 152, height: 152, borderRadius: 76, alignItems: 'center', justifyContent: 'center', gap: 6,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 5 },
  circleText: { fontSize: 16, fontWeight: '800' },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 9 },
  statusLabel: { fontSize: 14, color: C.textSecondary },
});
