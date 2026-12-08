import * as Location from 'expo-location';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';

import { useI18n } from '@/i18n';

import { trackEvent } from './analytics';
import { Api } from './api';
import { useApi } from './identity';
import { useAsync } from './useAsync';

// 打卡引擎 —— 取座標、算最近門市與距離、判範圍、送打卡。
// 抽成 hook 讓「打卡頁」和「首頁快速打卡卡」共用同一套邏輯，不各寫一份。
export type Fix = { lat: number; lng: number; accuracy: number } | null;
export type LocState = 'idle' | 'getting' | 'denied' | 'ok' | 'fail';

export function hhmm(v: unknown): string | null {
  const s = String(v ?? '');
  if (!s || s === 'null') return null;
  return s.length >= 5 ? s.slice(0, 5) : s;
}

export function useClock() {
  const api = useApi();
  const { t, tOr } = useI18n();
  const me = useAsync(() => api.me(), []);
  const empId = (me.data?.id as number) ?? undefined;
  const empName = (me.data?.name as string) ?? undefined;

  const stores = useAsync(() => (empId ? api.clockStores(empId) : Promise.resolve([])), [empId]);
  const today = useAsync(() => api.todayAttendance(), []);

  const [time, setTime] = useState(new Date());
  const [fix, setFix] = useState<Fix>(null);
  const [locState, setLocState] = useState<LocState>('idle');
  const [busy, setBusy] = useState(false);
  const [outing, setOuting] = useState(false);

  // 秒針（對齊 LIFF 置中大時鐘）
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const getLocation = useCallback(async () => {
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
  }, []);

  // 進頁面自動定位一次 —— 取定位本來就會更新狀態，非 cascading render
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { getLocation(); }, [getLocation]);

  // 最近門市（純顯示＋範圍判定）；門市沒設座標時 hasCoords=false，不擋範圍
  const nearest = useMemo(() => {
    const list = stores.data ?? [];
    if (!list.length) return null;
    if (!fix) {
      const s0 = list[0];
      return { name: String(s0.name ?? ''), dist: 0, radius: Number(s0.clock_radius ?? 150), hasCoords: false };
    }
    let best: { name: string; dist: number; radius: number; hasCoords: boolean } | null = null;
    for (const s of list) {
      const lat = Number(s.lat), lng = Number(s.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      const d = Math.round(Api.distanceMeters(fix.lat, fix.lng, lat, lng));
      if (!best || d < best.dist) best = { name: String(s.name ?? ''), dist: d, radius: Number(s.clock_radius ?? 150), hasCoords: true };
    }
    if (!best) {
      const s0 = list[0];
      best = { name: String(s0.name ?? ''), dist: 0, radius: Number(s0.clock_radius ?? 150), hasCoords: false };
    }
    return best;
  }, [fix, stores.data]);

  const inAt = hhmm(today.data?.clock_in);
  const outAt = hhmm(today.data?.clock_out);
  const done = !!inAt && !!outAt;
  const action: 'clock_in' | 'clock_out' | null = !inAt ? 'clock_in' : !outAt ? 'clock_out' : null;

  const hasStores = (stores.data?.length ?? 0) > 0;
  const isInRange = nearest?.hasCoords ? nearest.dist <= nearest.radius : true;
  // 範圍判定只在前端給提示；最終由後端決定。外出、無門市、無座標、在範圍內都可按。
  const canPunch = outing || !hasStores || !nearest || !nearest.hasCoords || isInRange;

  const punch = useCallback(async (force = false) => {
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
        trackEvent(action, { mode: outing ? 'outing' : 'normal', weak_gps: force });
        const recorded = action === 'clock_in' ? t('上班已記錄') : t('下班已記錄');
        const where = r.locationName ? `\n${t('地點：{name}', { name: r.locationName })}` : '';
        const note = r.reminder ? `\n${tOr(r.reminder)}` : '';
        Alert.alert(t('打卡成功'), recorded + where + note);
        today.reload();
      } else if (r.kind === 'weakGps') {
        const why = (r.reasons ?? []).map((x: unknown) => tOr(x)).join('\n') || tOr(r.message);
        Alert.alert(t('GPS 精度不足'), `${why}\n\n${t('確認要用目前位置補送嗎？時間照樣算數。')}`, [
          { text: t('取消'), style: 'cancel' },
          { text: t('仍要打卡'), onPress: () => punch(true) },
        ]);
      } else if (r.kind === 'outOfRange') {
        const why = (r.reasons ?? []).map((x: unknown) => tOr(x)).join('\n');
        const stores = (r.authorizedStores ?? []).join(t('、'));
        Alert.alert(t('不在門市範圍內'), `${why}\n\n${t('你被授權的門市：{stores}', { stores })}`);
      } else {
        Alert.alert(t('打卡失敗'), r.message != null ? tOr(r.message) : t('請稍後再試'));
      }
    } finally {
      setBusy(false);
    }
  }, [api, action, busy, empName, fix, outing, today, t, tOr]);

  return {
    me, stores, today, hasStores,
    time, fix, locState, getLocation,
    nearest, isInRange, canPunch,
    inAt, outAt, done, action,
    busy, outing, setOuting, punch,
  };
}
