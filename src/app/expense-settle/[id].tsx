import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Attachment } from '@/lib/api';
import { BackHeader, Eyebrow, InfoRow, Loading, PillButton, SoftCard } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 費用核銷（核銷人填實際金額結案）。從待我核銷清單點進來，填實際 + 收據 → liff_settle_expense_request。
export default function ExpenseSettleScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const reqId = Number(id);
  const api = useApi();
  const router = useRouter();

  const q = useAsync(() => api.listExpenseRequests(), []);
  const d: any = (q.data ?? []).find((x) => Number(x.id) === reqId);

  const [actual, setActual] = useState('');
  const [notes, setNotes] = useState('');
  const [receipts, setReceipts] = useState<Attachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [inited, setInited] = useState(false);

  // 預設實際 = 預估（可改）
  if (d && !inited) { setActual(d.estimated_amount != null ? String(Math.round(Number(d.estimated_amount))) : ''); setInited(true); }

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
    const amt = Number(actual);
    if (!amt || amt <= 0) { Alert.alert('請填實際金額'); return; }
    setBusy(true);
    const err = await api.settleExpenseRequest(reqId, amt, notes.trim() || null);
    if (err) { setBusy(false); Alert.alert('核銷失敗', err); return; }
    if (receipts.length) { try { await api.uploadExpenseRequestFiles(reqId, receipts, 'settlement'); } catch { /* 附件失敗不擋 */ } }
    setBusy(false);
    Alert.alert('已送出核銷', '進核銷鏈，完成後結案', [{ text: '好', onPress: () => router.back() }]);
  };

  if (q.loading) return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: 70 }}><Loading /></View>;
  if (!d) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <BackHeader title="費用核銷" />
        <Text style={styles.err}>找不到這張單（可能已處理或不在你的核銷範圍）。</Text>
      </View>
    );
  }

  const items: any[] = Array.isArray(d.items) ? d.items : [];
  const est = Number(d.estimated_amount ?? 0);
  const diff = Number(actual || 0) - est;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="費用核銷" />
      <View style={{ paddingHorizontal: 18 }}>
        {/* 單據資訊 */}
        <SoftCard colors={C.greenCard}>
          <Text style={styles.title}>{String(d.title ?? '')}</Text>
          <Text style={styles.sub}>{[d.employee ? `申請人 ${d.employee}` : null, d.account_name].filter(Boolean).join('　·　')}</Text>
          <View style={{ height: 6 }} />
          <InfoRow label="預估金額" value={`$${est.toLocaleString()}${d.currency && d.currency !== 'TWD' ? ` ${d.currency}` : ''}`} />
          {d.supplier ? <InfoRow label="供應商" value={String(d.supplier)} /> : null}
          {items.length > 0 ? (
            <View style={{ marginTop: 6 }}>
              {items.map((it, i) => (
                <View key={i} style={styles.itemRow}>
                  <Text style={styles.itemName}>{String(it.name ?? '')}</Text>
                  <Text style={styles.itemAmt}>${Number(it.subtotal ?? it.unit_price ?? 0).toLocaleString()}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </SoftCard>

        {/* 核銷表單 */}
        <SoftCard colors={C.plainCard}>
          <Eyebrow>填寫核銷</Eyebrow>
          <View style={{ height: 10 }} />
          <Text style={styles.label}>實際金額</Text>
          <TextInput value={actual} onChangeText={(t) => setActual(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad"
            placeholder="核銷實際花費" placeholderTextColor={C.textMuted} style={styles.input} />
          {actual ? (
            <Text style={[styles.diff, { color: diff === 0 ? C.textMuted : diff > 0 ? C.orange : C.green }]}>
              與預估差額：{diff > 0 ? '+' : ''}{diff.toLocaleString()}（{diff > 0 ? '超支' : diff < 0 ? '節省' : '相符'}）
            </Text>
          ) : null}

          <Text style={[styles.label, { marginTop: 12 }]}>備註（選填）</Text>
          <TextInput value={notes} onChangeText={setNotes} multiline placeholder="核銷說明…" placeholderTextColor={C.textMuted} style={[styles.input, styles.multi]} />

          <Text style={[styles.label, { marginTop: 12 }]}>核銷收據（選填，最多 5）</Text>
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
          <PillButton label={busy ? '送出中…' : '送出核銷'} expand busy={busy} onPress={submit} />
        </SoftCard>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  err: { fontSize: 14, color: C.textMuted, textAlign: 'center', marginTop: 50, lineHeight: 20 },
  title: { fontSize: 18, fontWeight: '800', color: C.text },
  sub: { fontSize: 13, color: C.textSecondary, marginTop: 4, marginBottom: 4 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderTopWidth: 1, borderTopColor: C.border },
  itemName: { fontSize: 13.5, color: C.textSecondary },
  itemAmt: { fontSize: 13.5, color: C.text, fontWeight: '600', fontVariant: ['tabular-nums'] },
  label: { fontSize: 12.5, fontWeight: '700', color: C.textSecondary, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: C.border, borderRadius: 10, backgroundColor: C.surface, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: C.text },
  multi: { minHeight: 56, textAlignVertical: 'top' },
  diff: { fontSize: 12.5, fontWeight: '700', marginTop: 6 },
  receiptRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumbWrap: { width: 60, height: 60 },
  thumb: { width: 60, height: 60, borderRadius: 10, borderWidth: 1, borderColor: C.border },
  thumbX: { position: 'absolute', top: -5, right: -5, width: 20, height: 20, borderRadius: 10, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center' },
  addReceipt: { width: 60, height: 60, borderRadius: 10, borderWidth: 1, borderColor: C.accent, borderStyle: 'dashed', backgroundColor: C.accentDim, alignItems: 'center', justifyContent: 'center' },
});
