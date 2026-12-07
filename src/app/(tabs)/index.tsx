import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  EmptyState,
  Eyebrow,
  Loading,
  PillButton,
  SectionLabel,
  SoftCard,
  StatusChip,
} from '@/components/kit';
import { Api, Row } from '@/lib/api';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

function hhmm(v: unknown): string | null {
  const s = String(v ?? '');
  if (!s || s === 'null') return null;
  return s.length >= 5 ? s.slice(0, 5) : s;
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 11) return '早安';
  if (h < 18) return '午安';
  return '晚安';
}

// 首頁快捷：點一下直達最常用的頁，省得每次都進「更多」翻。
const QUICK: { label: string; icon: keyof typeof Ionicons.glyphMap; route: string }[] = [
  { label: '薪資袋', icon: 'wallet-outline', route: '/salary' },
  { label: '我的班表', icon: 'calendar-outline', route: '/schedule' },
  { label: '假期額度', icon: 'umbrella-outline', route: '/balances' },
  { label: '出勤紀錄', icon: 'checkbox-outline', route: '/attendance' },
  { label: '申請進度', icon: 'git-commit-outline', route: '/submissions' },
  { label: '公司文件', icon: 'folder-open-outline', route: '/documents' },
];

export default function HomeScreen() {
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
  const subs = useAsync(() => api.mySubmissions(), []);

  const loading = me.loading;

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
    return { value: (quota - used), unit: isPt ? '小時' : '天' };
  }, [ent.data, balances.data]);

  const recent = useMemo(() => (subs.data ?? []).slice(0, 3), [subs.data]);
  const pendingCount = useMemo(
    () => (subs.data ?? []).filter((r) => isOpen(String(r.status ?? ''))).length,
    [subs.data],
  );

  const reloadAll = () => {
    me.reload();
    today.reload();
    sched.reload();
    ent.reload();
    balances.reload();
    subs.reload();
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
          <View style={{ flex: 1 }}>
            <Text style={styles.date}>{dateLabel()}</Text>
            <Text style={styles.greet}>{greeting()}，{name}</Text>
          </View>
          <View style={styles.statusPill}>
            <View style={[styles.dot, { backgroundColor: inAt && !done ? C.accent : C.textMuted }]} />
            <Text style={styles.statusText}>{inAt ? (done ? '已下班' : '上班中') : '未上班'}</Text>
          </View>
        </View>

        {/* 今日打卡卡 —— 點整張卡進打卡頁 */}
        <SoftCard colors={C.greenCard} onPress={() => router.push('/clock')}>
          <Eyebrow color={C.accent}>今日打卡{todayShift ? `　·　班表 ${todayShift}` : ''}</Eyebrow>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 12 }}>
            <Text style={styles.clock}>{inAt ?? '—'}</Text>
            <Text style={styles.clockSub}>
              {inAt ? (done ? `下班 ${outAt}` : '已上班 · 尚未打下班卡') : '尚未打卡'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <View style={{ flex: 1 }}>
              <PillButton label={inAt ? (done ? '今日完成' : '去打下班卡') : '去打卡'} expand onPress={() => router.push('/clock')} />
            </View>
          </View>
        </SoftCard>

        {/* 兩格小數據 */}
        <View style={{ flexDirection: 'row', gap: 13, marginTop: 2 }}>
          <Mini
            label="今天班表"
            value={todayShift ? todayShift.split(' – ')[0] : '休'}
            sub={todayShift ? `至 ${todayShift.split(' – ')[1]}` : '沒有排班'}
            onPress={() => router.push('/schedule')}
          />
          <Mini
            label="特休剩餘"
            value={annualRemain ? trim(annualRemain.value) : '—'}
            sub={annualRemain ? annualRemain.unit : '尚無資料'}
            onPress={() => router.push('/balances')}
          />
        </View>

        {/* 快捷功能 */}
        <SectionLabel>快捷</SectionLabel>
        <View style={styles.quickWrap}>
          {QUICK.map((q) => (
            <Pressable key={q.route + q.label} style={styles.quickTile} onPress={() => router.push(q.route as never)}>
              <View style={styles.quickIcon}>
                <Ionicons name={q.icon} size={22} color={C.accent} />
              </View>
              <Text style={styles.quickLabel}>{q.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* 最近申請 */}
        {recent.length ? (
          <>
            <View style={styles.recentHead}>
              <SectionLabel>最近申請{pendingCount ? ` · ${pendingCount} 件處理中` : ''}</SectionLabel>
              <Pressable onPress={() => router.push('/submissions')} hitSlop={8}>
                <Text style={styles.moreLink}>全部</Text>
              </Pressable>
            </View>
            <SoftCard colors={C.plainCard}>
              {recent.map((r, i) => (
                <Pressable key={`${r._type}-${r.id}-${i}`} onPress={() => router.push('/submissions')}>
                  <View style={styles.subRow}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.subTitle} numberOfLines={1}>{String(r._label ?? '申請')}</Text>
                      <Text style={styles.subWhen}>{whenLabel(r)}</Text>
                    </View>
                    <StatusChip label={statusText(r)} color={statusColor(String(r.status ?? ''))} />
                  </View>
                  {i < recent.length - 1 ? <View style={styles.divider} /> : null}
                </Pressable>
              ))}
            </SoftCard>
          </>
        ) : null}

        {me.error ? (
          <EmptyState title="讀取失敗" hint={String(me.error)} />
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

function isOpen(s: string): boolean {
  return s.includes('待') || s.includes('簽核中') || s.includes('申請中') || s.includes('處理中');
}
function statusText(r: Row): string {
  const s = String(r.status ?? '').trim();
  return s || '處理中';
}
function statusColor(s: string): string {
  if (s.includes('核准') || s.includes('通過') || s.includes('完成')) return C.accent;
  if (s.includes('退回') || s.includes('駁回')) return C.danger;
  return C.warning;
}
function whenLabel(r: Row): string {
  const t = r.created_at ?? r.start_date ?? r.date ?? r.effective_date;
  const s = String(t ?? '');
  if (s.length >= 10) return s.slice(5, 10).replace('-', '/');
  return '';
}

function trim(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

function dateLabel(): string {
  const d = new Date();
  const wk = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日　星期${wk}`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 18 },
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

  quickWrap: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  quickTile: { width: '33.333%', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 6 },
  quickIcon: {
    width: 56, height: 56, borderRadius: 18,
    backgroundColor: C.accentDim,
    alignItems: 'center', justifyContent: 'center',
  },
  quickLabel: { fontSize: 12.5, color: C.textSecondary, marginTop: 8, fontWeight: '600' },

  recentHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  moreLink: { fontSize: 13, fontWeight: '600', color: C.accent },
  subRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11 },
  subTitle: { fontSize: 15, fontWeight: '600', color: C.text },
  subWhen: { fontSize: 12, color: C.textMuted, marginTop: 3 },
  divider: { height: 1, backgroundColor: C.border },
});
