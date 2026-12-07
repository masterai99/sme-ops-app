import { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { EmptyState, InfoRow, Loading, PageHeader, PillButton, SectionLabel, SoftCard, StatusChip } from '@/components/kit';
import { Row } from '@/lib/api';
import { useApi } from '@/lib/identity';
import { leaveTypeName } from '@/lib/leaveCodes';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 分類(對齊 LIFF 簽核中心:人事/經費/排班/任務/異動/自訂表單)。
// 經費桶目前 liff_list_pending_approvals 沒回,故不列;有回時再補。
const CATEGORIES: { key: string; label: string; buckets: string[] }[] = [
  { key: 'hr', label: '人事', buckets: ['leaves', 'overtimes', 'corrections', 'trips'] },
  { key: 'schedule', label: '排班', buckets: ['off_requests', 'shift_swaps_for_peer', 'shift_swaps_for_manager'] },
  { key: 'task', label: '任務', buckets: ['task_confirmations'] },
  { key: 'transfer', label: '異動', buckets: ['resignation_requests', 'leave_of_absence_requests', 'personnel_transfer_requests', 'headcount_requests'] },
  { key: 'form', label: '自訂表單', buckets: ['form_submissions'] },
];

// 簽核中心 —— 主管專屬(底部中央鈕進來)。待我簽核／待確認的單都在這，核准或退回。
export default function ApproveScreen() {
  const api = useApi();
  const me = useAsync(() => api.me(), []);
  const pending = useAsync(() => api.listPending(), []);

  const [rejectFor, setRejectFor] = useState<Row | null>(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cat, setCat] = useState('all');

  const empId = (me.data?.id as number) ?? undefined;
  const allItems = pending.data ?? [];

  // 每個分類的件數
  const counts = useMemo(() => {
    const m: Record<string, number> = { all: allItems.length };
    for (const c of CATEGORIES) {
      m[c.key] = allItems.filter((it) => c.buckets.includes(String(it._bucket))).length;
    }
    return m;
  }, [allItems]);

  const activeBuckets = CATEGORIES.find((c) => c.key === cat)?.buckets;
  const list = cat === 'all' ? allItems : allItems.filter((it) => activeBuckets?.includes(String(it._bucket)));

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
      else pending.reload();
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

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: C.bg }}
        contentContainerStyle={{ paddingBottom: NAV_SPACE }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => pending.reload()} tintColor={C.accent} />}>
        <PageHeader eyebrow="待我簽核、待確認的單都在這" title="簽核中心" />

        {/* 分類(件數) */}
        {allItems.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catBar}>
            <CatChip label="全部" count={counts.all} on={cat === 'all'} onPress={() => setCat('all')} />
            {CATEGORIES.filter((c) => counts[c.key] > 0).map((c) => (
              <CatChip key={c.key} label={c.label} count={counts[c.key]} on={cat === c.key} onPress={() => setCat(c.key)} />
            ))}
          </ScrollView>
        ) : null}

        <View style={{ paddingHorizontal: 18 }}>
          {pending.loading ? <Loading /> : allItems.length === 0 ? (
            <EmptyState title="目前沒有待簽核的單" hint="有人送單上來時會出現在這裡" />
          ) : list.length === 0 ? (
            <EmptyState title="這個分類沒有待簽核的單" />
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

function CatChip({ label, count, on, onPress }: { label: string; count: number; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.catChip, on && styles.catChipOn]}>
      <Text style={[styles.catChipText, { color: on ? C.white : C.textSecondary }]}>{label}</Text>
      <View style={[styles.catCount, { backgroundColor: on ? 'rgba(255,255,255,0.25)' : C.accentDim }]}>
        <Text style={[styles.catCountText, { color: on ? C.white : C.accent }]}>{count}</Text>
      </View>
    </Pressable>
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
  catBar: { paddingHorizontal: 18, paddingVertical: 8, gap: 8, flexDirection: 'row' },
  catChip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: 999, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  catChipOn: { backgroundColor: C.accent, borderColor: C.accent },
  catChipText: { fontSize: 14, fontWeight: '700' },
  catCount: { minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  catCountText: { fontSize: 11.5, fontWeight: '800' },
  waiting: { fontSize: 12.5, color: C.textMuted },
  applicant: { fontSize: 17, fontWeight: '700', color: C.text, marginTop: 10 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.surface, margin: 12, borderRadius: 22, padding: 20, borderWidth: 1, borderColor: C.border },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: C.text },
  sheetSub: { fontSize: 14, color: C.textSecondary, marginTop: 6 },
  input: { marginTop: 14, borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 14, fontSize: 15, color: C.text, minHeight: 90, textAlignVertical: 'top', backgroundColor: C.bg2 },
});
