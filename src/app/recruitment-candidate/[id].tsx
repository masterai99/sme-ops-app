import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, Eyebrow, InfoRow, Loading, SoftCard, StatusChip } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 候選人明細 —— 對齊 LIFF RecruitmentCandidate（liff_get_candidate_detail）。
// 基本資料 + 標籤 + 歷次面試（我負責的那場可點進去評核）。
const STAGE_COLOR: Record<string, string> = {
  投遞: C.textMuted, 篩選中: C.purple, 面試中: C.accent, 待錄取決定: C.orange,
  錄取簽核中: C.orange, 已錄取: C.green, 待報到: C.green, 已報到: C.green,
  淘汰: C.red, 婉拒: C.red, 人才庫: C.textMuted,
};

export default function CandidateScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const api = useApi();
  const router = useRouter();
  const detail = useAsync(() => api.candidateDetail(Number(id)), [id]);
  const d: any = detail.data;

  if (detail.loading) return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: 70 }}><Loading /></View>;
  if (!d || d.error) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <BackHeader title="候選人" />
        <Text style={styles.err}>{d?.error === 'forbidden' ? '無權查看' : '找不到候選人'}</Text>
      </View>
    );
  }

  const c = d.candidate ?? {};
  const job = d.job ?? null;
  const interviews: any[] = d.interviews ?? [];
  const tags: string[] = Array.isArray(c.tags) ? c.tags : [];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="候選人" />
      <View style={{ paddingHorizontal: 18 }}>
        <SoftCard colors={C.greenCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.name}>{c.name}</Text>
            <View style={{ flex: 1 }} />
            {c.stage ? <StatusChip label={String(c.stage)} color={STAGE_COLOR[c.stage] || C.textMuted} /> : null}
          </View>
          {job ? <Text style={styles.job}>{[job.title, job.dept, job.location].filter(Boolean).join('　·　')}</Text> : null}
          {tags.length > 0 ? (
            <View style={styles.tagRow}>
              {tags.map((t) => <Text key={t} style={styles.tag}>{t}</Text>)}
            </View>
          ) : null}
        </SoftCard>

        <SoftCard colors={C.plainCard}>
          <Eyebrow>基本資料</Eyebrow>
          <View style={{ height: 8 }} />
          {c.phone ? <InfoRow label="電話" value={String(c.phone)} /> : null}
          {c.email ? <InfoRow label="Email" value={String(c.email)} /> : null}
          {c.source ? <InfoRow label="來源" value={String(c.source)} /> : null}
          {c.created_at ? <InfoRow label="建立" value={String(c.created_at).slice(0, 10)} /> : null}
          {c.notes ? <Text style={styles.notes}>{String(c.notes)}</Text> : null}
        </SoftCard>

        <Eyebrow>面試紀錄（{interviews.length}）</Eyebrow>
        <View style={{ height: 8 }} />
        {interviews.length === 0 ? (
          <Text style={styles.muted}>尚無面試安排</Text>
        ) : (
          interviews.map((iv) => {
            const canEval = iv.is_mine && (iv.result === '待定' || !iv.result);
            return (
              <Pressable key={iv.id} disabled={!iv.is_mine} onPress={() => iv.is_mine && router.push(`/recruitment-interview/${iv.id}` as any)}>
                <SoftCard colors={C.plainCard}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={styles.ivRound}>{iv.round}</Text>
                    <View style={{ flex: 1 }} />
                    {iv.result && iv.result !== '待定' ? (
                      <StatusChip label={String(iv.result)} color={iv.result === '通過' ? C.green : iv.result === '不通過' ? C.red : C.textMuted} />
                    ) : canEval ? <StatusChip label="待打分" color={C.orange} /> : null}
                  </View>
                  <Text style={styles.ivSub}>
                    {[iv.interviewer_name ? `面試官 ${iv.interviewer_name}` : null, iv.scheduled_at ? fmtDt(iv.scheduled_at) : null,
                      iv.score ? `評分 ${iv.score}` : null].filter(Boolean).join('　·　')}
                  </Text>
                  {canEval ? <Text style={styles.evalHint}>點擊填寫評核 →</Text> : null}
                </SoftCard>
              </Pressable>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

function fmtDt(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  const p = (x: number) => String(x).padStart(2, '0');
  return `${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

const styles = StyleSheet.create({
  err: { fontSize: 14, color: C.textMuted, textAlign: 'center', marginTop: 50 },
  name: { fontSize: 19, fontWeight: '800', color: C.text },
  job: { fontSize: 13, color: C.textSecondary, marginTop: 6 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 10 },
  tag: { fontSize: 11, fontWeight: '600', color: C.accent, backgroundColor: C.accentDim, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  notes: { fontSize: 13.5, color: C.textSecondary, lineHeight: 20, marginTop: 8 },
  muted: { fontSize: 13, color: C.textMuted, marginBottom: 8 },
  ivRound: { fontSize: 15, fontWeight: '700', color: C.text },
  ivSub: { fontSize: 12, color: C.textMuted, marginTop: 4 },
  evalHint: { fontSize: 12, color: C.orange, fontWeight: '700', marginTop: 6 },
});
