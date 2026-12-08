import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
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
  const [unlocked, setUnlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [noLock, setNoLock] = useState(false);

  const unlock = async () => {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const has = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!has || !enrolled) {
        setNoLock(true);
        setMsg('這支手機目前無法使用生物辨識或螢幕鎖。');
        return;
      }
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: t('驗證身分以查看薪資') });
      if (r.success) setUnlocked(true);
      else if (r.error && r.error !== 'user_cancel' && r.error !== 'system_cancel') {
        setMsg('驗證沒有通過，請再試一次。');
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
            <View style={styles.warn}><Text style={styles.warnText}>{t(msg)}</Text></View>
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
        </ScrollView>
      )}
    </View>
  );
}

// 項目名稱維持中文（也是譯文表的鍵），顯示時才過 t()
const EARNINGS: [string, string][] = [
  ['base_salary', '本薪'],
  ['overtime_pay', '加班費'],
  ['attendance_bonus_earned', '全勤獎金'],
  ['role_allowance', '職務加給'],
  ['meal_allowance', '伙食津貼'],
  ['transport_allowance', '交通津貼'],
  ['custom_allowances_total', '其他加給'],
  ['unused_leave_payout', '特休未休折現'],
  ['severance_amount', '資遣費'],
  ['notice_wage', '預告工資'],
];
const DEDUCTIONS: [string, string][] = [
  ['leave_deduction', '請假扣款'],
  ['late_deduction', '遲到扣款'],
  ['labor_ins_employee', '勞保自付'],
  ['health_ins_employee', '健保自付'],
  ['legal_deduction_total', '法定扣款'],
];

function SalaryList() {
  const t = useT();
  const api = useApi();
  const q = useAsync(() => api.payrollRecords(), []);
  if (q.loading) return <Loading />;
  const rows = [...(q.data ?? [])].sort((a, b) => String(b.pay_period).localeCompare(String(a.pay_period)));
  if (!rows.length) return <EmptyState title={t('尚無薪資紀錄')} hint={t('結算後會出現在這裡')} />;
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
  const [open, setOpen] = useState(!!open0);
  const gross = num(r.gross_salary);
  const totalDed = num(r.total_deductions);
  const sumIn = EARNINGS.reduce((a, [k]) => a + num(r[k]), 0);
  const sumOut = DEDUCTIONS.reduce((a, [k]) => a + num(r[k]), 0);

  return (
    <SoftCard onPress={() => setOpen(!open)}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={styles.period}>{String(r.pay_period ?? '')}</Text>
            {r.is_final_settlement === true ? <StatusChip label={t('離職結算')} color={C.warning} /> : null}
          </View>
          <Text style={styles.net}>{money(r.net_salary)}</Text>
        </View>
        <Text style={{ fontSize: 20, color: C.textMuted }}>{open ? '▲' : '▼'}</Text>
      </View>
      {open ? (
        <View style={{ marginTop: 14 }}>
          <View style={styles.divider} />
          {EARNINGS.map(([k, label]) => <Row key={k} label={t(label)} v={r[k]} />)}
          <Row label={t('其他項目')} v={gross - sumIn} />
          <Row label={t('應發合計')} v={gross} bold />
          <View style={{ height: 10 }} />
          {DEDUCTIONS.map(([k, label]) => <Row key={k} label={t(label)} v={r[k]} minus />)}
          <Row label={t('其他扣款')} v={totalDed - sumOut} minus />
          <Row label={t('扣款合計')} v={totalDed} minus bold />
          <View style={styles.divider} />
          <Row label={t('實發薪資')} v={r.net_salary} bold big />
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
      <Text style={{ flexShrink: 1, marginRight: 12, fontSize: big ? 16 : 14.5, fontWeight: bold ? '700' : '500', color: bold ? C.text : C.textSecondary }}>{label}</Text>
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
  period: { fontSize: 13.5, fontWeight: '600', color: C.textMuted },
  net: { fontSize: 27, fontWeight: '800', color: C.text, letterSpacing: -1, marginTop: 6 },
  divider: { height: 1, backgroundColor: C.border, marginVertical: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
});
