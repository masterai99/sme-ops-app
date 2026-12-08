import DateTimePicker from '@react-native-community/datetimepicker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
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
import { useI18n, useT } from '@/i18n';
import { trackEvent } from '@/lib/analytics';
import { Field, FORM_DEFS } from '@/lib/formDefs';
import { useApi } from '@/lib/identity';
import { C, dimOf, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

export default function FormScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const def = FORM_DEFS[id];
  const api = useApi();
  const router = useRouter();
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

  const submit = async () => {
    if (busy) return;
    for (const f of visible) {
      if (f.required === false) continue;
      const v = values[f.key];
      if (v == null || String(v).trim() === '') {
        setError(t('請填寫「{label}」', { label: t(f.label) }));
        return;
      }
    }
    const err = def.validate?.(values);
    if (err) { setError(t(err)); return; }

    setBusy(true);
    setError(null);
    try {
      const filled: Record<string, any> = { ...values, ...(def.fixed ?? {}) };
      for (const k of Object.keys(filled)) {
        if (filled[k] == null || String(filled[k]).trim() === '') delete filled[k];
      }
      const args = def.args ? def.args(filled) : { p_payload: filled };
      const failure = await api.submitRequest(def.rpc, args);
      if (failure) { setError(t(failure)); return; }
      trackEvent('request_submitted', { form: String(id) });
      ToastAndroid?.show?.(t('{title}已送出，等待簽核', { title: t(def.title) }), ToastAndroid.LONG);
      router.back();
    } catch (e) {
      setError(t('送出失敗：{e}', { e: t(e instanceof Error ? e.message : String(e)) }));
    } finally {
      setBusy(false);
    }
  };

  const empId = (me.data?.id as number) ?? undefined;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <BackHeader title={t(def.title)} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: NAV_SPACE }}>
        {def.note ? (
          <View style={[styles.note, { backgroundColor: dimOf(def.accent) }]}>
            <Text style={[styles.noteText, { color: def.accent }]}>{t(def.note)}</Text>
          </View>
        ) : null}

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
  // 選項只翻「顯示」；值（送後端）維持中文
  const options = (f.options ?? []).map(([v, l]): [string, string] => [v, t(l)]);
  const hint = f.hint ? t(f.hint) : undefined;
  return (
    <View style={{ paddingVertical: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 7 }}>
        <Text style={styles.label}>{t(f.label)}</Text>
        {f.required === false ? <Text style={styles.optional}>{t('選填')}</Text> : null}
      </View>
      {f.kind === 'date' ? <DateField value={value} onChange={onChange} />
        : f.kind === 'time' ? <TimeField value={value} hint={hint} onChange={onChange} />
        : f.kind === 'select' ? <SelectField options={options} value={value} accent={accent} onChange={onChange} />
        : f.kind === 'store' ? <StoreField value={value} accent={accent} empId={empId} onChange={onChange} />
        : f.kind === 'lookup' ? <LookupField lookup={f.lookup!} value={value} accent={accent} onChange={onChange} />
        : <InputField value={value} hint={hint} suffix={f.suffix ? t(f.suffix) : undefined} number={f.kind === 'number'} onChange={onChange} />}
      {hint && f.kind === 'select' ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

function boxStyle() {
  return { height: 50, borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, flexDirection: 'row' as const, alignItems: 'center' as const };
}

function DateField({ value, onChange }: { value?: string; onChange: (v: string) => void }) {
  const { t, locale } = useI18n();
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
          locale={locale}
          onChange={(_, d) => { setShow(false); if (d) onChange(ymd(d)); }}
        />
      ) : null}
    </>
  );
}

function TimeField({ value, hint, onChange }: { value?: string; hint?: string; onChange: (v: string) => void }) {
  const { t, locale } = useI18n();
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
          locale={locale}
          onChange={(_, d) => { setShow(false); if (d) onChange(`${pad(d.getHours())}:${pad(d.getMinutes())}`); }}
        />
      ) : null}
    </>
  );
}

function SelectField({ options, value, accent, onChange }: { options: [string, string][]; value?: string; accent: string; onChange: (v: string) => void }) {
  // 選項少就全攤開；多就開底部選單
  if (options.length <= 4) {
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map(([val, label]) => {
          const on = val === value;
          return (
            <Pressable key={val} onPress={() => onChange(val)}
              style={[styles.chip, { backgroundColor: on ? dimOf(accent) : C.surface, borderColor: on ? accent : C.border, borderWidth: on ? 1.5 : 1 }]}>
              <Text style={{ fontSize: 14.5, fontWeight: '700', color: on ? accent : C.textSecondary }}>{label}</Text>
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
        <Text style={[styles.boxText, { flex: 1, color: label ? C.text : C.textMuted }]}>{label ?? t('請選擇')}</Text>
        <Ionicons name="chevron-down" size={20} color={C.textMuted} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            {options.map(([val, l]) => (
              <Pressable key={val} style={styles.sheetItem} onPress={() => { onChange(val); setOpen(false); }}>
                <Text style={{ flex: 1, fontSize: 16, fontWeight: val === value ? '700' : '500', color: val === value ? accent : C.textSecondary }}>{l}</Text>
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
  const t = useT();
  const api = useApi();
  const q = useAsync(() => (empId ? api.clockStores(empId) : Promise.resolve([])), [empId]);
  if (q.loading) return <View style={boxStyle()}><Text style={{ color: C.textMuted }}>{t('載入門市中…')}</Text></View>;
  const options: [string, string][] = (q.data ?? []).map((s): [string, string] => [String(s.name ?? ''), String(s.name ?? '')]).filter(([v]) => v);
  if (!options.length) return <View style={boxStyle()}><Text style={{ color: C.textMuted }}>{t('沒有可選門市')}</Text></View>;
  return <SelectField options={options} value={value ?? options[0][0]} accent={accent} onChange={onChange} />;
}

function LookupField({ lookup, value, accent, onChange }: { lookup: { rpc: string; valueKey?: string; labelKey?: string }; value?: string; accent: string; onChange: (v: string) => void }) {
  const t = useT();
  const api = useApi();
  const q = useAsync(() => api.lookup(lookup.rpc), [lookup.rpc]);
  if (q.loading) return <View style={boxStyle()}><Text style={{ color: C.textMuted }}>{t('載入中…')}</Text></View>;
  const vk = lookup.valueKey ?? 'id';
  const lk = lookup.labelKey ?? 'name';
  const options: [string, string][] = (q.data ?? []).map((r): [string, string] => [String(r[vk] ?? ''), String(r[lk] ?? '')]).filter(([v]) => v);
  if (!options.length) return <View style={boxStyle()}><Text style={{ color: C.textMuted }}>{t('沒有可選項目')}</Text></View>;
  return <SheetSelect options={options} value={value} accent={accent} onChange={onChange} />;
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

function pad(n: number) { return String(n).padStart(2, '0'); }
function ymd(d: Date) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }

const styles = StyleSheet.create({
  note: { borderRadius: 14, padding: 13, marginBottom: 16 },
  noteText: { fontSize: 13, lineHeight: 21 },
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
});
