import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Loading } from '@/components/kit';
import QuickClock from '@/components/QuickClock';
import { useI18n, useT } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 對齊 LIFF 首頁(sme-ops-liff/src/pages/Home.jsx)：漸層個人卡 + 出勤/待辦狀態列
// + 主管功能(簽核中心)+ 彩色 emoji 功能格子。
type Menu = { emoji: string; label: string; route: string; color: string };

const MENUS: Menu[] = [
  // 打卡已移到頂部「快速打卡」卡，不再重複放格子
  { emoji: '💰', label: '查薪水', route: '/salary', color: C.green },
  { emoji: '📋', label: '請假', route: '/form/leave', color: C.blue },
  { emoji: '📅', label: '我的班表', route: '/schedule', color: C.blue },
  { emoji: '🗓️', label: '排休申請', route: '/off-request', color: C.accent },
  { emoji: '🕐', label: '加班申請', route: '/form/overtime', color: C.orange },
  { emoji: '🔧', label: '補打卡', route: '/form/correction', color: C.purple },
  { emoji: '🏖️', label: '假期餘額', route: '/balances', color: C.green },
  { emoji: '🛡️', label: '簽核狀態', route: '/submissions', color: C.purple },
  { emoji: '🧾', label: '報帳', route: '/form/expense', color: C.yellow },
  { emoji: '📁', label: '公司文件', route: '/documents', color: C.blue },
  { emoji: '🎁', label: '我的福利', route: '/benefits', color: C.pink },
];

/** 回傳問候語的翻譯鍵（帶 {name}），顯示時再過 t()。 */
function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? '早安，{name}' : h < 18 ? '午安，{name}' : '晚安，{name}';
}
function hhmm(v: unknown): string | null {
  const s = String(v ?? '');
  if (!s || s === 'null') return null;
  return s.length >= 5 ? s.slice(0, 5) : s;
}

export default function HomeScreen() {
  const api = useApi();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, locale } = useI18n();

  const me = useAsync(() => api.me(), []);
  const today = useAsync(() => api.todayAttendance(), []);
  const subs = useAsync(() => api.mySubmissions(), []);

  const outAt = hhmm(today.data?.clock_out);
  const clockStatus = today.data ? (outAt ? t('已下班') : t('已上班')) : t('尚未打卡');
  const clockColor = today.data ? (outAt ? C.green : C.accent) : C.orange;

  const openCount = useMemo(
    () => (subs.data ?? []).filter((r) => {
      const s = String(r.status ?? '');
      return s.includes('待') || s.includes('簽核中') || s.includes('申請中') || s.includes('處理中'); // i18n-ok 比對後端狀態，不顯示
    }).length,
    [subs.data],
  );

  const name = String(me.data?.name ?? '');
  const avatar = me.data?.avatar_url || me.data?.avatar;
  const dept = String(me.data?.dept ?? '');
  const position = String(me.data?.position ?? '');
  const dateStr = new Date().toLocaleDateString(locale, { month: 'long', day: 'numeric', weekday: 'long' });

  const reloadAll = () => { me.reload(); today.reload(); subs.reload(); };

  if (me.loading) {
    return <View style={[styles.screen, { paddingTop: insets.top + 60 }]}><Loading /></View>;
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: NAV_SPACE, paddingTop: insets.top + 10, paddingHorizontal: 16 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={reloadAll} tintColor={C.accent} />}>

      {/* 個人卡 */}
      <View style={styles.profile}>
        <View style={styles.orb} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          {avatar ? (
            <Image source={{ uri: String(avatar) }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarInitial}>{name.charAt(0) || '?'}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.greet}>{t(greeting(), { name })}</Text>
            <Text style={styles.sub}>{dept}{position ? ` · ${position}` : ''}</Text>
            <Text style={styles.date}>{dateStr}</Text>
          </View>
        </View>

        {/* 快速狀態列 */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
          <StatusBox dot={clockColor} label={t('出勤')} value={clockStatus} valueColor={clockColor} onPress={() => router.push('/clock')} />
          <StatusBox
            dot={openCount > 0 ? C.orange : C.green}
            label={t('我的單')}
            value={openCount > 0 ? t('{n} 件處理中', { n: openCount }) : t('都處理好了')}
            valueColor={openCount > 0 ? C.orange : C.green}
            onPress={() => router.push('/submissions')}
          />
        </View>
      </View>

      {/* 快速打卡（一打開就能打卡） */}
      <QuickClock />

      {/* 功能選單 */}
      <View style={styles.menuHead}>
        <Text style={styles.sectionTitle}>{t('功能選單')}</Text>
        <Text style={styles.menuCount}>{t('{n} 項功能', { n: MENUS.length })}</Text>
      </View>
      <View style={styles.grid}>
        {MENUS.map((m) => <MenuTile key={m.route + m.label} item={m} />)}
      </View>

      {/* 品牌 */}
      <View style={styles.brandFoot}>
        <View style={styles.brandMark}><Text style={styles.brandMarkText}>S</Text></View>
        <Text style={styles.brandText}>SME OPS</Text>
      </View>
    </ScrollView>
  );
}

function StatusBox({ dot, label, value, valueColor, onPress }: { dot: string; label: string; value: string; valueColor: string; onPress?: () => void }) {
  return (
    <Pressable style={styles.statusBox} onPress={onPress}>
      <View style={[styles.statusDot, { backgroundColor: dot }]} />
      <View style={{ flex: 1 }}>
        <Text style={styles.statusLabel}>{label}</Text>
        <Text style={[styles.statusValue, { color: valueColor }]} numberOfLines={1}>{value}</Text>
      </View>
    </Pressable>
  );
}

function MenuTile({ item, manager = false }: { item: Menu; manager?: boolean }) {
  const router = useRouter();
  const t = useT();
  return (
    <View style={styles.cell}>
      <Pressable
        onPress={() => router.push(item.route as never)}
        style={({ pressed }) => [styles.tile, manager && styles.tileManager, { opacity: pressed ? 0.8 : 1 }]}>
        <View style={[styles.tileIcon, { backgroundColor: dimFor(item.color), borderColor: item.color + '40' }]}>
          <Text style={{ fontSize: 23 }}>{item.emoji}</Text>
        </View>
        <Text style={styles.tileLabel}>{t(item.label)}</Text>
      </Pressable>
    </View>
  );
}

function dimFor(c: string): string {
  switch (c) {
    case C.accent: return C.accentDim;
    case C.blue: return C.blueDim;
    case C.purple: return C.purpleDim;
    case C.green: return C.greenDim;
    case C.orange: return C.orangeDim;
    case C.yellow: return C.yellowDim;
    case C.pink: return C.pinkDim;
    default: return C.accentDim;
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },

  profile: {
    borderRadius: 20, padding: 18, marginBottom: 20, overflow: 'hidden',
    backgroundColor: 'rgba(8,145,178,0.06)',
    borderWidth: 1, borderColor: 'rgba(8,145,178,0.18)',
  },
  orb: { position: 'absolute', top: -30, right: -30, width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(8,145,178,0.06)' },
  avatar: { width: 52, height: 52, borderRadius: 26, borderWidth: 2.5, borderColor: 'rgba(8,145,178,0.30)' },
  avatarFallback: { backgroundColor: C.accentDim, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontSize: 22, fontWeight: '800', color: C.accent },
  greet: { fontSize: 18, fontWeight: '800', color: C.text },
  sub: { fontSize: 12, color: C.textMuted, marginTop: 3 },
  date: { fontSize: 11, color: C.textMuted, marginTop: 2 },

  statusBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12,
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.border,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusLabel: { fontSize: 10, color: C.textMuted, fontWeight: '600' },
  statusValue: { fontSize: 13, fontWeight: '700', marginTop: 1 },

  sectionTitle: { fontSize: 15, fontWeight: '800', color: C.text, marginBottom: 12 },
  menuHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  menuCount: { fontSize: 11, color: C.textMuted },

  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5, marginBottom: 8 },
  cell: { width: '25%', padding: 5 },
  tile: {
    alignItems: 'center', gap: 8, paddingVertical: 16, paddingHorizontal: 6, borderRadius: 16,
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.border,
  },
  tileManager: { borderColor: 'rgba(5,150,105,0.30)', borderWidth: 1.5 },
  tileIcon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  tileLabel: { fontSize: 11, fontWeight: '700', color: C.text, textAlign: 'center', letterSpacing: 0.3 },

  brandFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 24, paddingTop: 20, borderTopWidth: 1, borderTopColor: C.border },
  brandMark: { width: 22, height: 22, borderRadius: 7, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { fontSize: 10, fontWeight: '800', color: C.white },
  brandText: { fontSize: 11, color: C.textMuted, fontWeight: '600' },
});
