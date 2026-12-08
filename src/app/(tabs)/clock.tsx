import * as Location from 'expo-location';
import { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Eyebrow, InfoRow, Loading, PageHeader, PillButton, SoftCard, StatusChip } from '@/components/kit';
import { useI18n } from '@/i18n';
import { trackEvent } from '@/lib/analytics';
import { Api } from '@/lib/api';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

type Fix = { lat: number; lng: number; accuracy: number } | null;
type LocResult = { state: 'denied' | 'fail' } | { state: 'ok'; fix: NonNullable<Fix> };

/** 要定位權限並取一次座標。不碰畫面狀態，結果交給呼叫端套用。 */
async function readLocation(): Promise<LocResult> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return { state: 'denied' };
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    return {
      state: 'ok',
      fix: { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy ?? 9999 },
    };
  } catch {
    return { state: 'fail' };
  }
}

// 打卡。範圍判定在後端 —— 這裡只負責取座標、顯示最近門市與距離
// （讓人按下去之前心裡有底），結果由後端回。
export default function ClockScreen() {
  const { t, tOr, monthDayLabel, weekdayLong } = useI18n();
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
  const [locState, setLocState] = useState<'getting' | 'denied' | 'ok' | 'fail'>('getting');
  const [busy, setBusy] = useState(false);
  const [outing, setOuting] = useState(false);

  const applyLocation = (r: LocResult) => {
    if (r.state === 'ok') setFix(r.fix);
    setLocState(r.state);
  };

  // 重新定位鈕：先顯示「定位中」再抓
  const getLocation = () => {
    setLocState('getting');
    readLocation().then(applyLocation);
  };

  // 進頁面自動定位一次（初始狀態就是 getting，effect 裡不同步 setState）
  useEffect(() => {
    let alive = true;
    readLocation().then((r) => {
      if (alive) applyLocation(r);
    });
    return () => {
      alive = false;
    };
  }, []);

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
      // 後端給的原因、提醒多半是中文 —— 查得到就翻，查不到原樣顯示
      const reasons = (r.reasons ?? []).map((x: string) => t(String(x))).join('\n');
      if (r.kind === 'ok') {
        const lines = [
          r.locationName ? t('地點：{name}', { name: r.locationName }) : '',
          r.reminder ? t(String(r.reminder)) : '',
        ].filter(Boolean);
        trackEvent(action, { mode: outing ? 'outing' : 'normal', weak_gps: force });
        Alert.alert(t(action === 'clock_in' ? '上班打卡成功' : '下班打卡成功'), lines.join('\n') || undefined);
        today.reload();
      } else if (r.kind === 'weakGps') {
        Alert.alert(t('GPS 定位不穩定'), [reasons || tOr(r.message), t('仍要打卡的話，位置僅供參考，打卡時間會照樣記錄。')].filter(Boolean).join('\n\n'), [
          { text: t('取消'), style: 'cancel' },
          { text: t('仍要打卡'), onPress: () => punch(true) },
        ]);
      } else if (r.kind === 'outOfRange') {
        const stores = (r.authorizedStores ?? []).join(t('、'));
        Alert.alert(t('不在門市範圍內'), [reasons, stores ? t('你被授權的門市：{stores}', { stores }) : ''].filter(Boolean).join('\n\n'));
      } else {
        Alert.alert(t('打卡未完成'), tOr(r.message, t('打卡未完成，請再試一次')));
      }
    } finally {
      setBusy(false);
    }
  };

  if (me.loading) return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: 80 }}><Loading /></View>;

  const now = new Date();
  const hasStores = (stores.data?.length ?? 0) > 0;
  const hrs = today.data?.total_hours != null ? num(today.data.total_hours) : null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <PageHeader
        eyebrow={todayShift ? t('今天班表 {shift}', { shift: todayShift }) : `${monthDayLabel(now.getMonth() + 1, now.getDate())}　${weekdayLong(now.getDay())}`}
        title={t('打卡')}
      />
      <View style={{ paddingHorizontal: 18 }}>
        {/* 狀態卡：大時間 + 動作 */}
        <SoftCard colors={done ? C.plainCard : C.greenCard}>
          <Eyebrow color={done ? C.textMuted : C.accent}>{t('今日打卡')}</Eyebrow>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 12 }}>
            <Text style={styles.big}>{inAt ?? '—'}</Text>
            <Text style={styles.sub}>{!inAt ? t('尚未上班') : done ? t('下班 {time}', { time: outAt }) : t('已上班　·　尚未打下班卡')}</Text>
          </View>
          {action ? (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <PillButton label={t(outing ? (action === 'clock_in' ? '外出上班' : '外出下班') : (action === 'clock_in' ? '上班打卡' : '下班打卡'))} expand busy={busy} onPress={() => punch(false)} />
              </View>
              <PillButton label={outing ? t('外出') + ' ✓' : t('外出')} primary={false} onPress={() => setOuting(!outing)} />
            </View>
          ) : (
            <View style={{ marginTop: 16 }}><StatusChip label={t('今日已完成')} color={C.accent} /></View>
          )}
        </SoftCard>

        {/* 今日紀錄：上班/下班/工時/狀態（你反映資訊太少，補這一塊）*/}
        <SoftCard colors={C.plainCard}>
          <Eyebrow>{t('今日紀錄')}</Eyebrow>
          <View style={{ height: 10 }} />
          {today.data ? (
            <>
              <InfoRow label={t('上班打卡')} value={inAt ?? '—'} />
              <InfoRow label={t('下班打卡')} value={outAt ?? '—'} />
              <InfoRow label={t('工時')} value={hrs != null && hrs > 0 ? t('{n} 小時', { n: trim(hrs) }) : '—'} />
              <View style={styles.statusRow}>
                <Text style={styles.statusLabel}>{t('狀態')}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6, flexShrink: 1, marginLeft: 12 }}>
                  {String(today.data.clock_in_mode) === 'outing' ? <StatusChip label={t('外出')} color={C.info} /> : null}
                  <StatusChip label={tOr(today.data.status, t('正常'))} color={statusColor(String(today.data.status || ''))} />
                </View>
              </View>
            </>
          ) : (
            <Text style={styles.empty}>
              {todayShift ? t('今天還沒有打卡紀錄。班表 {shift}。', { shift: todayShift }) : t('今天還沒有打卡紀錄。')}
            </Text>
          )}
        </SoftCard>

        {/* 定位：有綁門市才顯示範圍比對；沒綁就講清楚、不擺一排紅字 */}
        {hasStores ? (
          <SoftCard colors={C.plainCard}>
            <Eyebrow>{t('目前位置')}</Eyebrow>
            <View style={{ height: 10 }} />
            {locState === 'getting' ? <InfoRow label={t('定位中…')} value="" />
              : locState === 'denied' ? <InfoRow label={t('定位權限')} value={t('未允許，請到系統設定開啟')} />
              : locState === 'fail' ? <InfoRow label={t('定位')} value={t('取得失敗，請重試')} />
              : (
                <>
                  {nearest ? (
                    <>
                      <InfoRow label={t('最近門市')} value={nearest.name || '—'} />
                      <InfoRow label={t('距離')} value={t('{d} 公尺（允許 {r}m）', { d: nearest.dist, r: nearest.radius })} />
                    </>
                  ) : <InfoRow label={t('門市座標')} value={t('未設定，改用門市網路判定')} />}
                  {fix && fix.accuracy > 0 ? <InfoRow label={t('GPS 精度')} value={t('{n} 公尺', { n: Math.round(fix.accuracy) })} /> : null}
                </>
              )}
            <View style={{ height: 8 }} />
            <PillButton label={t('重新定位')} primary={false} onPress={getLocation} />
            <Text style={styles.note}>{t('須在門市 GPS 範圍或門市網路內才打得成功；在門市 Wi-Fi 下，GPS 不過系統會改用網路位置判定。')}</Text>
          </SoftCard>
        ) : (
          <SoftCard colors={C.plainCard}>
            <Eyebrow>{t('打卡方式')}</Eyebrow>
            <View style={{ height: 8 }} />
            <Text style={styles.empty}>
              {t('你目前沒有綁定打卡門市（總部／職務多半如此）。若店方請你支援門市，可用上方「外出」模式打卡，不驗門市範圍。')}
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
// 後端狀態一律是中文，這裡拿原文比對（顯示時才翻）
function statusColor(s: string): string {
  if (s === '遲到' || s === '早退') return C.warning;
  if (s === '曠職' || s.includes('異常')) return C.danger;
  if (s === '外出' || s === '正常' || s === '') return C.accent;
  return C.textSecondary;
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
