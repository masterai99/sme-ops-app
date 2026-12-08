import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
// expo-router 58 的 Tabs 自帶 bottom-tabs 實作，型別要用它的，不是 @react-navigation 的
import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { C, Radii } from '@/lib/theme';

// 底部導覽 —— 浮起的黑色膠囊 + 中央凸起的「＋申請」。
// 沿用 Flutter 版定案的設計：膠囊貼底、＋ 鈕突出，內容區一路延伸到螢幕底。

type Item = { name: string; label: string; icon: keyof typeof Ionicons.glyphMap };

const ITEMS: (Item | 'add')[] = [
  { name: 'clock', label: '打卡', icon: 'finger-print-outline' },
  { name: 'index', label: '首頁', icon: 'home-outline' },
  'add',
  { name: 'inbox', label: '通知', icon: 'notifications-outline' },
  { name: 'more', label: '我的', icon: 'person-outline' },
];

// 分頁路由名 → expo-router 路徑。(tabs) group 在網址上是透明的，
// index 就是根 '/'。
const PATHS: Record<string, string> = {
  clock: '/clock',
  index: '/',
  requests: '/requests',
  inbox: '/inbox',
  more: '/more',
};

// 只用得到 state —— expo-router 的 Tabs 傳進來的 props 沒有 navigation
export function FloatingTabBar({ state }: Pick<BottomTabBarProps, 'state'>) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const current = state.routes[state.index].name;

  // 用 expo-router 的 router 導航 —— 自訂 tabBar 的 props 裡 navigation
  // 在 expo-router 下拿不到（是 undefined），用它才穩。
  const go = (name: string) => {
    const path = PATHS[name];
    if (path) router.navigate(path as any);
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.bar}>
        {ITEMS.map((item, i) => {
          if (item === 'add') {
            return <View key="gap" style={{ width: 66 }} />;
          }
          const on = current === item.name;
          return (
            <Pressable
              key={item.name}
              style={styles.item}
              onPress={() => go(item.name)}>
              <Ionicons
                name={item.icon}
                size={21}
                color={on ? C.white : '#8C887C'}
              />
              <Text style={[styles.label, { color: on ? C.white : '#8C887C', fontWeight: on ? '700' : '500' }]}>
                {t(item.label)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* 中央凸起的＋申請 */}
      <Pressable
        style={[styles.addWrap, { bottom: Math.max(insets.bottom, 10) + 22 }]}
        accessibilityLabel={t('申請')}
        onPress={() => go('requests')}>
        <View style={styles.add}>
          <Ionicons name="add" size={30} color={C.accent} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    height: 62,
    width: '100%',
    backgroundColor: C.navBar,
    borderRadius: Radii.pill,
    alignItems: 'center',
    shadowColor: '#17150F',
    shadowOpacity: 0.2,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 10.5 },
  addWrap: { position: 'absolute', alignSelf: 'center' },
  add: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.bg,
    borderWidth: 2.2,
    borderColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#17150F',
    shadowOpacity: 0.15,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 10,
  },
});
