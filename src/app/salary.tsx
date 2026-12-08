import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';

import { BackHeader, EmptyState, Loading, PillButton, SoftCard, StatusChip } from '@/components/kit';
import { useT } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 薪資袋。進來先鎖，通過生物辨識/螢幕鎖才顯示 —— 取代 LIFF 的數字密碼。
// 沒有鎖的手機給一條「仍要查看」的出路，否則那人永遠看不到自己的薪資。
export default function SalaryScreen() {
  const t = useT();
  const api = useApi();
  const [unlocked, setUnlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [noLock, setNoLock] = useState(false);
  const [pin, setPin] = useState('');
  const [pinBusy, setPinBusy] = useState(false);

  // 密碼解鎖（身分證末四碼，對齊 LIFF）—— 驗證在後端，身分證不離開伺服器。
  const doPinUnlock = async () => {
    if (pinBusy || pin.length < 4) return;
    setPinBusy(true); setMsg(null);
    try {
      const r = await api.salaryUnlock(pin);
      if (r.ok) setUnlocked(true);
      else {
        setMsg(r.error === 'WRONG_PIN' ? t('密碼錯誤，請再試一次。')
          : r.error === 'PIN_NOT_SET' ? t('尚未設定密碼、也查無身分證資料，請聯絡人資。')
          : t('驗證失敗，請再試一次。'));
        setPin('');
      }
    } finally { setPinBusy(false); }
  };

  const unlock = async () => {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const has = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!has || !enrolled) {
        setNoLock(true);
        setMsg(t('這支手機目前無法使用生物辨識或螢幕鎖。'));
        return;
      }
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: t('驗證身分以查看薪資') });
      if (r.success) setUnlocked(true);
      else if (r.error && r.error !== 'user_cancel' && r.error !== 'system_cancel') {
        setMsg(t('驗證沒有通過，請再試一次。'));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <BackHeader
        title={t('薪資袋')}
        right={unlocked ? <Text style={{ color: C.textMuted, fontSize: 13, paddingRight: 8 }} onPress={() => setUnlocked(false)}>{t('重新上鎖')}</Text> : undefined}
      />
      {unlocked ? <SalaryList /> : (
        <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: NAV_SPACE }}>
          <View style={styles.lockIcon}>
            <Text style={{ fontSize: 40 }}>🔒</Text>
          </View>
          <Text style={styles.lockTitle}>{t('薪資資料需要驗證身分')}</Text>
          <Text style={styles.lockSub}>{t('用手機的指紋、臉部或螢幕鎖解鎖')}</Text>
          {msg ? (
            <View style={styles.warn}><Text style={styles.warnText}>{msg}</Text></View>
          ) : null}
          <View style={{ height: 22 }} />
          <PillButton label={busy ? t('驗證中…') : t('解鎖')} expand busy={busy} onPress={unlock} />
          {noLock ? (
            <>
              <View style={{ height: 12 }} />
              <PillButton label={t('這支手機沒有螢幕鎖，仍要查看')} expand primary={false} onPress={() => setUnlocked(true)} />
              <Text style={styles.hint}>{t('建議先到系統設定加上螢幕鎖，手機遺失時才保護得了。')}</Text>
            </>
          ) : null}

          {/* 密碼解鎖（身分證末四碼，對齊 LIFF）*/}
          <View style={styles.pinBox}>
            <Text style={styles.pinLabel}>{t('或用密碼解鎖')}</Text>
            <Text style={styles.pinHint}>{t('預設為身分證末四碼（如有自設 PIN 則用 PIN）')}</Text>
            <TextInput
              value={pin}
              onChangeText={(s) => setPin(s.replace(/[^0-9]/g, '').slice(0, 6))}
              placeholder={t('輸入密碼')}
              placeholderTextColor={C.textMuted}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={6}
              style={styles.pinInput}
              onSubmitEditing={doPinUnlock}
            />
            <View style={{ height: 10 }} />
            <PillButton label={pinBusy ? t('驗證中…') : t('密碼解鎖')} expand busy={pinBusy} disabled={pin.length < 4} onPress={doPinUnlock} />
          </View>
        </ScrollView>
      )}
    </View>
  );
}

// 對齊 liff_list_my_salary（salary_records）的欄位
const EARNINGS: [string, string][] = [
  ['base_salary', '本薪'],
  ['role_allowance', '職務加給'],
  ['meal_allowance', '伙食津貼'],
  ['transport_allowance', '交通津貼'],
  ['overtime_pay', '加班費'],
  ['attendance_bonus', '全勤獎金'],
  ['bonus', '獎金'],
  ['unused_leave_payout', '特休未休折現'],
];
const DEDUCTIONS: [string, string][] = [
  ['labor_insurance', '勞保自付'],
  ['health_insurance', '健保自付'],
  ['income_tax', '所得稅'],
  ['pension_self', '勞退自提'],
  ['late_deduction', '遲到扣款'],
  ['absence_deduction', '缺勤扣款'],
  ['other_deduction', '其他扣款'],
];

function SalaryList() {
  const t = useT();
  const api = useApi();
  const q = useAsync(() => api.salaryRecords(), []);
  if (q.loading) return <Loading />;
  const rows = [...(q.data ?? [])].sort((a, b) => String(b.month).localeCompare(String(a.month)));
  if (!rows.length) return <EmptyState title={t('尚無薪資紀錄')} hint={t('薪資發布後會出現在這裡')} />;
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: NAV_SPACE }}>
      {rows.map((r, i) => (
        <Payslip key={String(r.id ?? i)} r={r} open={i === 0} />
      ))}
    </ScrollView>
  );
}

function Payslip({ r, open: open0 }: { r: Record<string, any>; open?: boolean }) {
  const t = useT();
  const api = useApi();
  const [open, setOpen] = useState(!!open0);
  const [confirmed, setConfirmed] = useState(!!r.confirmed);
  const [confirmedAt, setConfirmedAt] = useState<string | null>(r.confirmed_at ?? null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const doConfirm = async () => {
    if (confirmBusy) return;
    setConfirmBusy(true);
    try {
      const res = await api.confirmSalary(Number(r.id));
      if (res.ok) { setConfirmed(true); setConfirmedAt(res.confirmed_at ?? new Date().toISOString()); }
    } finally { setConfirmBusy(false); }
  };

  const customSum = Array.isArray(r.custom_allowances)
    ? r.custom_allowances.reduce((a: number, c: any) => a + num(c?.amount ?? c?.value ?? c), 0) : 0;
  const sumIn = EARNINGS.reduce((a, [k]) => a + num(r[k]), 0) + customSum;
  const sumOut = DEDUCTIONS.reduce((a, [k]) => a + num(r[k]), 0);
  const net = num(r.net_salary);
  // 實領以發布版為準；未列出的獎金/調整用殘差吸收，讓 應發−扣款 = 實領（對齊 LIFF）。
  const extra = Math.round(net - sumIn + sumOut);
  const gross = sumIn + Math.max(0, extra);
  const totalDed = sumOut + Math.max(0, -extra);

  return (
    <SoftCard onPress={() => setOpen(!open)}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={styles.period}>{String(r.month ?? '')}</Text>
            {String(r.status) !== 'finalized' && !r.published_at ? <StatusChip label={t('未定版')} color={C.warning} /> : null}
          </View>
          <Text style={styles.net}>{money(net)}</Text>
        </View>
        <Text style={{ fontSize: 20, color: C.textMuted }}>{open ? '▲' : '▼'}</Text>
      </View>
      {open ? (
        <View style={{ marginTop: 14 }}>
          <View style={styles.divider} />
          {EARNINGS.map(([k, label]) => <Row key={k} label={t(label)} v={r[k]} />)}
          {customSum !== 0 ? <Row label={t('其他加給')} v={customSum} /> : null}
          {extra > 0 ? <Row label={t('其他獎金／調整')} v={extra} /> : null}
          <Row label={t('應發合計')} v={gross} bold />
          <View style={{ height: 10 }} />
          {DEDUCTIONS.map(([k, label]) => <Row key={k} label={t(label)} v={r[k]} minus />)}
          {extra < 0 ? <Row label={t('其他調整')} v={-extra} minus /> : null}
          <Row label={t('扣款合計')} v={totalDed} minus bold />
          <View style={styles.divider} />
          <Row label={t('實發薪資')} v={net} bold big />

          {/* 薪資確認 */}
          <View style={{ height: 16 }} />
          {confirmed ? (
            <View style={styles.confirmedRow}>
              <Ionicons name="checkmark-circle" size={18} color={C.green} />
              <Text style={styles.confirmedText}>
                {confirmedAt ? t('已確認　{date}', { date: String(confirmedAt).slice(0, 10) }) : t('已確認')}
              </Text>
            </View>
          ) : (
            <>
              <PillButton label={confirmBusy ? t('確認中…') : t('確認薪資無誤')} expand busy={confirmBusy} onPress={doConfirm} />
              <Text style={styles.confirmHint}>{t('確認後代表你已核對這個月的薪資內容。')}</Text>
            </>
          )}
        </View>
      ) : null}
    </SoftCard>
  );
}

function Row({ label, v, minus, bold, big }: { label: string; v: any; minus?: boolean; bold?: boolean; big?: boolean }) {
  const n = num(v);
  if (n === 0 && !bold) return null;
  return (
    <View style={styles.row}>
      <Text style={{ fontSize: big ? 16 : 14.5, fontWeight: bold ? '700' : '500', color: bold ? C.text : C.textSecondary }}>{label}</Text>
      <Text style={{ fontSize: big ? 19 : 15, fontWeight: bold ? '700' : '600', color: minus && n !== 0 ? C.danger : C.text }}>
        {minus && n !== 0 ? '−' : ''}{money(v)}
      </Text>
    </View>
  );
}

function num(v: any): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? 0));
  return Number.isFinite(n) ? n : 0;
}
function money(v: any): string {
  const n = Math.round(num(v));
  return (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US');
}

const styles = StyleSheet.create({
  lockIcon: { alignSelf: 'center', width: 92, height: 92, borderRadius: 46, backgroundColor: C.accentDim, alignItems: 'center', justifyContent: 'center', marginTop: 30 },
  lockTitle: { fontSize: 19, fontWeight: '700', color: C.text, textAlign: 'center', marginTop: 22 },
  lockSub: { fontSize: 14.5, color: C.textSecondary, textAlign: 'center', marginTop: 7 },
  warn: { backgroundColor: C.warningDim, borderRadius: 16, padding: 14, marginTop: 22 },
  warnText: { fontSize: 13.5, color: C.warning, lineHeight: 20 },
  hint: { fontSize: 12, color: C.textMuted, textAlign: 'center', marginTop: 10, lineHeight: 18 },
  pinBox: { marginTop: 28, paddingTop: 22, borderTopWidth: 1, borderTopColor: C.border },
  pinLabel: { fontSize: 14, fontWeight: '700', color: C.textSecondary, textAlign: 'center' },
  pinHint: { fontSize: 12, color: C.textMuted, textAlign: 'center', marginTop: 5, marginBottom: 14 },
  pinInput: { height: 50, borderRadius: 12, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, paddingHorizontal: 16, fontSize: 18, letterSpacing: 6, textAlign: 'center', color: C.text },
  confirmedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 12, backgroundColor: C.greenDim },
  confirmedText: { fontSize: 14, fontWeight: '700', color: C.green },
  confirmHint: { fontSize: 11.5, color: C.textMuted, textAlign: 'center', marginTop: 8 },
  period: { fontSize: 13.5, fontWeight: '600', color: C.textMuted },
  net: { fontSize: 27, fontWeight: '800', color: C.text, letterSpacing: -1, marginTop: 6 },
  divider: { height: 1, backgroundColor: C.border, marginVertical: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
});
