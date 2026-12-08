import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  EmptyState,
  Eyebrow,
  Loading,
  PillButton,
  SoftCard,
} from '@/components/kit';
import { LangIconButton } from '@/components/lang-picker';
import { useI18n } from '@/i18n';
import { Api } from '@/lib/api';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

function hhmm(v: unknown): string | null {
  const s = String(v ?? '');
  if (!s || s === 'null') return null;
  return s.length >= 5 ? s.slice(0, 5) : s;
}

/** 問候語：[沒名字, 帶名字]（中文原文，顯示時才翻）。 */
function greeting(): [string, string] {
  const h = new Date().getHours();
  if (h < 11) return ['早安', '早安，{name}'];
  if (h < 18) return ['午安', '午安，{name}'];
  return ['晚安', '晚安，{name}'];
}

function errText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export default function HomeScreen() {
  const { t, monthDayLabel, weekdayLong } = useI18n();
  const api = useApi();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const me = useAsync(() => api.me(), []);
  const today = useAsync(() => api.todayAttendance(), []);
  const sched = useAsync(() => {
    const now = new Date();
    return api.scheduleMonth(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  }, []);
  const ent = useAsync(() => api.annualEntitlement(), []);
  const balances = useAsync(() => api.leaveBalances(), []);

  const loading = me.loading;
  const now = new Date();

  const name = (me.data?.name as string) ?? '';
  const inAt = hhmm(today.data?.clock_in);
  const outAt = hhmm(today.data?.clock_out);
  const done = !!inAt && !!outAt;

  // 今天的班別
  const todayShift = useMemo(() => {
    const d = Api.workDay();
    const row = (sched.data ?? []).find((r) => String(r.sched_date) === d);
    const s = hhmm(row?.start_time);
    const e = hhmm(row?.end_time);
    return s && e ? `${s} – ${e}` : null;
  }, [sched.data]);

  // 特休剩餘：§38 額度 − leave_balances 的 annual used
  const annualRemain = useMemo(() => {
    if (!ent.data || ent.data.ok === false) return null;
    const isPt = ent.data.is_pt === true;
    const quota = Number(ent.data[isPt ? 'pt_hours' : 'ft_days'] ?? 0);
    const annual = (balances.data ?? []).find((b) => String(b.leave_type) === 'annual');
    const used = Number(annual?.used_days ?? 0);
    return { value: (quota - used), unit: isPt ? '小時' : '天' }; // 單位是中文原文，顯示時才翻
  }, [ent.data, balances.data]);

  const reloadAll = () => {
    me.reload();
    today.reload();
    sched.reload();
    ent.reload();
    balances.reload();
  };

  if (loading) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 40 }]}>
        <Loading />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: NAV_SPACE }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={reloadAll} tintColor={C.accent} />}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 18 }}>
        {/* 問候 + 上班狀態 */}
        <View style={styles.headerRow}>
          {/* 右上角留給語言鈕，上班狀態移到問候語下方 */}
          <View style={{ flex: 1 }}>
            <Text style={styles.date}>{`${monthDayLabel(now.getMonth() + 1, now.getDate())}　${weekdayLong(now.getDay())}`}</Text>
            <Text style={styles.greet}>{name ? t(greeting()[1], { name }) : t(greeting()[0])}</Text>
            <View style={[styles.statusPill, { alignSelf: 'flex-start', marginTop: 10 }]}>
              <View style={[styles.dot, { backgroundColor: inAt && !done ? C.accent : C.textMuted }]} />
              <Text style={styles.statusText}>{t(inAt ? (done ? '已下班' : '上班中') : '尚未上班')}</Text>
            </View>
          </View>
          <LangIconButton />
        </View>

        {/* 今日打卡卡 */}
        <SoftCard colors={C.greenCard} onPress={() => {}}>
          <Eyebrow color={C.accent}>
            {t('今日打卡')}
            {todayShift ? '　·　' + t('班表 {shift}', { shift: todayShift }) : ''}
          </Eyebrow>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 12 }}>
            <Text style={styles.clock}>{inAt ?? '—'}</Text>
            <Text style={styles.clockSub}>
              {inAt ? (done ? t('下班 {time}', { time: outAt }) : t('已上班　·　尚未打下班卡')) : t('今天還沒打卡')}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <View style={{ flex: 1 }}>
              <PillButton label={t(inAt ? (done ? '今日完成' : '下班打卡') : '上班打卡')} expand onPress={() => {}} />
            </View>
            <PillButton label={t('外出')} primary={false} onPress={() => {}} />
          </View>
        </SoftCard>

        {/* 兩格小數據 */}
        <View style={{ flexDirection: 'row', gap: 13, marginTop: 2 }}>
          <Mini
            label={t('今天班表')}
            value={todayShift ? todayShift.split(' – ')[0] : t('休')}
            sub={todayShift ? t('至 {time}', { time: todayShift.split(' – ')[1] }) : t('沒有排班')}
            onPress={() => router.push('/schedule')}
          />
          <Mini
            label={t('特休剩餘')}
            value={annualRemain ? trim(annualRemain.value) : '—'}
            sub={t(annualRemain ? annualRemain.unit : '尚無資料')}
            onPress={() => router.push('/balances')}
          />
        </View>

        {me.error ? (
          <EmptyState title={t('讀取失敗')} hint={t(errText(me.error))} />
        ) : null}
      </View>
    </ScrollView>
  );
}

function Mini({ label, value, sub, onPress }: { label: string; value: string; sub: string; onPress?: () => void }) {
  return (
    <View style={{ flex: 1 }}>
      <SoftCard colors={C.plainCard} onPress={onPress}>
        <Text style={styles.miniLabel}>{label}</Text>
        <Text style={styles.miniValue}>{value}</Text>
        <Text style={styles.miniSub}>{sub}</Text>
      </SoftCard>
    </View>
  );
}

function trim(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}


const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 18 },
  date: { fontSize: 13, color: C.textMuted },
  greet: { fontSize: 28, fontWeight: '700', color: C.text, letterSpacing: -0.5, marginTop: 4 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 4,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, fontWeight: '600', color: C.text },
  clock: { fontSize: 52, fontWeight: '800', color: C.text, letterSpacing: -2, lineHeight: 54 },
  clockSub: { fontSize: 14, color: C.textSecondary, marginLeft: 12, marginBottom: 8, flex: 1 },
  miniLabel: { fontSize: 12.5, fontWeight: '700', color: C.textMuted },
  miniValue: { fontSize: 25, fontWeight: '700', color: C.text, letterSpacing: -0.8, marginTop: 12, lineHeight: 26 },
  miniSub: { fontSize: 11.5, color: C.textMuted, marginTop: 5 },
});
