import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyState, Eyebrow, InfoRow, Loading, PageHeader, PillButton, SoftCard, StatusChip } from '@/components/kit';
import { Api } from '@/lib/api';
import { useApi, useIdentity } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

type Fix = { lat: number; lng: number; accuracy: number } | null;

// 打卡。範圍判定在後端 —— 這裡只負責取座標、顯示最近門市與距離
// （讓人按下去之前心裡有底），結果由後端回。
export default function ClockScreen() {
  const api = useApi();
  const me = useAsync(() => api.me(), []);
  const empId = (me.data?.id as number) ?? undefined;
  const empName = (me.data?.name as string) ?? undefined;

  const stores = useAsync(() => (empId ? api.clockStores(empId) : Promise.resolve([])), [empId]);
  const today = useAsync(() => api.todayAttendance(), []);
  const sched = useAsync(() => {
    const n = new Date();
    return api.scheduleMonth(`${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`);
  }, []);

  const [fix, setFix] = useState<Fix>(null);
  const [locState, setLocState] = useState<'idle' | 'getting' | 'denied' | 'ok' | 'fail'>('idle');
  const [busy, setBusy] = useState(false);
  const [outing, setOuting] = useState(false);

  const getLocation = async () => {
    setLocState('getting');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { setLocState('denied'); return; }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setFix({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy ?? 9999 });
      setLocState('ok');
    } catch {
      setLocState('fail');
    }
  };

  useEffect(() => { getLocation(); }, []);

  // 最近門市（純顯示）
  const nearest = useMemo(() => {
    if (!fix || !(stores.data ?? []).length) return null;
    let best: { name: string; dist: number; radius: number } | null = null;
    for (const s of stores.data ?? []) {
      const lat = Number(s.lat), lng = Number(s.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      const d = Math.round(Api.distanceMeters(fix.lat, fix.lng, lat, lng));
      if (!best || d < best.dist) best = { name: String(s.name ?? ''), dist: d, radius: Number(s.clock_radius ?? 200) };
    }
    return best;
  }, [fix, stores.data]);

  const inAt = hhmm(today.data?.clock_in);
  const outAt = hhmm(today.data?.clock_out);
  const done = !!inAt && !!outAt;
  const action: 'clock_in' | 'clock_out' | null = !inAt ? 'clock_in' : !outAt ? 'clock_out' : null;

  // 今天的班表時段（6 點換工作日）
  const todayShift = useMemo(() => {
    const d = Api.workDay();
    const row = (sched.data ?? []).find((r) => String(r.sched_date) === d);
    const s = hhmm(row?.start_time);
    const e = hhmm(row?.end_time);
    return s && e ? `${s} – ${e}` : null;
  }, [sched.data]);

  const punch = async (force = false) => {
    if (busy || !action) return;
    setBusy(true);
    try {
      const r = await api.clockPunch({
        employee: empName,
        action,
        lat: fix?.lat, lng: fix?.lng, accuracy: fix?.accuracy,
        clockMode: outing ? 'outing' : 'normal',
        forceWeakGps: force,
      });
      if (r.kind === 'ok') {
        Alert.alert('打卡成功', `${action === 'clock_in' ? '上班' : '下班'}已記錄${r.locationName ? `\n地點：${r.locationName}` : ''}${r.reminder ? `\n${r.reminder}` : ''}`);
        today.reload();
      } else if (r.kind === 'weakGps') {
        Alert.alert('GPS 精度不足', `${(r.reasons ?? []).join('\n') || r.message || ''}\n\n確認要用目前位置補送嗎？時間照樣算數。`, [
          { text: '取消', style: 'cancel' },
          { text: '仍要打卡', onPress: () => punch(true) },
        ]);
      } else if (r.kind === 'outOfRange') {
        Alert.alert('不在門市範圍內', `${(r.reasons ?? []).join('\n')}\n\n你被授權的門市：${(r.authorizedStores ?? []).join('、')}`);
      } else {
        Alert.alert('打卡失敗', r.message ?? '請稍後再試');
      }
    } finally {
      setBusy(false);
    }
  };

  if (me.loading) return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: 80 }}><Loading /></View>;

  const hasStores = (stores.data?.length ?? 0) > 0;
  const hrs = today.data?.total_hours != null ? num(today.data.total_hours) : null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <PageHeader eyebrow={todayShift ? `今天班表 ${todayShift}` : dateLabel()} title="打卡" />
      <View style={{ paddingHorizontal: 18 }}>
        {/* 狀態卡：大時間 + 動作 */}
        <SoftCard colors={done ? C.plainCard : C.greenCard}>
          <Eyebrow color={done ? C.textMuted : C.accent}>今日打卡</Eyebrow>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 12 }}>
            <Text style={styles.big}>{inAt ?? '—'}</Text>
            <Text style={styles.sub}>{!inAt ? '尚未上班' : done ? `下班 ${outAt}` : '已上班 · 尚未打下班卡'}</Text>
          </View>
          {action ? (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <PillButton label={outing ? (action === 'clock_in' ? '外出上班' : '外出下班') : (action === 'clock_in' ? '上班打卡' : '下班打卡')} expand busy={busy} onPress={() => punch(false)} />
              </View>
              <PillButton label={outing ? '外出 ✓' : '外出'} primary={false} onPress={() => setOuting(!outing)} />
            </View>
          ) : (
            <View style={{ marginTop: 16 }}><StatusChip label="今日已完成打卡" color={C.accent} /></View>
          )}
        </SoftCard>

        {/* 今日紀錄：上班/下班/工時/狀態（你反映資訊太少，補這一塊）*/}
        <SoftCard colors={C.plainCard}>
          <Eyebrow>今日紀錄</Eyebrow>
          <View style={{ height: 10 }} />
          {today.data ? (
            <>
              <InfoRow label="上班打卡" value={inAt ?? '—'} />
              <InfoRow label="下班打卡" value={outAt ?? '—'} />
              <InfoRow label="工時" value={hrs != null && hrs > 0 ? `${trim(hrs)} 小時` : '—'} />
              <View style={styles.statusRow}>
                <Text style={styles.statusLabel}>狀態</Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {String(today.data.clock_in_mode) === 'outing' ? <StatusChip label="外出" color={C.info} /> : null}
                  <StatusChip label={String(today.data.status || '正常')} color={statusColor(String(today.data.status || ''))} />
                </View>
              </View>
            </>
          ) : (
            <Text style={styles.empty}>今天還沒有打卡紀錄。{todayShift ? `班表 ${todayShift}。` : ''}</Text>
          )}
        </SoftCard>

        {/* 定位：有綁門市才顯示範圍比對；沒綁就講清楚、不擺一排紅字 */}
        {hasStores ? (
          <SoftCard colors={C.plainCard}>
            <Eyebrow>目前位置</Eyebrow>
            <View style={{ height: 10 }} />
            {locState === 'getting' ? <InfoRow label="定位中…" value="" />
              : locState === 'denied' ? <InfoRow label="定位權限" value="未允許，請到系統設定開啟" />
              : locState === 'fail' ? <InfoRow label="定位" value="取得失敗，請重試" />
              : (
                <>
                  {nearest ? (
                    <>
                      <InfoRow label="最近門市" value={nearest.name || '—'} />
                      <InfoRow label="距離" value={`${nearest.dist} 公尺（允許 ${nearest.radius}m）`} />
                    </>
                  ) : <InfoRow label="門市座標" value="未設定，改用門市網路判定" />}
                  {fix && fix.accuracy > 0 ? <InfoRow label="定位精度" value={`${Math.round(fix.accuracy)} 公尺`} /> : null}
                </>
              )}
            <View style={{ height: 8 }} />
            <PillButton label="重新定位" primary={false} onPress={getLocation} />
            <Text style={styles.note}>須在門市 GPS 範圍或門市網路內才打得成功；在門市 Wi-Fi 下，GPS 不過系統會改用網路位置判定。</Text>
          </SoftCard>
        ) : (
          <SoftCard colors={C.plainCard}>
            <Eyebrow>打卡門市</Eyebrow>
            <View style={{ height: 8 }} />
            <Text style={styles.empty}>
              目前讀不到你的打卡門市設定。若店方請你支援，可用上方「外出」模式打卡（不驗門市範圍）；若你應該要能在門市打卡，請聯絡管理員確認門市指派。
            </Text>
          </SoftCard>
        )}
      </View>
    </ScrollView>
  );
}

function num(v: any): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? 0));
  return Number.isFinite(n) ? n : 0;
}
function trim(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}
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

function hhmm(v: any): string | null {
  const s = String(v ?? '');
  if (!s || s === 'null') return null;
  return s.length >= 5 ? s.slice(0, 5) : s;
}

const styles = StyleSheet.create({
  big: { fontSize: 52, fontWeight: '800', color: C.text, letterSpacing: -2, lineHeight: 54 },
  sub: { fontSize: 14, color: C.textSecondary, marginLeft: 12, marginBottom: 8, flex: 1 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 9 },
  statusLabel: { fontSize: 14, color: C.textSecondary },
  empty: { fontSize: 13.5, color: C.textSecondary, lineHeight: 21 },
  note: { fontSize: 12, color: C.textMuted, marginTop: 10, lineHeight: 18 },
});
