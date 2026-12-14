import DateTimePicker from '@react-native-community/datetimepicker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { BackHeader, EmptyState, Eyebrow, Loading, PillButton, SoftCard, StatusChip } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 出差申請。送件 → 走出差簽核鏈（trips 桶）。駁回可改後重送、待審可撤回。
type Form = { destination: string; start_date: string; end_date: string; purpose: string; budget: string };
const EMPTY: Form = { destination: '', start_date: '', end_date: '', purpose: '', budget: '' };

export default function BusinessTripScreen() {
  const api = useApi();
  const q = useAsync(() => api.listBusinessTrips(), []);
  const [form, setForm] = useState<Form>(EMPTY);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [resubmit, setResubmit] = useState(false);
  const [pick, setPick] = useState<null | 'start' | 'end'>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const reset = () => { setForm(EMPTY); setEditingId(null); setResubmit(false); };

  const submit = async () => {
    if (!form.destination.trim() || !form.start_date || !form.end_date) {
      Alert.alert('請填目的地與起訖日'); return;
    }
    if (form.end_date < form.start_date) { Alert.alert('結束日不能早於起始日'); return; }
    setBusy(true);
    const payload = {
      destination: form.destination.trim(),
      start_date: form.start_date,
      end_date: form.end_date,
      purpose: form.purpose.trim() || null,
      budget: form.budget ? Number(form.budget) : null,
    };
    const { id, error } = await api.upsertBusinessTrip(editingId, payload);
    if (error) { setBusy(false); Alert.alert('送出失敗', error); return; }
    if (resubmit && (editingId || id)) {
      await api.resubmitTrip(Number(editingId ?? id));
      setBusy(false);
      Alert.alert('已重新送審', '主管會收到通知');
    } else {
      setBusy(false);
      Alert.alert('出差申請已送出', '等待主管簽核');
    }
    reset();
    q.reload();
  };

  const editReject = (r: Record<string, any>) => {
    setForm({
      destination: String(r.destination ?? ''),
      start_date: ymd(r.start_date), end_date: ymd(r.end_date),
      purpose: String(r.purpose ?? ''), budget: r.budget != null ? String(r.budget) : '',
    });
    setEditingId(Number(r.id));
    setResubmit(true);
  };

  const withdraw = (id: number) => {
    Alert.alert('撤回這筆出差申請？', '', [
      { text: '不要', style: 'cancel' },
      { text: '撤回', style: 'destructive', onPress: async () => { const e = await api.deleteBusinessTrip(id); if (e) Alert.alert('撤回失敗', e); else { if (editingId === id) reset(); q.reload(); } } },
    ]);
  };

  const list = [...(q.data ?? [])].sort((a, b) => String(b.start_date).localeCompare(String(a.start_date)));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="出差申請" />
      <View style={{ paddingHorizontal: 18 }}>
        {/* 表單 */}
        <SoftCard colors={C.greenCard}>
          <Eyebrow>{resubmit ? '修改後重新送審' : '新增出差申請'}</Eyebrow>
          <View style={{ height: 10 }} />

          <Field label="目的地">
            <TextInput value={form.destination} onChangeText={(t) => set('destination', t)}
              placeholder="例：台中分公司" placeholderTextColor={C.textMuted} style={styles.input} />
          </Field>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="起始日" style={{ flex: 1 }}>
              <DateBox value={form.start_date} onPress={() => setPick('start')} />
            </Field>
            <Field label="結束日" style={{ flex: 1 }}>
              <DateBox value={form.end_date} onPress={() => setPick('end')} />
            </Field>
          </View>

          <Field label="出差事由">
            <TextInput value={form.purpose} onChangeText={(t) => set('purpose', t)} multiline
              placeholder="出差原因與目的…" placeholderTextColor={C.textMuted} style={[styles.input, styles.multi]} />
          </Field>

          <Field label="預算（選填）">
            <TextInput value={form.budget} onChangeText={(t) => set('budget', t.replace(/[^0-9]/g, ''))}
              keyboardType="number-pad" placeholder="預估金額" placeholderTextColor={C.textMuted} style={styles.input} />
          </Field>

          <View style={{ height: 6 }} />
          <PillButton label={busy ? '送出中…' : resubmit ? '重新送審' : '送出申請'} expand busy={busy} onPress={submit} />
          {resubmit ? <Pressable onPress={reset} style={{ marginTop: 10, alignItems: 'center' }}><Text style={styles.cancel}>取消修改</Text></Pressable> : null}
        </SoftCard>

        {pick ? (
          <DateTimePicker
            value={new Date((pick === "start" ? form.start_date : form.end_date) || new Date())}
            mode="date"
            onChange={(_, d) => { const which = pick; setPick(null); if (d) set(which === 'start' ? 'start_date' : 'end_date', toYmd(d)); }}
          />
        ) : null}

        {/* 清單 */}
        <View style={{ height: 8 }} />
        <Eyebrow>我的出差紀錄</Eyebrow>
        <View style={{ height: 8 }} />
        {q.loading ? <Loading /> : list.length === 0 ? (
          <EmptyState title="還沒有出差申請" hint="用上面的表單送出第一筆" />
        ) : (
          list.map((r) => {
            const status = String(r.status ?? '待審核');
            const rejected = status.includes('駁回') || status.includes('退回');
            const pending = status.includes('待');
            return (
              <SoftCard key={String(r.id)} colors={C.plainCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="airplane-outline" size={19} color={C.blue} />
                  <Text style={styles.dest}>{String(r.destination ?? '')}</Text>
                  <View style={{ flex: 1 }} />
                  <StatusChip label={status} color={statusColor(status)} />
                </View>
                <Text style={styles.meta}>
                  {dateRange(ymd(r.start_date), ymd(r.end_date))}{r.budget ? `　·　預算 ${Number(r.budget).toLocaleString()}` : ''}
                </Text>
                {r.purpose ? <Text style={styles.purpose}>{String(r.purpose)}</Text> : null}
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

function Field({ label, children, style }: { label: string; children: React.ReactNode; style?: any }) {
  return (
    <View style={[{ marginBottom: 12 }, style]}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}
function DateBox({ value, onPress }: { value: string; onPress: () => void }) {
  return (
    <Pressable style={styles.dateBox} onPress={onPress}>
      <Text style={[styles.dateText, { color: value ? C.text : C.textMuted }]}>{value || '選擇日期'}</Text>
      <Ionicons name="calendar-outline" size={18} color={C.textMuted} />
    </Pressable>
  );
}

function statusColor(s: string): string {
  if (s.includes('駁回') || s.includes('退回')) return C.danger;
  if (s.includes('核准') || s.includes('通過')) return C.green;
  if (s.includes('出差中')) return C.info;
  if (s.includes('結案')) return C.blue;
  return C.warning;
}
function ymd(v: any): string { const s = String(v ?? ''); return s.length >= 10 ? s.slice(0, 10) : s; }
function toYmd(d: Date): string { const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; }
function dateRange(s: string, e: string): string {
  const f = (d: string) => d.length >= 10 ? d.slice(5).replace('-', '/') : d;
  return s === e ? f(s) : `${f(s)} – ${f(e)}`;
}

const styles = StyleSheet.create({
  label: { fontSize: 12.5, fontWeight: '700', color: C.textSecondary, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: C.border, borderRadius: 10, backgroundColor: C.surface, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: C.text },
  multi: { minHeight: 72, textAlignVertical: 'top' },
  dateBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.border, borderRadius: 10, backgroundColor: C.surface, paddingHorizontal: 12, height: 44 },
  dateText: { flex: 1, fontSize: 15, fontWeight: '600' },
  cancel: { fontSize: 13, color: C.textMuted, fontWeight: '700' },
  dest: { fontSize: 16, fontWeight: '800', color: C.text, marginLeft: 10 },
  meta: { fontSize: 12.5, color: C.textMuted, marginTop: 8 },
  purpose: { fontSize: 13.5, color: C.textSecondary, marginTop: 6, lineHeight: 20 },
  rejectBox: { marginTop: 10, backgroundColor: C.dangerDim, borderRadius: 10, padding: 10 },
  rejectText: { fontSize: 13, color: C.danger, lineHeight: 19 },
  actions: { flexDirection: 'row', gap: 16, marginTop: 12 },
  actBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actText: { fontSize: 13, fontWeight: '700', color: C.accent },
});
