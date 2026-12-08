import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, Radii } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 底部導覽 —— 四塊分頁 + 中央凸起的「簽核中心」。
// 簽核中心只給主管(super_admin/admin/manager);員工看到的就是乾淨四塊、沒有中央鈕。

type Item = { name: string; label: string; icon: keyof typeof Ionicons.glyphMap };

const INACTIVE = '#64748B';

// index=首頁, clock=出勤, inbox=通知, more=我的
const LEFT: Item[] = [
  { name: 'index', label: '首頁', icon: 'home-outline' },
  { name: 'clock', label: '出勤', icon: 'finger-print-outline' },
];
const RIGHT: Item[] = [
  { name: 'inbox', label: '通知', icon: 'notifications-outline' },
  { name: 'more', label: '我的', icon: 'person-outline' },
];

const PATHS: Record<string, string> = {
  index: '/',
  clock: '/clock',
  inbox: '/inbox',
  more: '/more',
  approve: '/approve',
};

// 只用到 state.index / state.routes[].name；expo-router 與 react-navigation 的 state
// 型別不完全相容，故用最小結構型別，避免被兩套 lib 的型別差異卡住。
type TabBarState = { index: number; routes: { name: string }[] };

export function FloatingTabBar({ state }: { state: TabBarState }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const api = useApi();
  const me = useAsync(() => api.me(), []);
  const current = state.routes[state.index].name;

  const isManager = ['super_admin', 'admin', 'manager'].includes(String(me.data?.role ?? ''));

  // expo-router 自訂 tabBar 的 navigation prop 拿不到，用 router 最穩。
  const go = (name: string) => {
    const path = PATHS[name];
    if (path) router.navigate(path as never);
  };

  const Tab = ({ item }: { item: Item }) => {
    const on = current === item.name;
    return (
      <Pressable style={styles.item} onPress={() => go(item.name)}>
        <Ionicons name={item.icon} size={21} color={on ? C.accent : INACTIVE} />
        <Text style={[styles.label, { color: on ? C.accent : INACTIVE, fontWeight: on ? '700' : '500' }]}>
          {t(item.label)}
        </Text>
      </Pressable>
    );
  };

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.bar}>
        {LEFT.map((item) => <Tab key={item.name} item={item} />)}
        {isManager ? <View style={{ width: 66 }} /> : null}
        {RIGHT.map((item) => <Tab key={item.name} item={item} />)}
      </View>

      {/* 中央凸起的簽核中心 —— 只有主管看得到。加「簽核」字,不然光一顆盾牌看不懂 */}
      {isManager ? (
        <Pressable
          style={[styles.addWrap, { bottom: Math.max(insets.bottom, 10) + 20 }]}
          accessibilityLabel={t('簽核')}
          onPress={() => go('approve')}>
          <View style={[styles.add, current === 'approve' && { borderColor: C.green }]}>
            <Ionicons name="shield-checkmark" size={24} color={C.accent} />
          </View>
          <Text style={[styles.addLabel, { color: current === 'approve' ? C.accent : INACTIVE }]}>{t('簽核')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, alignItems: 'center' },
  bar: {
    flexDirection: 'row', height: 62, width: '100%',
    backgroundColor: C.navBar, borderRadius: Radii.pill, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(148,163,184,0.12)',
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 22, shadowOffset: { width: 0, height: 8 }, elevation: 12,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 10.5 },
  addWrap: { position: 'absolute', alignSelf: 'center', alignItems: 'center' },
  add: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: C.bg2, borderWidth: 2.2, borderColor: C.accent,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: C.accent, shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 10,
  },
  addLabel: { fontSize: 10.5, fontWeight: '700', marginTop: 3 },
});
