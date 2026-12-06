import DateTimePicker from '@react-native-community/datetimepicker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, Loading, PillButton, SoftCard, StatusChip } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 排休申請。一天一筆（後端 liff_insert_off_request 收單日）。
// 挑日期按加入即送出，已送的可刪。
export default function OffRequestScreen() {
  const api = useApi();
  const q = useAsync(() => api.listOffRequests(), []);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const add = async (date: string) => {
    setBusy(true);
    const err = await api.insertOffRequest(date);
    setBusy(false);
    if (err) Alert.alert('送出失敗', err);
    else q.reload();
  };

  const remove = (id: number) => {
    Alert.alert('取消這天排休？', '', [
      { text: '不要', style: 'cancel' },
      { text: '取消排休', style: 'destructive', onPress: async () => { await api.deleteOffRequest(id); q.reload(); } },
    ]);
  };

  const list = [...(q.data ?? [])].sort((a, b) => String(a.date).localeCompare(String(b.date)));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="排休申請" />
      <View style={{ paddingHorizontal: 18 }}>
        <View style={styles.note}>
          <Text style={styles.noteText}>挑你希望休的日期，一天一筆。主管排班時會參考，但不保證一定排休。</Text>
        </View>

        <PillButton label="＋ 加入一天排休" expand busy={busy} onPress={() => setShow(true)} />
        {show ? (
          <DateTimePicker
            value={new Date()}
            mode="date"
            minimumDate={new Date()}
            onChange={(_, d) => { setShow(false); if (d) add(ymd(d)); }}
          />
        ) : null}

        <View style={{ height: 18 }} />
        {q.loading ? <Loading /> : list.length === 0 ? (
          <EmptyState title="還沒有排休申請" hint="按上面加入你希望休的日期" />
        ) : (
          list.map((r) => (
            <SoftCard key={String(r.id)} colors={C.plainCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="calendar-outline" size={20} color={C.purple} />
                <Text style={styles.date}>{String(r.date ?? '')}</Text>
                <View style={{ flex: 1 }} />
                <StatusChip label={String(r.status ?? '待審核')} color={statusColor(String(r.status ?? ''))} />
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
