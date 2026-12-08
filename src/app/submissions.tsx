import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, ChainTimeline, EmptyState, InfoRow, Loading, SectionLabel, SoftCard, StatusChip } from '@/components/kit';
import { useI18n, useT } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 我的申請進度。展開直接給整條簽核鏈 —— 「卡在誰那邊」是送出後
// 唯一真正想知道的事。單據列沒有 total_steps，進度看展開的鏈。
export default function SubmissionsScreen() {
  const api = useApi();
  const q = useAsync(() => api.mySubmissions(), []);
  const t = useT();

  const list = q.data ?? [];
  const isOpen = (r: Record<string, any>) => {
    const s = String(r.status ?? '');
    // 後端狀態是中文，比對用原文
    return s.includes('待') || s.includes('簽核中') || s.includes('申請中'); // i18n-ok
  };
  const pending = list.filter(isOpen);
  const closed = list.filter((r) => !isOpen(r));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title={t('我的申請進度')} />
      <View style={{ paddingHorizontal: 18 }}>
        {q.loading ? <Loading /> : list.length === 0 ? (
          <EmptyState title={t('還沒有送出任何單')} hint={t('從「＋申請」送出後會出現在這裡')} />
        ) : (
          <>
            {pending.length ? <><SectionLabel>{t('處理中')}</SectionLabel>{pending.map((r, i) => <Card key={`p${i}`} r={r} />)}</> : null}
            {closed.length ? <><SectionLabel>{t('已結案')}</SectionLabel>{closed.map((r, i) => <Card key={`c${i}`} r={r} />)}</> : null}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function Card({ r }: { r: Record<string, any> }) {
  const api = useApi();
  const { t, tOr } = useI18n();
  const [open, setOpen] = useState(false);
  const status = String(r.status ?? '');
  const label = tOr(r._label, t('申請'));
  const id = r.id != null ? Number(r.id) : undefined;
  const chainType = r._type as string | undefined;
  const canExpand = chainType && id != null;

  const chain = useAsync(
    () => (open && chainType && id != null ? api.requestChain(chainType, id) : Promise.resolve([])),
    [open]
  );

  return (
    <SoftCard onPress={canExpand ? () => setOpen(!open) : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{label}{id != null ? ` #${id}` : ''}</Text>
          <Text style={styles.when}>{when(r)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <StatusChip label={tOr(status, t('處理中'))} color={statusColor(status)} />
          {canExpand ? <Text style={styles.look}>{open ? t('收合') : t('看簽核進度')}</Text> : null}
        </View>
      </View>
      {open && canExpand ? (
        <View style={{ marginTop: 16 }}>
          <View style={styles.divider} />
          <View style={{ height: 14 }} />

          {/* 申請人自己填的事由 */}
          {reasonText(r) ? <InfoRow label={t('事由')} value={reasonText(r)!} /> : null}

          {/* 駁回理由（存在單據上，與有沒有簽核鏈無關）—— 這才是被退回時最想看的 */}
          {rejectReason(r) ? (
            <View style={styles.rejectBox}>
              <Text style={styles.rejectLabel}>
                {processedBy(r) ? t('退回原因（{who}）', { who: processedBy(r) }) : t('退回原因')}
              </Text>
              <Text style={styles.rejectText}>{rejectReason(r)}</Text>
            </View>
          ) : null}

          {/* 簽核鏈：有快照就畫逐關；舊單沒有就用單據本身的處理結果補一句 */}
          <View style={{ height: 8 }} />
          {chain.loading ? <Loading /> : (chain.data ?? []).length > 0 ? (
            <ChainTimeline steps={chain.data ?? []} />
          ) : processedBy(r) ? (
            <InfoRow label={isApproved(status) ? t('核准人') : t('處理人')} value={processedBy(r)!} />
          ) : (
            <Text style={{ fontSize: 13, color: C.textMuted }}>{t('這張單沒有簽核鏈紀錄')}</Text>
          )}
        </View>
      ) : null}
    </SoftCard>
  );
}

function when(r: Record<string, any>): string {
  for (const k of ['start_date', 'date', 'created_at']) {
    const v = String(r[k] ?? '');
    if (v && v !== 'null') return v.length > 10 ? v.slice(0, 10) : v;
  }
  return '';
}
function rejectReason(r: Record<string, any>): string | null {
  for (const k of ['reject_reason', 'rejection_reason']) {
    const v = String(r[k] ?? '').trim();
    if (v && v !== 'null') return v;
  }
  return null;
}
function reasonText(r: Record<string, any>): string | null {
  const v = String(r.reason ?? '').trim();
  return v && v !== 'null' ? v : null;
}
function processedBy(r: Record<string, any>): string | null {
  const v = String(r.approved_by ?? '').trim();
  return v && v !== 'null' ? v : null;
}
// 後端狀態是中文，比對用原文
function isApproved(s: string): boolean {
  return s.includes('核准') || s.includes('通過'); // i18n-ok
}
function statusColor(s: string): string {
  if (isApproved(s)) return C.accent;
  if (s.includes('退回') || s.includes('駁回')) return C.danger; // i18n-ok
  return C.warning;
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontWeight: '700', color: C.text },
  when: { fontSize: 12.5, color: C.textMuted, marginTop: 3 },
  look: { fontSize: 11.5, color: C.textMuted, marginTop: 5 },
  divider: { height: 1, backgroundColor: C.border },
  rejectBox: { backgroundColor: C.dangerDim, borderRadius: 12, padding: 12, marginTop: 8 },
  rejectLabel: { fontSize: 12, fontWeight: '700', color: C.danger },
  rejectText: { fontSize: 14, color: C.danger, marginTop: 4, lineHeight: 20 },
});
