import DateTimePicker from '@react-native-community/datetimepicker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, Loading, PillButton, SoftCard, StatusChip } from '@/components/kit';
import { useI18n } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 排休申請。一天一筆（後端 liff_insert_off_request 收單日）。
// 挑日期按加入即送出，已送的可刪。
export default function OffRequestScreen() {
  const { t, tOr, locale } = useI18n();
  const api = useApi();
  const q = useAsync(() => api.listOffRequests(), []);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const add = async (date: string) => {
    setBusy(true);
    const err = await api.insertOffRequest(date);
    setBusy(false);
    if (err) Alert.alert(t('送出失敗'), t(err));
    else q.reload();
  };

  const remove = (id: number) => {
    Alert.alert(t('取消這天排休？'), '', [
      { text: t('不要'), style: 'cancel' },
      {
        text: t('取消排休'),
        style: 'destructive',
        onPress: async () => {
          const err = await api.deleteOffRequest(id);
          if (err) Alert.alert(t('刪除失敗'), t(err));
          q.reload();
        },
      },
    ]);
  };

  const list = [...(q.data ?? [])].sort((a, b) => String(a.date).localeCompare(String(b.date)));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title={t('排休申請')} />
      <View style={{ paddingHorizontal: 18 }}>
        <View style={styles.note}>
          <Text style={styles.noteText}>{t('挑你希望休的日期，一天一筆。主管排班時會參考，但不保證一定排休。')}</Text>
        </View>

        <PillButton label={t('＋ 加入一天排休')} expand busy={busy} onPress={() => setShow(true)} />
        {show ? (
          <DateTimePicker
            value={new Date()}
            mode="date"
            minimumDate={new Date()}
            locale={locale}
            onChange={(_, d) => { setShow(false); if (d) add(ymd(d)); }}
          />
        ) : null}

        <View style={{ height: 18 }} />
        {q.loading ? <Loading /> : list.length === 0 ? (
          <EmptyState title={t('還沒有排休申請')} hint={t('按上面加入你希望休的日期')} />
        ) : (
          list.map((r) => (
            <SoftCard key={String(r.id)} colors={C.plainCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="calendar-outline" size={20} color={C.purple} />
                <Text style={styles.date}>{String(r.date ?? '')}</Text>
                <View style={{ flex: 1 }} />
                <StatusChip label={tOr(r.status, t('待審核'))} color={statusColor(String(r.status ?? ''))} />
                <Pressable onPress={() => remove(Number(r.id))} hitSlop={10} style={{ marginLeft: 12 }}>
                  <Ionicons name="trash-outline" size={19} color={C.textMuted} />
                </Pressable>
              </View>
            </SoftCard>
          ))
        )}
      </View>
    </ScrollView>
  );
}

// 比對後端回的中文狀態（不翻）
function statusColor(s: string): string {
  if (s.includes('核准') || s.includes('通過')) return C.accent;
  if (s.includes('退回') || s.includes('駁回')) return C.danger;
  return C.warning;
}
function ymd(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const styles = StyleSheet.create({
  note: { backgroundColor: '#EEEAF4', borderRadius: 14, padding: 13, marginBottom: 16 },
  noteText: { fontSize: 13, color: C.purple, lineHeight: 21 },
  date: { fontSize: 16, fontWeight: '700', color: C.text, marginLeft: 12 },
});
