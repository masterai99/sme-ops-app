import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { EmptyState, InfoRow, Loading, PageHeader, PillButton, SectionLabel, SoftCard, StatusChip } from '@/components/kit';
import { Row } from '@/lib/api';
import { useApi, useIdentity } from '@/lib/identity';
import { leaveTypeName } from '@/lib/leaveCodes';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 待我處理 —— 把待簽核／待確認合併成一個收件匣，員工不必分流程 vs 簽核。
export default function InboxScreen() {
  const api = useApi();
  const me = useAsync(() => api.me(), []);
  const pending = useAsync(() => api.listPending(), []);
  const router = useRouter();

  const [rejectFor, setRejectFor] = useState<Row | null>(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const empId = (me.data?.id as number) ?? undefined;

  const approve = (item: Row) => {
    Alert.alert('確認核准', summary(item), [
      { text: '取消', style: 'cancel' },
      { text: '核准', onPress: () => run(item, true, null) },
    ]);
  };

  const run = async (item: Row, ok: boolean, why: string | null) => {
    const key = `${item._bucket}-${item.id}`;
    setBusyId(key);
    try {
      const err = await api.decide(item, ok, why, empId);
      if (err) Alert.alert(ok ? '核准失敗' : '退回失敗', err);
      else { pending.reload(); }
    } finally {
      setBusyId(null);
    }
  };

  const submitReject = () => {
    const item = rejectFor;
    if (!item || !reason.trim()) return;
    setRejectFor(null);
    const why = reason.trim();
    setReason('');
    run(item, false, why);
  };

  const list = pending.data ?? [];

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: C.bg }}
        contentContainerStyle={{ paddingBottom: NAV_SPACE }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => pending.reload()} tintColor={C.accent} />}>
        <PageHeader eyebrow="待簽核、待確認都在這" title="通知" />
        <View style={{ paddingHorizontal: 18 }}>
          {pending.loading ? <Loading /> : list.length === 0 ? (
            <>
              <EmptyState title="沒有待你處理的事" hint="有人送單給你簽核時會出現在這裡" />
              <View style={{ height: 8 }} />
              <PillButton label="看我送出的單" primary={false} expand onPress={() => router.push('/submissions')} />
            </>
          ) : (
            <>
              <SectionLabel>待我處理 · {list.length} 件</SectionLabel>
              {list.map((item) => (
                <PendingCard
                  key={`${item._bucket}-${item.id}`}
                  item={item}
                  busy={busyId === `${item._bucket}-${item.id}`}
                  onApprove={() => approve(item)}
                  onReject={() => { setRejectFor(item); setReason(''); }}
                />
              ))}
            </>
          )}
        </View>
      </ScrollView>

      <Modal visible={!!rejectFor} transparent animationType="slide" onRequestClose={() => setRejectFor(null)}>
        <Pressable style={styles.backdrop} onPress={() => setRejectFor(null)}>
          <Pressable style={styles.sheet}>
            <Text style={styles.sheetTitle}>退回</Text>
            {rejectFor ? <Text style={styles.sheetSub}>{summary(rejectFor)}</Text> : null}
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="退回原因（必填，申請人會看到）"
              placeholderTextColor={C.textMuted}
              multiline
              style={styles.input}
              autoFocus
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <View style={{ flex: 1 }}><PillButton label="取消" primary={false} expand onPress={() => setRejectFor(null)} /></View>
              <View style={{ flex: 1 }}><PillButton label="送出退回" expand disabled={!reason.trim()} onPress={submitReject} /></View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function PendingCard({ item, busy, onApprove, onReject }: { item: Row; busy: boolean; onApprove: () => void; onReject: () => void }) {
  const applicant = item.employee ?? item.applicant_name ?? item.name ?? '申請人';
  return (
    <SoftCard colors={C.sandCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <StatusChip label={String(item._label)} color={C.warning} />
        <View style={{ flex: 1 }} />
        <Text style={styles.waiting}>{waited(item)}</Text>
      </View>
      <Text style={styles.applicant}>{applicant} · {item._label}</Text>
      <View style={{ marginTop: 8 }}>{fields(item)}</View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        <View style={{ flex: 1 }}><PillButton label="核准" expand busy={busy} onPress={onApprove} /></View>
        <View style={{ flex: 1 }}><PillButton label="退回" primary={false} expand onPress={onReject} /></View>
      </View>
    </SoftCard>
  );
}

const LABELS: Record<string, string> = {
  type: '類別', leave_type: '假別', start_date: '開始', end_date: '結束', date: '日期',
  start_time: '起', end_time: '迄', hours: '時數', days: '天數', reason: '事由',
  store: '門市', correction_time: '補正時間', planned_resign_date: '預計離職', effective_date: '生效日',
};

function fields(item: Row) {
  const out: React.ReactElement[] = [];
  for (const [k, label] of Object.entries(LABELS)) {
    let v = item[k];
    if (v == null || String(v).trim() === '' || String(v) === '0') continue;
    if (k === 'type' || k === 'leave_type') v = leaveTypeName(v);
    out.push(<InfoRow key={k} label={label} value={String(v)} />);
  }
  return out.length ? out : <Text style={{ fontSize: 14, color: C.textSecondary }}>（無其他欄位）</Text>;
}

function summary(item: Row): string {
  const applicant = item.employee ?? item.applicant_name ?? '申請人';
  return `${applicant} 的${item._label}`;
}
function waited(item: Row): string {
  const t = item.created_at ?? item.start_date ?? item.date;
  if (!t) return '';
  const d = new Date(String(t));
  if (isNaN(d.getTime())) return '';
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  return days >= 1 ? `已等 ${days} 天` : '剛送出';
}

const styles = StyleSheet.create({
  waiting: { fontSize: 12.5, color: C.textMuted },
  applicant: { fontSize: 17, fontWeight: '700', color: C.text, marginTop: 10 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.surface, margin: 12, borderRadius: 22, padding: 20 },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: C.text },
  sheetSub: { fontSize: 14, color: C.textSecondary, marginTop: 6 },
  input: { marginTop: 14, borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 14, fontSize: 15, color: C.text, minHeight: 90, textAlignVertical: 'top' },
});
