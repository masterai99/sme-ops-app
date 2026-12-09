import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, Loading, SoftCard } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 招募管理（面試官 / 招募者）—— 對齊 LIFF RecruitmentHub（liff_get_recruitment_hub）。
// 待打分的面試（最高優先）→ 即將到來的面試 → 我的候選人。唯讀清單，點進去評核 / 看明細。
const STAGE_COLOR: Record<string, string> = {
  投遞: C.textMuted, 篩選中: C.purple, 面試中: C.accent, 待錄取決定: C.orange,
  錄取簽核中: C.orange, 已錄取: C.green, 待報到: C.green, 已報到: C.green,
  淘汰: C.red, 婉拒: C.red, 人才庫: C.textMuted,
};

export default function RecruitmentScreen() {
  const api = useApi();
  const router = useRouter();
  const q = useAsync(() => api.recruitmentHub(), []);
  const d: any = q.data;

  const upcoming: any[] = d?.upcoming_interviews ?? [];
  const pending: any[] = d?.past_pending_eval ?? [];
  const cands: any[] = d?.my_candidates ?? [];
  const empty = !upcoming.length && !pending.length && !cands.length;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="招募管理" />
      <View style={{ paddingHorizontal: 18 }}>
        {q.loading ? <Loading /> : d?.error ? (
          <Text style={styles.err}>{d.error === 'unauthorized' ? '沒有招募權限' : '載入失敗'}</Text>
        ) : empty ? (
          <EmptyState title="目前沒有相關的招募任務" hint="有待打分或即將到來的面試會列在這裡" />
        ) : (
          <>
            {pending.length > 0 ? (
              <Section icon="alert-circle" color={C.orange} title={`待打分的面試（${pending.length}）`}>
                {pending.map((iv) => (
                  <RowCard key={iv.id} onPress={() => router.push(`/recruitment-interview/${iv.id}` as any)}
                    name={iv.candidate_name} right={iv.round} rightColor={C.orange}
                    sub={`${iv.job_title || '—'} · ${fmtDt(iv.scheduled_at)}`} foot="點擊填寫評核 →" footColor={C.orange} />
                ))}
              </Section>
            ) : null}

            {upcoming.length > 0 ? (
              <Section icon="calendar" color={C.accent} title={`即將到來的面試（${upcoming.length}）`}>
                {upcoming.map((iv) => (
                  <RowCard key={iv.id} onPress={() => router.push(`/recruitment-interview/${iv.id}` as any)}
                    name={iv.candidate_name} right={iv.round}
                    sub={iv.job_title || '—'}
                    foot={`🕒 ${fmtDt(iv.scheduled_at)}${iv.location ? `　📍 ${iv.location}` : ''}`} />
                ))}
              </Section>
            ) : null}

            {cands.length > 0 ? (
              <Section icon="people" color={C.purple} title={`我的候選人（${cands.length}）`}>
                {cands.map((c) => (
                  <RowCard key={c.id} onPress={() => router.push(`/recruitment-candidate/${c.id}` as any)}
                    name={c.name} right={c.stage} rightColor={STAGE_COLOR[c.stage] || C.textMuted}
                    sub={`${c.job_title || '—'} · ${String(c.created_at ?? '').slice(0, 10)}`}
                    tags={Array.isArray(c.tags) ? c.tags : []} />
                ))}
              </Section>
            ) : null}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function Section({ icon, color, title, children }: { icon: any; color: string; title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <View style={styles.secHead}>
        <Ionicons name={icon} size={15} color={color} />
        <Text style={[styles.secTitle, { color }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function RowCard({ name, right, rightColor, sub, foot, footColor, tags, onPress }: {
  name: string; right?: string; rightColor?: string; sub?: string; foot?: string; footColor?: string; tags?: string[]; onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress}>
      <SoftCard colors={C.plainCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={styles.name}>{name}</Text>
          <View style={{ flex: 1 }} />
          {right ? <Text style={[styles.right, { color: rightColor ?? C.textMuted }]}>{right}</Text> : null}
        </View>
        {sub ? <Text style={styles.sub}>{sub}</Text> : null}
        {foot ? <Text style={[styles.foot, footColor ? { color: footColor, fontWeight: '700' } : null]}>{foot}</Text> : null}
        {tags && tags.length > 0 ? (
          <View style={styles.tagRow}>
            {tags.slice(0, 4).map((t) => <Text key={t} style={styles.tag}>{t}</Text>)}
          </View>
        ) : null}
      </SoftCard>
    </Pressable>
  );
}

function fmtDt(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  const wk = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  const p = (x: number) => String(x).padStart(2, '0');
  return `${p(d.getMonth() + 1)}/${p(d.getDate())}(${wk}) ${p(d.getHours())}:${p(d.getMinutes())}`;
}

const styles = StyleSheet.create({
  err: { fontSize: 14, color: C.textMuted, textAlign: 'center', marginTop: 50 },
  secHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8, marginTop: 6 },
  secTitle: { fontSize: 13.5, fontWeight: '700' },
  name: { fontSize: 15, fontWeight: '700', color: C.text },
  right: { fontSize: 12, fontWeight: '700' },
  sub: { fontSize: 11.5, color: C.textMuted, marginTop: 3 },
  foot: { fontSize: 12, color: C.textSecondary, marginTop: 5, fontWeight: '600' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 8 },
  tag: { fontSize: 10.5, fontWeight: '600', color: C.accent, backgroundColor: C.accentDim, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
});
