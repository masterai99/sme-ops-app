import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, ChainTimeline, EmptyState, InfoRow, Loading, SectionLabel, SoftCard, StatusChip } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 我的申請進度。展開直接給整條簽核鏈 —— 「卡在誰那邊」是送出後
// 唯一真正想知道的事。單據列沒有 total_steps，進度看展開的鏈。
export default function SubmissionsScreen() {
  const api = useApi();
  const q = useAsync(() => api.mySubmissions(), []);

  const list = q.data ?? [];
  const isOpen = (r: Record<string, any>) => {
    const s = String(r.status ?? '');
    return s.includes('待') || s.includes('簽核中') || s.includes('申請中');
  };
  const pending = list.filter(isOpen);
  const closed = list.filter((r) => !isOpen(r));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="我的申請進度" />
      <View style={{ paddingHorizontal: 18 }}>
        {q.loading ? <Loading /> : list.length === 0 ? (
          <EmptyState title="還沒有送出任何單" hint="從「＋申請」送出後會出現在這裡" />
        ) : (
          <>
            {pending.length ? <><SectionLabel>處理中</SectionLabel>{pending.map((r, i) => <Card key={`p${i}`} r={r} />)}</> : null}
            {closed.length ? <><SectionLabel>已結案</SectionLabel>{closed.map((r, i) => <Card key={`c${i}`} r={r} />)}</> : null}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function Card({ r }: { r: Record<string, any> }) {
  const api = useApi();
  const [open, setOpen] = useState(false);
  const status = String(r.status ?? '');
  const label = String(r._label ?? '申請');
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
          <StatusChip label={status || '處理中'} color={statusColor(status)} />
          {canExpand ? <Text style={styles.look}>{open ? '收合' : '看簽核進度'}</Text> : null}
        </View>
      </View>
      {open && canExpand ? (
        <View style={{ marginTop: 16 }}>
          <View style={styles.divider} />
          <View style={{ height: 14 }} />

          {/* 申請人自己填的事由 */}
          {reasonText(r) ? <InfoRow label="事由" value={reasonText(r)!} /> : null}

          {/* 駁回理由（存在單據上，與有沒有簽核鏈無關）—— 這才是被退回時最想看的 */}
          {rejectReason(r) ? (
            <View style={styles.rejectBox}>
              <Text style={styles.rejectLabel}>退回原因{processedBy(r) ? `（${processedBy(r)}）` : ''}</Text>
              <Text style={styles.rejectText}>{rejectReason(r)}</Text>
            </View>
          ) : null}

          {/* 簽核鏈：有快照就畫逐關；舊單沒有就用單據本身的處理結果補一句 */}
          <View style={{ height: 8 }} />
          {chain.loading ? <Loading /> : (chain.data ?? []).length > 0 ? (
            <ChainTimeline steps={chain.data ?? []} />
          ) : processedBy(r) ? (
            <InfoRow label={status.includes('核准') || status.includes('通過') ? '核准人' : '處理人'} value={processedBy(r)!} />
          ) : (
            <Text style={{ fontSize: 13, color: C.textMuted }}>這張單沒有逐關簽核紀錄</Text>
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
function statusColor(s: string): string {
  if (s.includes('核准') || s.includes('通過')) return C.accent;
  if (s.includes('退回') || s.includes('駁回')) return C.danger;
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
