import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { EmptyState, InfoRow, Loading, PageHeader, PillButton, SectionLabel, SoftCard, StatusChip } from '@/components/kit';
import { type I18n, useI18n } from '@/i18n';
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
  const { t } = useI18n();

  const [rejectFor, setRejectFor] = useState<Row | null>(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const empId = (me.data?.id as number) ?? undefined;

  const approve = (item: Row) => {
    Alert.alert(t('確認核准'), summary(item, t), [
      { text: t('取消'), style: 'cancel' },
      { text: t('核准'), onPress: () => run(item, true, null) },
    ]);
  };

  const run = async (item: Row, ok: boolean, why: string | null) => {
    const key = `${item._bucket}-${item.id}`;
    setBusyId(key);
    try {
      const err = await api.decide(item, ok, why, empId);
      if (err) Alert.alert(ok ? t('核准失敗') : t('退回失敗'), t(err));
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
        <PageHeader eyebrow={t('待簽核、待確認都在這')} title={t('通知')} />
        <View style={{ paddingHorizontal: 18 }}>
          {pending.loading ? <Loading /> : list.length === 0 ? (
            <>
              <EmptyState title={t('沒有待你處理的事')} hint={t('有人送單給你簽核時會出現在這裡')} />
              <View style={{ height: 8 }} />
              <PillButton label={t('看我送出的單')} primary={false} expand onPress={() => router.push('/submissions')} />
            </>
          ) : (
            <>
              <SectionLabel>{t('待我處理')} · {t('{n} 件', { n: list.length })}</SectionLabel>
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
            <Text style={styles.sheetTitle}>{t('退回')}</Text>
            {rejectFor ? <Text style={styles.sheetSub}>{summary(rejectFor, t)}</Text> : null}
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder={t('退回原因（必填，申請人會看到）')}
              placeholderTextColor={C.textMuted}
              multiline
              style={styles.input}
              autoFocus
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <View style={{ flex: 1 }}><PillButton label={t('取消')} primary={false} expand onPress={() => setRejectFor(null)} /></View>
              <View style={{ flex: 1 }}><PillButton label={t('送出退回')} expand disabled={!reason.trim()} onPress={submitReject} /></View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function PendingCard({ item, busy, onApprove, onReject }: { item: Row; busy: boolean; onApprove: () => void; onReject: () => void }) {
  const { t, tOr } = useI18n();
  const applicant = item.employee ?? item.applicant_name ?? item.name ?? t('未知申請人');
  const kind = tOr(item._label);
  return (
    <SoftCard colors={C.sandCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <StatusChip label={kind} color={C.warning} />
        <View style={{ flex: 1 }} />
        <Text style={styles.waiting}>{waited(item, t)}</Text>
      </View>
      <Text style={styles.applicant}>{applicant} · {kind}</Text>
      <View style={{ marginTop: 8 }}>{fields(item, t)}</View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        <View style={{ flex: 1 }}><PillButton label={t('核准')} expand busy={busy} onPress={onApprove} /></View>
        <View style={{ flex: 1 }}><PillButton label={t('退回')} primary={false} expand onPress={onReject} /></View>
      </View>
    </SoftCard>
  );
}

// 欄位標籤（中文鍵，顯示時才翻）
const LABELS: Record<string, string> = {
  type: '類別', leave_type: '假別', start_date: '開始', end_date: '結束', date: '日期',
  start_time: '起', end_time: '迄', hours: '時數', days: '天數', reason: '事由',
  store: '門市', correction_time: '補正時間', planned_resign_date: '預計離職', effective_date: '生效日',
};

function fields(item: Row, t: I18n['t']) {
  const out: React.ReactElement[] = [];
  for (const [k, label] of Object.entries(LABELS)) {
    let v = item[k];
    if (v == null || String(v).trim() === '' || String(v) === '0') continue;
    if (k === 'type' || k === 'leave_type') v = t(leaveTypeName(v));
    out.push(<InfoRow key={k} label={t(label)} value={String(v)} />);
  }
  return out.length ? out : <Text style={{ fontSize: 14, color: C.textSecondary }}>{t('（無其他欄位）')}</Text>;
}

function summary(item: Row, t: I18n['t']): string {
  const applicant = item.employee ?? item.applicant_name ?? t('未知申請人');
  return t('{who} 的{kind}', { who: String(applicant), kind: t(String(item._label ?? '')) });
}
function waited(item: Row, t: I18n['t']): string {
  const ts = item.created_at ?? item.start_date ?? item.date;
  if (!ts) return '';
  const d = new Date(String(ts));
  if (isNaN(d.getTime())) return '';
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  return days >= 1 ? t('已等 {n} 天', { n: days }) : t('剛送出');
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
