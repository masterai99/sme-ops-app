import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Attachment } from '@/lib/api';
import { BackHeader, EmptyState, Eyebrow, Loading, PillButton, SheetSelect, SoftCard, StatusChip } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 費用申請（非經常性・兩階段）。預估+指定核銷人 → 費用鏈核准 → 待核銷 →（之後）核銷填實際。
type Item = { name: string; amount: string };

export default function ExpenseRequestScreen() {
  const api = useApi();
  const router = useRouter();
  const accounts = useAsync(() => api.expenseAccounts(), []);
  const emps = useAsync(() => api.listEmployees(), []);
  const currencies = useAsync(() => api.currencies(), []);
  const me = useAsync(() => api.me(), []);
  const q = useAsync(() => api.listExpenseRequests(), []);

  const [title, setTitle] = useState('');
  const [accountCode, setAccountCode] = useState('');
  const [items, setItems] = useState<Item[]>([{ name: '', amount: '' }]);
  const [supplier, setSupplier] = useState('');
  const [settleId, setSettleId] = useState('');
  const [currency, setCurrency] = useState('TWD');
  const [description, setDescription] = useState('');
  const [receipts, setReceipts] = useState<Attachment[]>([]);
  const [busy, setBusy] = useState(false);

  const myId = me.data?.id != null ? String(me.data.id) : '';
  // 核銷人預設自己：沒選過就用 myId（衍生值，不用 effect setState）
  const effectiveSettleId = settleId || myId;

  const accOptions: [string, string][] = (accounts.data ?? []).map((a): [string, string] => [String(a.code ?? ''), String(a.name ?? '')]).filter(([v]) => v);
  const empOptions: [string, string][] = (emps.data ?? []).map((e): [string, string] => [String(e.id), `${e.name}${e.dept ? ` · ${e.dept}` : ''}${String(e.id) === myId ? '（我）' : ''}`]);
  const curOptions: [string, string][] = (currencies.data ?? []).map((c): [string, string] => [String(c.code), `${c.code}${c.name ? ` · ${c.name}` : ''}`]);
  const total = useMemo(() => items.reduce((s, it) => s + (Number(it.amount) || 0), 0), [items]);

  const reset = () => { setTitle(''); setAccountCode(''); setItems([{ name: '', amount: '' }]); setSupplier(''); setSettleId(myId); setCurrency('TWD'); setDescription(''); setReceipts([]); };
  const setItem = (i: number, k: keyof Item, v: string) => setItems((arr) => arr.map((it, k2) => k2 === i ? { ...it, [k]: k === 'amount' ? v.replace(/[^0-9]/g, '') : v } : it));

  const addReceipt = async (cam: boolean) => {
    const perm = cam ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert(cam ? '需要相機權限' : '需要相簿權限'); return; }
    const res = cam
      ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.6 })
      : await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.6, allowsMultipleSelection: true, selectionLimit: 5, mediaTypes: ['images'] });
    if (res.canceled) return;
    const next = res.assets.filter((a) => a.base64).map((a) => ({ base64: a.base64!, name: a.fileName || `receipt-${Date.now()}.jpg`, mime: a.mimeType || 'image/jpeg' }));
    setReceipts((r) => [...r, ...next].slice(0, 5));
  };

  const submit = async () => {
    if (!title.trim()) { Alert.alert('請填標題'); return; }
    if (!accountCode) { Alert.alert('請選擇會計科目'); return; }
    if (total <= 0) { Alert.alert('請填品項金額'); return; }
    if (!effectiveSettleId) { Alert.alert('請選擇核銷人'); return; }
    const validItems = items.filter((it) => it.name.trim() && Number(it.amount) > 0)
      .map((it) => ({ name: it.name.trim(), qty: 1, unit_price: Number(it.amount), subtotal: Number(it.amount) }));
    const accName = (accounts.data ?? []).find((a) => String(a.code) === accountCode)?.name ?? '';
    setBusy(true);
    const payload = {
      is_expense: true, account_code: accountCode, account_name: accName, title: title.trim(),
      description: description.trim() || null, estimated_amount: total, currency,
      supplier: supplier.trim() || null, items: validItems, settle_assignee_id: Number(effectiveSettleId),
      settle_department_id: null, settle_store_id: null,
    };
    const { id, autoApproved, error } = await api.insertExpenseRequest(payload);
    if (error) { setBusy(false); Alert.alert('送出失敗', error); return; }
    if (receipts.length && id) { try { await api.uploadExpenseRequestFiles(Number(id), receipts, 'request'); } catch { /* 附件失敗不擋 */ } }
    setBusy(false);
    Alert.alert(autoApproved ? '已自動核准' : '費用申請已送出', autoApproved ? '無更上層簽核者' : '等待費用鏈簽核');
    reset();
    q.reload();
  };

  const list = [...(q.data ?? [])].sort((a, b) => Number(b.id) - Number(a.id));
  // 待我核銷：指定我核銷、還沒填實際、已核准/核銷已退回
  const settleItems = list.filter((r) => String(r.settle_assignee_id) === myId && r.actual_amount == null
    && (String(r.status).includes('已核准') || String(r.status).includes('核銷已退回')));
  // 我的費用申請（我送的）
  const myItems = list.filter((r) => String(r.employee_id) === myId);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="費用申請" />
      <View style={{ paddingHorizontal: 18 }}>
        <SoftCard colors={C.greenCard}>
          <Eyebrow>預先申請（核准後花・需核銷）</Eyebrow>
          <View style={{ height: 10 }} />

          <Text style={styles.label}>標題</Text>
          <TextInput value={title} onChangeText={setTitle} placeholder="例：門市設備採購" placeholderTextColor={C.textMuted} style={styles.input} />

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>會計科目</Text>
              {accounts.loading ? <Text style={styles.muted}>載入科目…</Text> : (
                <SheetSelect options={accOptions} value={accountCode} placeholder="選擇會計科目" searchable onChange={setAccountCode} />
              )}
            </View>
            <View style={{ width: 120 }}>
              <Text style={styles.label}>幣別</Text>
              <SheetSelect options={curOptions.length ? curOptions : [['TWD', 'TWD']]} value={currency} onChange={setCurrency} />
            </View>
          </View>

          <Text style={[styles.label, { marginTop: 12 }]}>品項明細</Text>
          {items.map((it, i) => (
            <View key={i} style={styles.itemRow}>
              <TextInput value={it.name} onChangeText={(t) => setItem(i, 'name', t)} placeholder="品名" placeholderTextColor={C.textMuted} style={[styles.input, { flex: 1 }]} />
              <TextInput value={it.amount} onChangeText={(t) => setItem(i, 'amount', t)} keyboardType="number-pad" placeholder="金額" placeholderTextColor={C.textMuted} style={[styles.input, { width: 96 }]} />
              {items.length > 1 ? (
                <Pressable hitSlop={6} onPress={() => setItems((a) => a.filter((_, k) => k !== i))}><Ionicons name="close-circle" size={22} color={C.textMuted} /></Pressable>
              ) : null}
            </View>
          ))}
          <Pressable onPress={() => setItems((a) => [...a, { name: '', amount: '' }])} style={styles.addItem}>
            <Ionicons name="add" size={18} color={C.accent} /><Text style={styles.addItemText}>新增品項</Text>
          </Pressable>
          <View style={styles.totalRow}><Text style={styles.totalLabel}>預估金額合計</Text><Text style={styles.totalVal}>${total.toLocaleString()}</Text></View>

          <Text style={[styles.label, { marginTop: 12 }]}>供應商（選填）</Text>
          <TextInput value={supplier} onChangeText={setSupplier} placeholder="廠商名稱" placeholderTextColor={C.textMuted} style={styles.input} />

          <Text style={[styles.label, { marginTop: 12 }]}>核銷人 *（預設自己，可改）</Text>
          {emps.loading ? <Text style={styles.muted}>載入員工…</Text> : (
            <SheetSelect options={empOptions} value={effectiveSettleId} placeholder="指定核銷人" searchable onChange={setSettleId} />
          )}

          <Text style={[styles.label, { marginTop: 12 }]}>說明（選填）</Text>
          <TextInput value={description} onChangeText={setDescription} multiline placeholder="用途 / 備註…" placeholderTextColor={C.textMuted} style={[styles.input, styles.multi]} />

          <Text style={[styles.label, { marginTop: 12 }]}>收據 / 報價單（選填，最多 5）</Text>
          <View style={styles.receiptRow}>
            {receipts.map((r, i) => (
              <View key={i} style={styles.thumbWrap}>
                <Image source={{ uri: `data:${r.mime};base64,${r.base64}` }} style={styles.thumb} />
                <Pressable style={styles.thumbX} hitSlop={6} onPress={() => setReceipts((a) => a.filter((_, k) => k !== i))}><Ionicons name="close" size={13} color={C.white} /></Pressable>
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
          <PillButton label={busy ? '送出中…' : '送出申請'} expand busy={busy} onPress={submit} />
        </SoftCard>

        {/* 待我核銷（別人送、指定我核銷的，或我自己送要核銷的）*/}
        {settleItems.length > 0 ? (
          <>
            <View style={{ height: 8 }} />
            <Eyebrow color={C.orange}>待我核銷（{settleItems.length}）</Eyebrow>
            <View style={{ height: 8 }} />
            {settleItems.map((r) => (
              <Pressable key={`s${r.id}`} onPress={() => router.push(`/expense-settle/${r.id}` as any)}>
                <SoftCard colors={C.plainCard}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={styles.cat} numberOfLines={1}>{String(r.title ?? '—')}</Text>
                    <View style={{ flex: 1 }} />
                    <StatusChip label={String(r.status ?? '待核銷')} color={C.orange} />
                  </View>
                  <Text style={styles.meta}>
                    {[r.employee ? `申請人 ${r.employee}` : null, r.account_name,
                      r.estimated_amount != null ? `預估 $${Number(r.estimated_amount).toLocaleString()}` : null].filter(Boolean).join('　·　')}
                  </Text>
                  <Text style={styles.settleHint}>點擊填寫核銷 →</Text>
                </SoftCard>
              </Pressable>
            ))}
          </>
        ) : null}

        <View style={{ height: 8 }} />
        <Eyebrow>我的費用申請</Eyebrow>
        <View style={{ height: 8 }} />
        {q.loading ? <Loading /> : myItems.length === 0 ? (
          <EmptyState title="還沒有費用申請" hint="用上面的表單送出第一筆" />
        ) : (
          myItems.map((r) => {
            const status = String(r.status ?? '申請中');
            return (
              <SoftCard key={String(r.id)} colors={C.plainCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.cat} numberOfLines={1}>{String(r.title ?? '—')}</Text>
                  <View style={{ flex: 1 }} />
                  <StatusChip label={status} color={statusColor(status)} />
                </View>
                <Text style={styles.meta}>
                  {[r.account_name, r.estimated_amount != null ? `預估 $${Number(r.estimated_amount).toLocaleString()}` : null,
                    r.actual_amount != null ? `實際 $${Number(r.actual_amount).toLocaleString()}` : null].filter(Boolean).join('　·　')}
                </Text>
                {(status.includes('駁回') || status.includes('退回')) && r.reject_reason ? (
                  <View style={styles.rejectBox}><Text style={styles.rejectText}>駁回原因：{String(r.reject_reason)}</Text></View>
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
  if (s.includes('已核銷')) return C.green;
  if (s.includes('待核銷')) return C.info;
  if (s.includes('已核准')) return C.accent;
  return C.warning;
}

const styles = StyleSheet.create({
  label: { fontSize: 12.5, fontWeight: '700', color: C.textSecondary, marginBottom: 6 },
  muted: { fontSize: 13, color: C.textMuted },
  input: { borderWidth: 1, borderColor: C.border, borderRadius: 10, backgroundColor: C.surface, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: C.text },
  multi: { minHeight: 56, textAlignVertical: 'top' },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  addItem: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6 },
  addItemText: { fontSize: 13.5, fontWeight: '700', color: C.accent },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.border },
  totalLabel: { fontSize: 13, fontWeight: '700', color: C.textSecondary },
  totalVal: { fontSize: 18, fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'] },
  receiptRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumbWrap: { width: 60, height: 60 },
  thumb: { width: 60, height: 60, borderRadius: 10, borderWidth: 1, borderColor: C.border },
  thumbX: { position: 'absolute', top: -5, right: -5, width: 20, height: 20, borderRadius: 10, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center' },
  addReceipt: { width: 60, height: 60, borderRadius: 10, borderWidth: 1, borderColor: C.accent, borderStyle: 'dashed', backgroundColor: C.accentDim, alignItems: 'center', justifyContent: 'center' },
  cat: { fontSize: 15.5, fontWeight: '800', color: C.text, maxWidth: 220 },
  settleHint: { fontSize: 12.5, fontWeight: '700', color: C.orange, marginTop: 8 },
  meta: { fontSize: 12.5, color: C.textMuted, marginTop: 8, lineHeight: 18 },
  rejectBox: { marginTop: 10, backgroundColor: C.dangerDim, borderRadius: 10, padding: 10 },
  rejectText: { fontSize: 13, color: C.danger, lineHeight: 19 },
});
