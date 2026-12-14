import DateTimePicker from '@react-native-community/datetimepicker';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Attachment } from '@/lib/api';
import { BackHeader, EmptyState, Eyebrow, Loading, PillButton, SheetSelect, SoftCard, StatusChip } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 報帳（經常性費用・一階段直接報銷）。已經花了 → 填科目/實際金額/日期/收據 → 送費用鏈 → 核准即結案。
type Form = { category: string; amount: string; date: string; description: string };
const EMPTY: Form = { category: '', amount: '', date: '', description: '' };

export default function ExpenseScreen() {
  const api = useApi();
  const accounts = useAsync(() => api.expenseAccounts(), []);
  const q = useAsync(() => api.listMyExpenses(), []);
  const [form, setForm] = useState<Form>(EMPTY);
  const [receipts, setReceipts] = useState<Attachment[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [resubmit, setResubmit] = useState(false);
  const [showDate, setShowDate] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const reset = () => { setForm(EMPTY); setReceipts([]); setEditingId(null); setResubmit(false); };

  const accOptions: [string, string][] = (accounts.data ?? []).map((a): [string, string] => [String(a.name ?? ''), String(a.name ?? '')]).filter(([v]) => v);

  const addReceipt = async (fromCamera: boolean) => {
    const perm = fromCamera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert(fromCamera ? '需要相機權限' : '需要相簿權限'); return; }
    const res = fromCamera
      ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.6 })
      : await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.6, allowsMultipleSelection: true, selectionLimit: 5, mediaTypes: ['images'] });
    if (res.canceled) return;
    const next = res.assets.filter((a) => a.base64).map((a) => ({ base64: a.base64!, name: a.fileName || `receipt-${Date.now()}.jpg`, mime: a.mimeType || 'image/jpeg' }));
    setReceipts((r) => [...r, ...next].slice(0, 5));
  };

  const submit = async () => {
    if (!form.category) { Alert.alert('請選擇費用科目'); return; }
    if (!form.amount || Number(form.amount) <= 0) { Alert.alert('請填寫金額'); return; }
    if (!form.date) { Alert.alert('請選擇日期'); return; }
    setBusy(true);
    const payload = { category: form.category, amount: Number(form.amount), date: form.date, description: form.description.trim() || null };
    const { id, error } = await api.upsertExpense(editingId, payload);
    if (error) { setBusy(false); Alert.alert('送出失敗', error); return; }
    if (receipts.length && id) {
      try { await api.uploadExpenseReceipts(Number(id), receipts); } catch { /* 附件失敗不擋單據已送 */ }
    }
    if (resubmit && (editingId || id)) await api.resubmitExpense(Number(editingId ?? id));
    setBusy(false);
    Alert.alert(resubmit ? '已重新送審' : '報帳已送出', resubmit ? '主管會收到通知' : '等待主管簽核');
    reset();
    q.reload();
  };

  const editReject = (r: Record<string, any>) => {
    setForm({ category: String(r.category ?? ''), amount: r.amount != null ? String(r.amount) : '', date: ymd(r.date), description: String(r.description ?? '') });
    setReceipts([]);
    setEditingId(Number(r.id));
    setResubmit(true);
  };

  const withdraw = (id: number) => {
    Alert.alert('撤回這筆報帳？', '', [
      { text: '不要', style: 'cancel' },
      { text: '撤回', style: 'destructive', onPress: async () => { const e = await api.deleteExpense(id); if (e) Alert.alert('撤回失敗', e); else { if (editingId === id) reset(); q.reload(); } } },
    ]);
  };

  const list = [...(q.data ?? [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="報帳" />
      <View style={{ paddingHorizontal: 18 }}>
        <SoftCard colors={C.greenCard}>
          <Eyebrow>{resubmit ? '修改後重新送審' : '直接報銷（已經花了）'}</Eyebrow>
          <View style={{ height: 10 }} />

          <Text style={styles.label}>費用科目</Text>
          {accounts.loading ? <Text style={styles.muted}>載入科目…</Text> : (
            <SheetSelect options={accOptions} value={form.category} placeholder="選擇費用科目" onChange={(v) => set('category', v)} />
          )}

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>金額</Text>
              <TextInput value={form.amount} onChangeText={(t) => set('amount', t.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad" placeholder="實際花費" placeholderTextColor={C.textMuted} style={styles.input} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>日期</Text>
              <Pressable style={styles.dateBox} onPress={() => setShowDate(true)}>
                <Text style={[styles.dateText, { color: form.date ? C.text : C.textMuted }]}>{form.date || '選擇日期'}</Text>
                <Ionicons name="calendar-outline" size={18} color={C.textMuted} />
              </Pressable>
            </View>
          </View>

          <Text style={[styles.label, { marginTop: 12 }]}>說明（選填）</Text>
          <TextInput value={form.description} onChangeText={(t) => set('description', t)} multiline
            placeholder="用途說明…" placeholderTextColor={C.textMuted} style={[styles.input, styles.multi]} />

          {/* 收據 */}
          <Text style={[styles.label, { marginTop: 12 }]}>收據（最多 5 張）</Text>
          <View style={styles.receiptRow}>
            {receipts.map((r, i) => (
              <View key={i} style={styles.thumbWrap}>
                <Image source={{ uri: `data:${r.mime};base64,${r.base64}` }} style={styles.thumb} />
                <Pressable style={styles.thumbX} hitSlop={6} onPress={() => setReceipts((a) => a.filter((_, k) => k !== i))}>
                  <Ionicons name="close" size={13} color={C.white} />
                </Pressable>
              </View>
            ))}
            {receipts.length < 5 ? (
              <>
                <Pressable style={styles.addReceipt} onPress={() => addReceipt(true)}><Ionicons name="camera-outline" size={22} color={C.accent} /></Pressable>
                <Pressable style={styles.addReceipt} onPress={() => addReceipt(false)}><Ionicons name="image-outline" size={22} color={C.accent} /></Pressable>
              </>
            ) : null}
          </View>

          <View style={{ height: 8 }} />
          <PillButton label={busy ? '送出中…' : resubmit ? '重新送審' : '送出報帳'} expand busy={busy} onPress={submit} />
          {resubmit ? <Pressable onPress={reset} style={{ marginTop: 10, alignItems: 'center' }}><Text style={styles.cancel}>取消修改</Text></Pressable> : null}
        </SoftCard>

        {showDate ? (
          <DateTimePicker value={new Date(form.date || new Date())} mode="date"
            onChange={(_, d) => { setShowDate(false); if (d) set('date', toYmd(d)); }} />
        ) : null}

        <View style={{ height: 8 }} />
        <Eyebrow>我的報帳紀錄</Eyebrow>
        <View style={{ height: 8 }} />
        {q.loading ? <Loading /> : list.length === 0 ? (
          <EmptyState title="還沒有報帳" hint="用上面的表單送出第一筆" />
        ) : (
          list.map((r) => {
            const status = String(r.status ?? '申請中');
            const rejected = status.includes('駁回') || status.includes('退回');
            const pending = status.includes('申請中') || status.includes('待審');
            const atts = Array.isArray(r.attachments) ? r.attachments.length : 0;
            return (
              <SoftCard key={String(r.id)} colors={C.plainCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.cat}>{String(r.category ?? '—')}</Text>
                  <View style={{ flex: 1 }} />
                  <Text style={styles.amount}>${Number(r.amount ?? 0).toLocaleString()}</Text>
                  <View style={{ width: 10 }} />
                  <StatusChip label={status} color={statusColor(status)} />
                </View>
                <Text style={styles.meta}>
                  {ymd(r.date)}{atts ? `　·　收據 ${atts} 張` : ''}{r.description ? `　·　${String(r.description)}` : ''}
                </Text>
                {rejected && r.reject_reason ? (
                  <View style={styles.rejectBox}><Text style={styles.rejectText}>駁回原因：{String(r.reject_reason)}</Text></View>
                ) : null}
                {(rejected || pending) ? (
                  <View style={styles.actions}>
                    {rejected ? <Pressable onPress={() => editReject(r)} hitSlop={6} style={styles.actBtn}><Ionicons name="create-outline" size={16} color={C.accent} /><Text style={styles.actText}>修改重送</Text></Pressable> : null}
                    {pending ? <Pressable onPress={() => withdraw(Number(r.id))} hitSlop={6} style={styles.actBtn}><Ionicons name="trash-outline" size={16} color={C.danger} /><Text style={[styles.actText, { color: C.danger }]}>撤回</Text></Pressable> : null}
                  </View>
                ) : null}
              </SoftCard>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

function statusColor(s: string): string {
  if (s.includes('駁回') || s.includes('退回')) return C.danger;
  if (s.includes('已核銷') || s.includes('已核准') || s.includes('通過')) return C.green;
  return C.warning;
}
function ymd(v: any): string { const s = String(v ?? ''); return s.length >= 10 ? s.slice(0, 10) : s; }
function toYmd(d: Date): string { const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; }

const styles = StyleSheet.create({
  label: { fontSize: 12.5, fontWeight: '700', color: C.textSecondary, marginBottom: 6 },
  muted: { fontSize: 13, color: C.textMuted },
  input: { borderWidth: 1, borderColor: C.border, borderRadius: 10, backgroundColor: C.surface, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: C.text },
  multi: { minHeight: 60, textAlignVertical: 'top' },
  dateBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.border, borderRadius: 10, backgroundColor: C.surface, paddingHorizontal: 12, height: 44 },
  dateText: { flex: 1, fontSize: 15, fontWeight: '600' },
  receiptRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumbWrap: { width: 60, height: 60 },
  thumb: { width: 60, height: 60, borderRadius: 10, borderWidth: 1, borderColor: C.border },
  thumbX: { position: 'absolute', top: -5, right: -5, width: 20, height: 20, borderRadius: 10, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center' },
  addReceipt: { width: 60, height: 60, borderRadius: 10, borderWidth: 1, borderColor: C.accent, borderStyle: 'dashed', backgroundColor: C.accentDim, alignItems: 'center', justifyContent: 'center' },
  cancel: { fontSize: 13, color: C.textMuted, fontWeight: '700' },
  cat: { fontSize: 15.5, fontWeight: '800', color: C.text },
  amount: { fontSize: 15.5, fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'] },
  meta: { fontSize: 12.5, color: C.textMuted, marginTop: 8, lineHeight: 18 },
  rejectBox: { marginTop: 10, backgroundColor: C.dangerDim, borderRadius: 10, padding: 10 },
  rejectText: { fontSize: 13, color: C.danger, lineHeight: 19 },
  actions: { flexDirection: 'row', gap: 16, marginTop: 12 },
  actBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actText: { fontSize: 13, fontWeight: '700', color: C.accent },
});
