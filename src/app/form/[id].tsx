import DateTimePicker from '@react-native-community/datetimepicker';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  View,
} from 'react-native';

import { BackHeader, PillButton, SoftCard } from '@/components/kit';
import { useT } from '@/i18n';
import { trackEvent } from '@/lib/analytics';
import { Attachment } from '@/lib/api';
import { Field, FORM_DEFS, PROOF_REQUIRED_LEAVE } from '@/lib/formDefs';
import { useApi } from '@/lib/identity';
import { useLeaveBalances } from '@/lib/useLeaveBalances';
import { C, dimOf, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

export default function FormScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const def = FORM_DEFS[id];
  const api = useApi();
  const router = useRouter();
  const t = useT();
  const me = useAsync(() => api.me(), []);

  const today = ymd(new Date());
  const [values, setValues] = useState<Record<string, any>>(() => {
    const init: Record<string, any> = {};
    if (def) {
      for (const f of def.fields) {
        if (f.kind === 'date') init[f.key] = today;
        if (f.kind === 'select' && f.options?.length) init[f.key] = f.options[0][0];
      }
    }
    return init;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!def) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <BackHeader title={t('表單')} />
        <Text style={{ padding: 20, color: C.textMuted }}>{t('找不到這張表單')}</Text>
      </View>
    );
  }

  const set = (k: string, v: any) => setValues((p) => ({ ...p, [k]: v }));
  const visible = def.fields.filter((f) => (f.showIf ? f.showIf(values) : true));

  const empId = (me.data?.id as number) ?? undefined;
  const attachments: Attachment[] = Array.isArray(values.__attach) ? values.__attach : [];

  const submit = async () => {
    if (busy) return;
    for (const f of visible) {
      if (f.required === false || f.kind === 'attach') continue;
      const v = values[f.key];
      if (v == null || String(v).trim() === '') {
        setError(t('請填寫「{label}」', { label: t(f.label) }));
        return;
      }
    }
    const err = def.validate?.(values);
    if (err) { setError(t(err)); return; }
    // 證明必附（對齊 LIFF）：病/喪/婚/產/陪產/產檢/育嬰/公傷病 沒附附件擋下
    if (def.id === 'leave' && PROOF_REQUIRED_LEAVE.has(String(values.type)) && attachments.length === 0) {
      setError(t('「{type}」需附上證明（診斷書／相關文件），以免被駁回', { type: t(String(values.type)) }));
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const filled: Record<string, any> = { ...values, ...(def.fixed ?? {}) };
      delete filled.__attach; // 附件不進 RPC payload，另走 storage
      for (const k of Object.keys(filled)) {
        if (filled[k] == null || String(filled[k]).trim() === '') delete filled[k];
      }
      // 請假：先 insert 拿真 id → 再上傳附件寫回（對齊 LIFF）
      if (def.id === 'leave') {
        const args = def.args ? def.args(filled) : { p_payload: filled };
        const { id, error: insErr } = await api.insertLeaveRequest(args);
        if (insErr) { setError(t(insErr)); return; }
        if (attachments.length && id && empId) {
          try { await api.uploadLeaveAttachments(empId, id, attachments); }
          catch { /* 附件失敗不擋單據已送出 */ }
        }
        trackEvent('request_submitted', { form: def.id });
        ToastAndroid?.show?.(t('{title}已送出，等待簽核', { title: t(def.title) }), ToastAndroid.LONG);
        router.back();
        return;
      }

      const args = def.args ? def.args(filled) : { p_payload: filled };
      const failure = await api.submitRequest(def.rpc, args);
      if (failure) { setError(t(failure)); return; }
      trackEvent('request_submitted', { form: def.id });
      ToastAndroid?.show?.(t('{title}已送出，等待簽核', { title: t(def.title) }), ToastAndroid.LONG);
      router.back();
    } catch (e) {
      setError(t('送出失敗：{e}', { e: String(e) }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <BackHeader title={t(def.title)} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: NAV_SPACE }}>
        {def.note ? (
          <View style={[styles.note, { backgroundColor: dimOf(def.accent) }]}>
            <Text style={[styles.noteText, { color: def.accent }]}>{t(def.note)}</Text>
          </View>
        ) : null}

        {/* 請假：顯示所選假別的餘額（對齊 LIFF 請假頁，單位小時） */}
        {def.id === 'leave' ? <LeaveBalanceBanner type={String(values.type || '')} /> : null}

        <SoftCard colors={C.plainCard}>
          {visible.map((f) => (
            <FieldView key={f.key} f={f} value={values[f.key]} accent={def.accent} empId={empId} onChange={(v) => set(f.key, v)} />
          ))}
        </SoftCard>

        {error ? (
          <View style={styles.errBox}>
            <Ionicons name="alert-circle" size={18} color={C.danger} />
            <Text style={styles.errText}>{error}</Text>
          </View>
        ) : null}

        <View style={{ height: 18 }} />
        <PillButton label={t('送出申請')} expand busy={busy} onPress={submit} />
      </ScrollView>
    </View>
  );
}

function FieldView({ f, value, accent, empId, onChange }: {
  f: Field; value: any; accent: string; empId?: number; onChange: (v: any) => void;
}) {
  const t = useT();
  const hint = f.hint ? t(f.hint) : undefined;
  return (
    <View style={{ paddingVertical: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 7 }}>
        <Text style={styles.label}>{t(f.label)}</Text>
        {f.required === false ? <Text style={styles.optional}>{t('選填')}</Text> : null}
      </View>
      {f.kind === 'date' ? <DateField value={value} onChange={onChange} />
        : f.kind === 'time' ? <TimeField value={value} hint={hint} onChange={onChange} />
        : f.kind === 'select' ? <SelectField options={f.options ?? []} value={value} accent={accent} onChange={onChange} />
        : f.kind === 'store' ? <StoreField value={value} accent={accent} empId={empId} onChange={onChange} />
        : f.kind === 'lookup' ? <LookupField lookup={f.lookup!} value={value} accent={accent} onChange={onChange} />
        : f.kind === 'attach' ? <AttachField value={value} accent={accent} onChange={onChange} />
        : <InputField value={value} hint={hint} suffix={f.suffix ? t(f.suffix) : undefined} number={f.kind === 'number'} onChange={onChange} />}
      {hint && (f.kind === 'select' || f.kind === 'attach') ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

function boxStyle() {
  return { height: 50, borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, flexDirection: 'row' as const, alignItems: 'center' as const };
}

function DateField({ value, onChange }: { value?: string; onChange: (v: string) => void }) {
  const t = useT();
  const [show, setShow] = useState(false);
  return (
    <>
      <Pressable style={boxStyle()} onPress={() => setShow(true)}>
        <Ionicons name="calendar-outline" size={17} color={C.textMuted} />
        <Text style={[styles.boxText, { marginLeft: 10, color: value ? C.text : C.textMuted }]}>{value || t('選擇日期')}</Text>
      </Pressable>
      {show ? (
        <DateTimePicker
          value={value ? new Date(value) : new Date()}
          mode="date"
          onChange={(_, d) => { setShow(false); if (d) onChange(ymd(d)); }}
        />
      ) : null}
    </>
  );
}

function TimeField({ value, hint, onChange }: { value?: string; hint?: string; onChange: (v: string) => void }) {
  const t = useT();
  const [show, setShow] = useState(false);
  const init = useMemo(() => {
    const d = new Date();
    if (value) { const [h, m] = value.split(':').map(Number); d.setHours(h || 9, m || 0); }
    else { d.setHours(9, 0); }
    return d;
  }, [value]);
  return (
    <>
      <Pressable style={boxStyle()} onPress={() => setShow(true)}>
        <Ionicons name="time-outline" size={17} color={C.textMuted} />
        <Text style={[styles.boxText, { marginLeft: 10, color: value ? C.text : C.textMuted }]}>{value || hint || t('選擇時間')}</Text>
      </Pressable>
      {show ? (
        <DateTimePicker
          value={init}
          mode="time"
          is24Hour
          onChange={(_, d) => { setShow(false); if (d) onChange(`${pad(d.getHours())}:${pad(d.getMinutes())}`); }}
        />
      ) : null}
    </>
  );
}

function SelectField({ options, value, accent, onChange }: { options: [string, string][]; value?: string; accent: string; onChange: (v: string) => void }) {
  const t = useT();
  // 選項少就全攤開；多就開底部選單
  if (options.length <= 4) {
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map(([val, label]) => {
          const on = val === value;
          return (
            <Pressable key={val} onPress={() => onChange(val)}
              style={[styles.chip, { backgroundColor: on ? dimOf(accent) : C.surface, borderColor: on ? accent : C.border, borderWidth: on ? 1.5 : 1 }]}>
              <Text style={{ fontSize: 14.5, fontWeight: '700', color: on ? accent : C.textSecondary }}>{t(label)}</Text>
            </Pressable>
          );
        })}
      </View>
    );
  }
  return <SheetSelect options={options} value={value} accent={accent} onChange={onChange} />;
}

function SheetSelect({ options, value, accent, onChange }: { options: [string, string][]; value?: string; accent: string; onChange: (v: string) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const label = options.find(([v]) => v === value)?.[1];
  return (
    <>
      <Pressable style={boxStyle()} onPress={() => setOpen(true)}>
        <Text style={[styles.boxText, { flex: 1, color: label ? C.text : C.textMuted }]}>{label != null ? t(label) : t('請選擇')}</Text>
        <Ionicons name="chevron-down" size={20} color={C.textMuted} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            {options.map(([val, l]) => (
              <Pressable key={val} style={styles.sheetItem} onPress={() => { onChange(val); setOpen(false); }}>
                <Text style={{ flex: 1, fontSize: 16, fontWeight: val === value ? '700' : '500', color: val === value ? accent : C.textSecondary }}>{t(l)}</Text>
                {val === value ? <Ionicons name="checkmark" size={19} color={accent} /> : null}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

function StoreField({ value, accent, empId, onChange }: { value?: string; accent: string; empId?: number; onChange: (v: string) => void }) {
  const api = useApi();
  const t = useT();
  const q = useAsync(() => (empId ? api.clockStores(empId) : Promise.resolve([])), [empId]);
  if (q.loading) return <View style={boxStyle()}><Text style={{ color: C.textMuted }}>{t('載入門市中…')}</Text></View>;
  const options: [string, string][] = (q.data ?? []).map((s): [string, string] => [String(s.name ?? ''), String(s.name ?? '')]).filter(([v]) => v);
  if (!options.length) return <View style={boxStyle()}><Text style={{ color: C.textMuted }}>{t('沒有可選門市')}</Text></View>;
  return <SelectField options={options} value={value ?? options[0][0]} accent={accent} onChange={onChange} />;
}

function LookupField({ lookup, value, accent, onChange }: { lookup: { rpc: string; valueKey?: string; labelKey?: string }; value?: string; accent: string; onChange: (v: string) => void }) {
  const api = useApi();
  const t = useT();
  const q = useAsync(() => api.lookup(lookup.rpc), [lookup.rpc]);
  if (q.loading) return <View style={boxStyle()}><Text style={{ color: C.textMuted }}>{t('載入中…')}</Text></View>;
  const vk = lookup.valueKey ?? 'id';
  const lk = lookup.labelKey ?? 'name';
  const options: [string, string][] = (q.data ?? []).map((r): [string, string] => [String(r[vk] ?? ''), String(r[lk] ?? '')]).filter(([v]) => v);
  if (!options.length) return <View style={boxStyle()}><Text style={{ color: C.textMuted }}>{t('沒有可選項目')}</Text></View>;
  return <SheetSelect options={options} value={value} accent={accent} onChange={onChange} />;
}

// 附件 —— 開相機直接拍 或 從相簿選(都走系統原生),帶 base64 給 storage 上傳。
function AttachField({ value, accent, onChange }: { value?: Attachment[]; accent: string; onChange: (v: Attachment[]) => void }) {
  const t = useT();
  const list: Attachment[] = Array.isArray(value) ? value : [];
  const room = 5 - list.length;

  const addAssets = (assets: ImagePicker.ImagePickerAsset[]) => {
    const picked: Attachment[] = assets
      .filter((a) => a.base64)
      .map((a, i) => ({
        base64: a.base64 as string,
        name: a.fileName || `photo-${Date.now()}-${i}.jpg`,
        mime: a.mimeType || 'image/jpeg',
      }));
    onChange([...list, ...picked].slice(0, 5));
  };

  // 開相機拍一張
  const shoot = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { ToastAndroid?.show?.(t('需要相機權限才能拍照'), ToastAndroid.SHORT); return; }
    const res = await ImagePicker.launchCameraAsync({ base64: true, quality: 0.6 });
    if (!res.canceled) addAssets(res.assets);
  };
  // 從相簿選（可多張）
  const pick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { ToastAndroid?.show?.(t('需要相簿權限才能附檔'), ToastAndroid.SHORT); return; }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,
      quality: 0.6,
      allowsMultipleSelection: true,
      selectionLimit: Math.max(1, room),
    });
    if (!res.canceled) addAssets(res.assets);
  };
  const remove = (i: number) => onChange(list.filter((_, idx) => idx !== i));

  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {list.map((a, i) => (
          <View key={i} style={styles.thumb}>
            <Image source={{ uri: `data:${a.mime};base64,${a.base64}` }} style={styles.thumbImg} />
            <Pressable style={styles.thumbX} onPress={() => remove(i)} hitSlop={6}>
              <Ionicons name="close" size={14} color={C.white} />
            </Pressable>
          </View>
        ))}
        {room > 0 ? (
          <>
            <Pressable style={[styles.addAttach, { borderColor: accent }]} onPress={shoot}>
              <Ionicons name="camera" size={22} color={accent} />
              <Text style={[styles.addAttachText, { color: accent }]}>{t('拍照')}</Text>
            </Pressable>
            <Pressable style={[styles.addAttach, { borderColor: accent }]} onPress={pick}>
              <Ionicons name="images-outline" size={20} color={accent} />
              <Text style={[styles.addAttachText, { color: accent }]}>{t('相簿')}</Text>
            </Pressable>
          </>
        ) : null}
      </View>
    </View>
  );
}

function InputField({ value, hint, suffix, number, onChange }: { value?: string; hint?: string; suffix?: string; number?: boolean; onChange: (v: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14 }}>
      <TextInput
        value={value ?? ''}
        onChangeText={onChange}
        placeholder={hint}
        placeholderTextColor={C.textMuted}
        keyboardType={number ? 'numeric' : 'default'}
        style={{ flex: 1, fontSize: 15, color: C.text, paddingVertical: 13 }}
      />
      {suffix ? <Text style={{ color: C.textMuted, marginLeft: 6 }}>{suffix}</Text> : null}
    </View>
  );
}

// 請假餘額小卡 —— 跟著所選假別即時換（可申請 = 剩餘 − 簽核中）
function LeaveBalanceBanner({ type }: { type: string }) {
  const t = useT();
  const { loading, all, compData } = useLeaveBalances();
  if (loading) {
    return <View style={styles.balBanner}><Text style={styles.balMuted}>{t('讀取餘額中…')}</Text></View>;
  }
  if (type === '補休') {
    const remain = compData ? round1(num(compData.total_remaining)) : 0;
    return (
      <View style={[styles.balBanner, { borderColor: C.purple + '40', backgroundColor: C.purpleDim }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.balLabel}>{t('補休 · 可用')}</Text>
          <Text style={styles.balSub}>{t('加班換得的補休時數')}</Text>
        </View>
        <Text style={[styles.balValue, { color: C.purple }]}>{remain} <Text style={styles.balUnit}>{t('小時')}</Text></Text>
      </View>
    );
  }
  const b = all.find((x) => x.label === type);
  if (!b) {
    return (
      <View style={styles.balBanner}>
        <Text style={[styles.balLabel, { flex: 1 }]}>{type ? t(type) : t('此假別')}</Text>
        <Text style={styles.balMuted}>{t('不限額度')}</Text>
      </View>
    );
  }
  const remain = Math.max(0, round1((b.total || 0) - (b.used || 0)));
  const canApply = b.notStarted ? 0 : Math.max(0, round1(remain - (b.pending || 0)));
  const color = b.notStarted ? C.orange : remain <= 0 ? C.danger : C.green;
  return (
    <View style={[styles.balBanner, { borderColor: color + '40', backgroundColor: dimOf(color) }]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.balLabel}>{t('{label} · 可申請', { label: t(b.label) })}</Text>
        {b.notStarted
          ? <Text style={styles.balSub}>{t('期間尚未生效')}</Text>
          : <Text style={styles.balSub}>
            {b.pending
              ? t('剩 {remain} / 共 {total} 小時 · 簽核中 {pending}', { remain, total: round1(b.total), pending: round1(b.pending) })
              : t('剩 {remain} / 共 {total} 小時', { remain, total: round1(b.total) })}
          </Text>}
      </View>
      <Text style={[styles.balValue, { color }]}>{canApply} <Text style={styles.balUnit}>{t('小時')}</Text></Text>
    </View>
  );
}

function num(v: any): number { const n = typeof v === 'number' ? v : parseFloat(String(v ?? 0)); return Number.isFinite(n) ? n : 0; }
function round1(v: number): number { return Math.round((Number(v) || 0) * 10) / 10; }
function pad(n: number) { return String(n).padStart(2, '0'); }
function ymd(d: Date) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }

const styles = StyleSheet.create({
  note: { borderRadius: 14, padding: 13, marginBottom: 16 },
  noteText: { fontSize: 13, lineHeight: 21 },
  balBanner: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  balLabel: { fontSize: 13, color: C.textSecondary, fontWeight: '700' },
  balSub: { fontSize: 12, color: C.textMuted, marginTop: 3 },
  balValue: { fontSize: 22, fontWeight: '800' },
  balUnit: { fontSize: 12, fontWeight: '600', color: C.textMuted },
  balMuted: { fontSize: 13, color: C.textMuted },
  label: { fontSize: 13.5, fontWeight: '700', color: C.textSecondary },
  optional: { fontSize: 11.5, color: C.textMuted },
  fieldHint: { fontSize: 12, color: C.textMuted, marginTop: 5 },
  boxText: { fontSize: 15, fontWeight: '600' },
  chip: { height: 42, paddingHorizontal: 18, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  errBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.dangerDim, borderRadius: 14, padding: 13, marginTop: 4 },
  errText: { flex: 1, fontSize: 13.5, color: C.danger, lineHeight: 20 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.surface, margin: 12, borderRadius: 22, paddingVertical: 8 },
  sheetItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15 },
  thumb: { width: 76, height: 76, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  thumbImg: { width: 76, height: 76, borderRadius: 12 },
  thumbX: { position: 'absolute', top: 3, right: 3, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  addAttach: { width: 76, height: 76, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 2 },
  addAttachText: { fontSize: 11.5, fontWeight: '700' },
});
