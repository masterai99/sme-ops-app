import { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { EmptyState, InfoRow, Loading, PageHeader, PillButton, SectionLabel, SoftCard, StatusChip } from '@/components/kit';
import { Api, Row } from '@/lib/api';
import { useApi } from '@/lib/identity';
import { leaveTypeName } from '@/lib/leaveCodes';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 分類：照「單別」分，對齊 LIFF 簽核中心。14 種單別按領域分組（出勤／費用／人事／
// 排班／其他），左側帶小標籤 —— 不然 14 顆同權重 pill 擠成一片太亂、掃不到重點。
// 分類「一律顯示」（即使沒待簽也看得到結構）；件數>0 才顯示數字徽章、組標籤才醒目。
const GROUPS: { title: string; buckets: string[] }[] = [
  { title: '出勤', buckets: ['leaves', 'overtimes', 'corrections', 'trips', 'off_requests'] },
  { title: '費用', buckets: ['expenses', 'expense_requests', 'expense_settles'] },
  { title: '人事', buckets: ['resignation_requests', 'leave_of_absence_requests', 'personnel_transfer_requests', 'headcount_requests'] },
  { title: '排班', buckets: ['shift_swaps_for_peer', 'shift_swaps_for_manager'] },
  { title: '其他', buckets: ['form_submissions', 'task_confirmations'] },
];
// chip 用短標籤（資料層仍是原本的 label）
const shortLabel = (bucket: string) =>
  (Api.APPROVAL_BUCKETS[bucket]?.label ?? bucket)
    .replace('換班（待我同意）', '換班·同意')
    .replace('換班（待我核准）', '換班·核准');

// 簽核中心 —— 主管專屬(底部中央鈕進來)。待我簽核／待確認的單都在這，核准或退回。
export default function ApproveScreen() {
  const api = useApi();
  const me = useAsync(() => api.me(), []);
  const pending = useAsync(() => api.listPending(), []);

  const [rejectFor, setRejectFor] = useState<Row | null>(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  // 兩層篩選：grp = 領域（'all' 或群組標題）；sub = 群組內單別（'all' 或 _bucket）
  const [grp, setGrp] = useState('all');
  const [sub, setSub] = useState('all');

  const empId = (me.data?.id as number) ?? undefined;
  const allItems = useMemo(() => pending.data ?? [], [pending.data]);

  // 每個單別的件數（用 _bucket 當 key）
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const it of allItems) { const b = String(it._bucket); m[b] = (m[b] || 0) + 1; }
    return m;
  }, [allItems]);
  // 每個領域的件數（群組 tab 用）
  const groupCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const g of GROUPS) m[g.title] = g.buckets.reduce((n, b) => n + (counts[b] || 0), 0);
    return m;
  }, [counts]);

  const activeGroup = grp === 'all' ? null : GROUPS.find((g) => g.title === grp) ?? null;
  const list = useMemo(() => {
    if (!activeGroup) return allItems;
    const keep = new Set(sub === 'all' ? activeGroup.buckets : [sub]);
    return allItems.filter((it) => keep.has(String(it._bucket)));
  }, [allItems, activeGroup, sub]);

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

        {/* 兩層分類 —— 第一層選領域，選了才在下面展開該領域的單別。畫面隨時最多兩排。 */}
        <View style={styles.catBar}>
          <View style={styles.tabRow}>
            <CatChip label="全部" count={allItems.length} on={grp === 'all'} onPress={() => { setGrp('all'); setSub('all'); }} expand />
            {GROUPS.map((g) => (
              <CatChip key={g.title} label={g.title} count={groupCounts[g.title] || 0} on={grp === g.title} onPress={() => { setGrp(g.title); setSub('all'); }} expand />
            ))}
          </View>
          {activeGroup ? (
            <View style={styles.subRow}>
              <CatChip label="全部" count={groupCounts[activeGroup.title] || 0} on={sub === 'all'} onPress={() => setSub('all')} />
              {activeGroup.buckets.map((b) => (
                <CatChip key={b} label={shortLabel(b)} count={counts[b] || 0} on={sub === b} onPress={() => setSub(b)} />
              ))}
            </View>
          ) : null}
        </View>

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

function CatChip({ label, count, on, onPress, expand }: { label: string; count: number; on: boolean; onPress: () => void; expand?: boolean }) {
  const zero = count === 0;
  return (
    <Pressable onPress={onPress} style={[styles.catChip, expand && styles.catChipExpand, on && styles.catChipOn, !on && zero ? styles.catChipZero : null]}>
      <Text style={[styles.catChipText, { color: on ? C.white : zero ? C.textMuted : C.textSecondary }]}>{label}</Text>
      {count > 0 ? (
        <View style={[styles.catCount, { backgroundColor: on ? 'rgba(255,255,255,0.25)' : C.accentDim }]}>
          <Text style={[styles.catCountText, { color: on ? C.white : C.accent }]}>{count}</Text>
        </View>
      ) : null}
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
  // 費用（報帳／費用申請／核銷）
  title: '標題', category: '費用科目', account_name: '會計科目', department: '部門',
  supplier: '供應商', amount: '金額', estimated_amount: '預估金額', actual_amount: '實際金額',
  description: '說明',
};
// 金額欄位 → 千分位顯示
const MONEY_KEYS = new Set(['amount', 'estimated_amount', 'actual_amount']);

function fields(item: Row) {
  const out: React.ReactElement[] = [];
  for (const [k, label] of Object.entries(LABELS)) {
    let v = item[k];
    if (v == null || String(v).trim() === '' || String(v) === '0') continue;
    if (k === 'type' || k === 'leave_type') v = leaveTypeName(v);
    else if (MONEY_KEYS.has(k)) v = `$${Number(v).toLocaleString()}`;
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
  catBar: { paddingHorizontal: 18, paddingTop: 6, paddingBottom: 12, gap: 10 },
  tabRow: { flexDirection: 'row', gap: 6 },
  subRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 10, borderRadius: 16, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.border },
  catChip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: 999, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  // 第一層領域 tab：等寬平均分佈、擠進一排（內距縮小、徽章貼緊）
  catChipExpand: { flex: 1, minWidth: 0, justifyContent: 'center', paddingHorizontal: 4, gap: 3 },
  catChipOn: { backgroundColor: C.accent, borderColor: C.accent },
  catChipZero: { opacity: 0.6 },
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
