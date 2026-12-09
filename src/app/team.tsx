import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, Eyebrow, Loading, SoftCard } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 團隊出勤（主管/人資）—— 1:1 對齊 LIFF HrDashboardTab（liff_hr_dashboard）。
// 今日概況(已打卡/遲到/未打卡 + 休假/請假/加班/出差的人) → 需注意(加班近上限/試用期/外籍證件)
// → 本月統計(加班分門市長條 + 請假已核准/申請中)。唯讀，權限/範圍由 RPC 依身分決定。

// 特殊狀態 meta（pending → 虛線框＋半透明）
const STATUS_META: Record<string, { icon: string; label: string; color: string; pending?: boolean }> = {
  leave:            { icon: '🌴', label: '休假', color: C.accent },
  sick:             { icon: '🏥', label: '病假', color: C.orange },
  personal:         { icon: '📋', label: '事假', color: C.yellow },
  overtime:         { icon: '⚡', label: '加班', color: C.purple },
  trip:             { icon: '✈️', label: '出差', color: C.blue },
  leave_pending:    { icon: '🌴', label: '休假·申請中', color: C.accent, pending: true },
  sick_pending:     { icon: '🏥', label: '病假·申請中', color: C.orange, pending: true },
  personal_pending: { icon: '📋', label: '事假·申請中', color: C.yellow, pending: true },
  overtime_pending: { icon: '⚡', label: '加班·申請中', color: C.purple, pending: true },
  trip_pending:     { icon: '✈️', label: '出差·申請中', color: C.blue, pending: true },
};
const LEAVE_KINDS = new Set(['leave', 'sick', 'personal', 'leave_pending', 'sick_pending', 'personal_pending']);

export default function TeamScreen() {
  const api = useApi();
  const q = useAsync(() => api.hrDashboard(null), []);

  const d: any = q.data;
  const ok = d?.ok;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="團隊出勤" />
      <View style={{ paddingHorizontal: 18 }}>
        {q.loading ? (
          <Loading />
        ) : !ok ? (
          <Text style={styles.err}>
            {d?.error === 'FORBIDDEN' ? '沒有權限查看人力儀表板' : '載入失敗，請稍後再試'}
          </Text>
        ) : (
          <Dashboard d={d} />
        )}
      </View>
    </ScrollView>
  );
}

function Dashboard({ d }: { d: any }) {
  const scope = d.scope ?? {};
  const today = d.today ?? {};
  const alerts = d.alerts ?? {};
  const stats = d.stats ?? {};
  const special: any[] = today.special ?? [];

  const otNear: any[] = alerts.ot_near_limit ?? [];
  const probation: any[] = alerts.probation_ending ?? [];
  const permit: any[] = alerts.permit_expiry ?? [];
  const hasAlerts = otNear.length || probation.length || permit.length;

  const otByStore: any[] = stats.ot_by_store ?? [];
  const maxOt = Math.max(1, ...otByStore.map((o) => num(o.hours)));
  const leave = stats.leave ?? {};

  return (
    <>
      <Text style={styles.scope}>{scope.store ?? '—'} · 在職 {num(scope.team_count)} 人</Text>

      {/* A. 今日概況 */}
      <SoftCard colors={C.plainCard}>
        <Eyebrow>👥 今日概況</Eyebrow>
        <View style={styles.pills}>
          <Pill label="已打卡" value={num(today.clocked_in)} color={C.green} />
          <Pill label="遲到" value={num(today.late)} color={num(today.late) > 0 ? C.orange : C.textMuted} />
          {num(today.not_clocked) > 0 ? <Pill label="未打卡" value={num(today.not_clocked)} color={C.red} /> : null}
        </View>
        {special.length > 0 ? (
          <View style={styles.specialGrid}>
            {special.map((p, i) => {
              const m = STATUS_META[p.status] ?? STATUS_META.leave;
              const label = LEAVE_KINDS.has(p.status) && p.type ? (m.pending ? `${p.type}·申請中` : p.type) : m.label;
              return (
                <View
                  key={i}
                  style={[styles.person, m.pending
                    ? { borderWidth: 1.5, borderStyle: 'dashed', borderColor: m.color }
                    : { borderWidth: 1, borderColor: C.border }]}>
                  <View style={[styles.avatar, { backgroundColor: m.color, opacity: m.pending ? 0.6 : 1 }]}>
                    <Text style={styles.avatarText}>{String(p.name ?? '?').charAt(0)}</Text>
                    <Text style={styles.avatarBadge}>{m.icon}</Text>
                  </View>
                  <Text style={styles.personName} numberOfLines={1}>{p.name}</Text>
                  <Text style={[styles.personTag, { color: m.color }]} numberOfLines={1}>{label}</Text>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={styles.muted}>今日無人休假／請假／加班／出差</Text>
        )}
      </SoftCard>

      {/* B. 需注意 */}
      {hasAlerts ? (
        <SoftCard colors={C.plainCard}>
          <Eyebrow>⚠️ 需注意</Eyebrow>
          <View style={{ height: 8 }} />
          {otNear.length > 0 ? (
            <View style={{ marginBottom: 10 }}>
              <Text style={styles.alertHead}>🔥 加班接近上限（本月 ≥36h，法定 46h）</Text>
              {otNear.map((o, i) => (
                <AlertRow key={i} left={o.name} right={`${num(o.hours).toFixed(1)}h`} color={num(o.hours) >= 46 ? C.red : C.orange} />
              ))}
            </View>
          ) : null}
          {probation.length > 0 ? (
            <View style={{ marginBottom: 10 }}>
              <Text style={styles.alertHead}>📅 試用期將到期（7 天內）</Text>
              {probation.map((e, i) => <AlertRow key={i} left={e.name} right={ymd(e.date)} />)}
            </View>
          ) : null}
          {permit.length > 0 ? (
            <View>
              <Text style={styles.alertHead}>🪪 外籍證件將到期（30 天內）</Text>
              {permit.map((e, i) => <AlertRow key={i} left={e.name} right={ymd(e.date)} color={C.orange} />)}
            </View>
          ) : null}
        </SoftCard>
      ) : null}

      {/* C. 本月統計 */}
      <SoftCard colors={C.plainCard}>
        <Eyebrow>📊 本月統計</Eyebrow>
        <View style={{ height: 8 }} />

        <Text style={styles.alertHead}>🔥 加班分門市（共 {num(stats.ot_total_hours).toFixed(0)}h）</Text>
        {otByStore.length > 0 ? otByStore.map((o, i) => (
          <View key={i} style={styles.barRow}>
            <Text style={styles.barLabel} numberOfLines={1}>{o.store}</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${(num(o.hours) / maxOt) * 100}%` }]} />
            </View>
            <Text style={styles.barVal}>{num(o.hours).toFixed(1)}h</Text>
          </View>
        )) : <Text style={[styles.muted, { marginBottom: 8 }]}>本月無加班</Text>}

        <Text style={[styles.alertHead, { marginTop: 14 }]}>🌴 請假</Text>
        <View style={styles.leaveRow}>
          <View style={styles.leaveBox}>
            <Text style={styles.leaveCap}>已核准</Text>
            <Text style={[styles.leaveNum, { color: C.green }]}>{num(leave.approved_days).toFixed(1)} 天</Text>
          </View>
          <View style={[styles.leaveBox, num(leave.pending_days) > 0 ? { borderColor: C.orange } : null]}>
            <Text style={styles.leaveCap}>🔵 申請中</Text>
            <Text style={[styles.leaveNum, { color: num(leave.pending_days) > 0 ? C.orange : C.textMuted }]}>{num(leave.pending_days).toFixed(1)} 天</Text>
            <Text style={styles.leaveSub}>{num(leave.pending_count)} 件待簽</Text>
          </View>
        </View>
      </SoftCard>
    </>
  );
}

function Pill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.pill}>
      <Text style={[styles.pillNum, { color }]}>{value}</Text>
      <Text style={styles.pillLabel}>{label}</Text>
    </View>
  );
}

function AlertRow({ left, right, color }: { left: string; right: string; color?: string }) {
  return (
    <View style={styles.alertRow}>
      <Text style={styles.alertLeft}>{left}</Text>
      <Text style={[styles.alertRight, { color: color ?? C.textSecondary }]}>{right}</Text>
    </View>
  );
}

function num(v: any): number { const n = typeof v === 'number' ? v : parseFloat(String(v ?? 0)); return Number.isFinite(n) ? n : 0; }
function ymd(v: any): string { const s = String(v ?? ''); return s.length >= 10 ? s.slice(0, 10) : s; }

const styles = StyleSheet.create({
  scope: { fontSize: 12, color: C.textMuted, marginTop: 6, marginBottom: 10 },
  err: { fontSize: 13, color: C.textMuted, textAlign: 'center', marginTop: 50, lineHeight: 20 },
  muted: { fontSize: 12.5, color: C.textMuted, lineHeight: 19 },
  pills: { flexDirection: 'row', gap: 8, marginTop: 10 },
  pill: { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: C.surfaceAlt, alignItems: 'center' },
  pillNum: { fontSize: 22, fontWeight: '800' },
  pillLabel: { fontSize: 10.5, color: C.textMuted, marginTop: 2 },
  specialGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  person: { width: 82, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 12, backgroundColor: C.surface },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: C.white, fontWeight: '800', fontSize: 15 },
  avatarBadge: { position: 'absolute', bottom: -4, right: -4, fontSize: 12 },
  personName: { fontSize: 11.5, fontWeight: '700', color: C.text, maxWidth: 74 },
  personTag: { fontSize: 9.5, fontWeight: '700', maxWidth: 74, textAlign: 'center' },
  alertHead: { fontSize: 11.5, color: C.textMuted, marginBottom: 5 },
  alertRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5 },
  alertLeft: { fontSize: 13, color: C.text },
  alertRight: { fontSize: 13, fontWeight: '700' },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  barLabel: { width: 80, fontSize: 12, color: C.textSecondary },
  barTrack: { flex: 1, height: 7, backgroundColor: C.surfaceAlt, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: C.orange, borderRadius: 4 },
  barVal: { width: 48, fontSize: 11, textAlign: 'right', color: C.text },
  leaveRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  leaveBox: { flex: 1, padding: 10, borderRadius: 10, backgroundColor: C.surfaceAlt, borderWidth: 1, borderColor: C.border },
  leaveCap: { fontSize: 11, color: C.textMuted },
  leaveNum: { fontSize: 18, fontWeight: '800', marginTop: 2 },
  leaveSub: { fontSize: 10, color: C.textMuted, marginTop: 1 },
});
