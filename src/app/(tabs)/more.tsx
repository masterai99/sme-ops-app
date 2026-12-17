import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PageHeader } from '@/components/kit';
import { useT } from '@/i18n';
import { useApi, useIdentity } from '@/lib/identity';
import { C, NAV_SPACE, Radii } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

type Entry = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  route?: string;
  code?: string; // 需要的權限碼
  ready?: boolean;
};

type Section = { title: string; items: Entry[] };

// 只有人資的東西。費用報銷/門市稽核/維修/調撥/收款/預購不搬進來，
// CRM/POS/庫存…留電腦版。一個畫面、權限驅動，不是每角色一套。
const CATALOG: Section[] = [
  {
    title: '我的',
    items: [
      { label: '薪資袋', icon: 'wallet-outline', route: '/salary', ready: true },
      { label: '出勤紀錄', icon: 'checkbox-outline', route: '/attendance', ready: true },
      { label: '假期額度', icon: 'umbrella-outline', route: '/balances', ready: true },
      { label: '補休餘額', icon: 'hourglass-outline', route: '/balances', ready: true },
      { label: '我的申請進度', icon: 'git-commit-outline', route: '/submissions', ready: true },
      { label: '我的福利', icon: 'gift-outline', route: '/benefits', ready: true },
    ],
  },
  {
    title: '排班',
    items: [
      { label: '我的班表', icon: 'calendar-outline', route: '/schedule', ready: true },
      { label: '待認領代班', icon: 'swap-horizontal-outline', route: '/cover', ready: true },
      { label: '打卡異常', icon: 'alert-circle-outline', route: '/attendance-issues', ready: true },
    ],
  },
  {
    title: '學習與文件',
    items: [
      { label: '公司文件', icon: 'folder-open-outline', route: '/documents', ready: true },
      { label: '教育訓練', icon: 'school-outline', route: '/training', ready: true },
    ],
  },
  {
    title: '主管',
    items: [
      { label: '團隊出勤', icon: 'people-outline', code: 'nav.dashboard' },
      { label: '排班管理', icon: 'create-outline', code: 'nav.schedule.basic' },
      { label: '人事管理', icon: 'id-card-outline', code: 'nav.hr' },
      { label: '員工資料', icon: 'person-outline', code: 'nav.org.employees', route: '/employees', ready: true },
      { label: '招募', icon: 'person-add-outline', code: 'nav.talent' },
    ],
  },
];

const PERM_CODES = ['nav.dashboard', 'nav.schedule.basic', 'nav.hr', 'nav.org.employees', 'nav.talent'];

export default function MoreScreen() {
  const t = useT();
  const api = useApi();
  const me = useAsync(() => api.me(), []);
  const perms = useAsync(() => api.permissions(PERM_CODES), []);

  const has = (code?: string) => !code || (perms.data?.has(code) ?? false);

  const router = useRouter();
  const { signOut } = useIdentity();
  const [deleting, setDeleting] = useState(false);

  // 刪除帳號 = 封存 LINE 綁定（Apple 5.1.1(v)／Google Play 要求 App 內可刪帳號）
  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await api.archiveMyAccount();
      Alert.alert(t('帳號已刪除'), t('這個 LINE 帳號已無法再登入。如需恢復，請聯絡人資。'), [
        { text: t('確定'), onPress: () => { signOut(); } },
      ]);
    } catch {
      Alert.alert(t('刪除失敗，請稍後再試'));
    } finally {
      setDeleting(false);
    }
  };
  const confirmDelete = () => {
    Alert.alert(
      t('刪除帳號？'),
      t('刪除後，這個 LINE 帳號將無法再登入 App，也不能自行重新綁定。依勞動法規，公司仍會保留你的人事、出勤與薪資紀錄。如需恢復，請聯絡人資。'),
      [
        { text: t('取消'), style: 'cancel' },
        { text: t('刪除帳號'), style: 'destructive', onPress: deleteAccount },
      ],
    );
  };

  const confirmLogout = () => {
    Alert.alert(t('登出'), t('登出後要重新用 LINE 登入才能使用。'), [
      { text: t('取消'), style: 'cancel' },
      { text: t('登出'), style: 'destructive', onPress: () => { signOut(); } },
    ]);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <PageHeader eyebrow={t('你有權限的功能')} title={(me.data?.name as string) ?? t('我的')} />
      <View style={{ paddingHorizontal: 18 }}>
        {CATALOG.map((sec) => {
          // 還沒做好的功能不顯示 —— 「施工中」格子送審會被當成未完成的 App（Apple 2.1）
          const visible = sec.items.filter((e) => has(e.code) && e.ready && e.route);
          if (!visible.length) return null;
          return (
            <View key={sec.title}>
              <Text style={styles.section}>{t(sec.title)}</Text>
              <View style={styles.grid}>
                {visible.map((e) => (
                  <Tile key={e.label} entry={e} />
                ))}
              </View>
            </View>
          );
        })}

        <Pressable style={styles.logout} onPress={confirmLogout}>
          <Ionicons name="log-out-outline" size={20} color={C.danger} />
          <Text style={styles.logoutText}>{t('登出')}</Text>
        </Pressable>

        <Pressable style={styles.delete} onPress={() => router.push('/privacy')}>
          <Text style={styles.deleteText}>{t('隱私權政策')}</Text>
        </Pressable>
        <Pressable style={styles.delete} onPress={() => WebBrowser.openBrowserAsync('https://01hr.findyourlight.tw/terms.html')}>
          <Text style={styles.deleteText}>{t('使用條款')}</Text>
        </Pressable>
        <Pressable style={styles.delete} onPress={confirmDelete} disabled={deleting}>
          <Text style={styles.deleteText}>{deleting ? t('刪除中…') : t('刪除帳號')}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function Tile({ entry }: { entry: Entry }) {
  const t = useT();
  const router = useRouter();
  const ready = !!entry.ready && !!entry.route;
  return (
    <Pressable
      style={({ pressed }) => [styles.tile, { opacity: pressed && ready ? 0.85 : 1 }]}
      onPress={() => ready && router.push(entry.route as any)}>
      <View style={[styles.tileIcon, { backgroundColor: ready ? C.accentDim : C.surfaceAlt }]}>
        <Ionicons name={entry.icon} size={22} color={ready ? C.accent : C.textMuted} />
      </View>
      <Text style={[styles.tileLabel, { color: ready ? C.text : C.textSecondary }]}>{t(entry.label)}</Text>
      {!ready && <Text style={styles.soon}>{t('施工中')}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 13, fontWeight: '700', color: C.textMuted, marginTop: 18, marginBottom: 10, letterSpacing: 0.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    width: '47.5%',
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: Radii.lg,
    padding: 16,
    minHeight: 108,
    justifyContent: 'space-between',
  },
  tileIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontSize: 16, fontWeight: '700', marginTop: 14 },
  soon: { position: 'absolute', top: 14, right: 14, fontSize: 10.5, fontWeight: '700', color: C.textMuted },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 28, paddingVertical: 14, borderRadius: Radii.lg, borderWidth: 1, borderColor: C.dangerDim, backgroundColor: C.dangerDim },
  logoutText: { fontSize: 15, fontWeight: '700', color: C.danger },
  delete: { alignItems: 'center', marginTop: 14, paddingVertical: 10 },
  deleteText: { fontSize: 13, color: C.textMuted, textDecorationLine: 'underline' },
});
