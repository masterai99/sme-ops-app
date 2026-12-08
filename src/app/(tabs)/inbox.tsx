import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyState, Loading, PageHeader, SectionLabel } from '@/components/kit';
import { type I18n, useT } from '@/i18n';
import { Row } from '@/lib/api';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 通知 —— 原本只走 LINE 付費卡的員工通知，現在同步落地在這（免費）。
// 來源：app_notifications（hr-notify 推播時一併寫入）。點一則 → 標已讀 + 跳到相關頁。
export default function InboxScreen() {
  const t = useT();
  const api = useApi();
  const router = useRouter();
  const notes = useAsync(() => api.notifications(80), []);
  const [marking, setMarking] = useState(false);

  const list = notes.data ?? [];
  const unread = list.filter((n) => !n.read_at).length;

  const open = async (n: Row) => {
    if (!n.read_at) {
      try { await api.markNotificationRead(Number(n.id)); notes.reload(); } catch { /* 標不到不影響跳頁 */ }
    }
    const r = String(n.route ?? '');
    if (r) router.push(r as never);
  };

  const markAll = async () => {
    if (marking || unread === 0) return;
    setMarking(true);
    try { await api.markNotificationRead(); notes.reload(); } finally { setMarking(false); }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ paddingBottom: NAV_SPACE }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => notes.reload()} tintColor={C.accent} />}>
      <PageHeader eyebrow={unread > 0 ? t('{n} 則未讀', { n: unread }) : t('LINE 收到的通知都會落在這')} title={t('通知')} />

      <View style={{ paddingHorizontal: 18 }}>
        {unread > 0 ? (
          <View style={styles.head}>
            <SectionLabel>{t('最新通知')}</SectionLabel>
            <Pressable onPress={markAll} hitSlop={8}>
              <Text style={styles.markAll}>{marking ? t('處理中…') : t('全部標已讀')}</Text>
            </Pressable>
          </View>
        ) : null}

        {notes.loading ? <Loading /> : list.length === 0 ? (
          <EmptyState title={t('目前沒有通知')} hint={t('審核結果、被指派的工作、到期提醒等會出現在這裡')} />
        ) : (
          list.map((n) => <NoteCard key={String(n.id)} n={n} onPress={() => open(n)} />)
        )}
      </View>
    </ScrollView>
  );
}

function NoteCard({ n, onPress }: { n: Row; onPress: () => void }) {
  const t = useT();
  const unread = !n.read_at;
  const { icon, color } = iconFor(String(n.type ?? ''));
  const title = String(n.title ?? t('通知'));
  const hasRoute = !!String(n.route ?? '');
  return (
    <Pressable
      onPress={onPress}
      style={[styles.card, { backgroundColor: unread ? C.accentDim : C.surface, borderColor: unread ? C.accent + '40' : C.border }]}>
      <View style={[styles.iconBox, { backgroundColor: color + '1A', borderColor: color + '40' }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, { fontWeight: unread ? '800' : '600' }]} numberOfLines={2}>{title}</Text>
        <Text style={styles.when}>{whenLabel(n.created_at, t)}</Text>
      </View>
      {unread ? <View style={styles.dot} /> : null}
      {hasRoute ? <Ionicons name="chevron-forward" size={18} color={C.textMuted} /> : null}
    </Pressable>
  );
}

function iconFor(type: string): { icon: any; color: string } {
  if (/approved|paid|published|completed|settled/.test(type)) return { icon: 'checkmark-circle', color: C.green };
  if (/rejected/.test(type)) return { icon: 'close-circle', color: C.danger };
  if (/assigned|pending|todo|submitted|requested|mentioned/.test(type)) return { icon: 'document-text', color: C.orange };
  if (/expiry|reminder|late|missed/.test(type)) return { icon: 'alert-circle', color: C.orange };
  if (/leave/.test(type)) return { icon: 'calendar', color: C.blue };
  if (/ot_|overtime/.test(type)) return { icon: 'time', color: C.orange };
  return { icon: 'notifications', color: C.accent };
}

function whenLabel(v: unknown, t: I18n['t']): string {
  const s = String(v ?? '');
  const d = new Date(s);
  if (isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return t('剛剛');
  if (min < 60) return t('{n} 分鐘前', { n: min });
  const hr = Math.floor(min / 60);
  if (hr < 24) return t('{n} 小時前', { n: hr });
  const day = Math.floor(hr / 24);
  if (day < 7) return t('{n} 天前', { n: day });
  return s.slice(5, 16).replace('T', ' ').replace(/-/g, '/');
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  markAll: { fontSize: 13, fontWeight: '700', color: C.accent },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, borderRadius: 14, marginBottom: 10, borderWidth: 1,
  },
  iconBox: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  title: { fontSize: 14.5, color: C.text, lineHeight: 20 },
  when: { fontSize: 12, color: C.textMuted, marginTop: 3 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.accent },
});
