import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, Loading, SoftCard, StatusChip } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 教育訓練。可報名課程 / 我的課程（點進去上課）/ 結業證書。
export default function TrainingScreen() {
  const api = useApi();
  const router = useRouter();
  const [tab, setTab] = useState<'courses' | 'mine' | 'certs'>('courses');
  const courses = useAsync(() => api.trainingCourses(), []);
  const mine = useAsync(() => api.myEnrollments(), []);
  const certs = useAsync(() => api.myCertificates(), []);
  const [busyId, setBusyId] = useState<number | null>(null);

  const open = (courseId: number) => router.push(`/training-course/${courseId}` as any);

  const cancel = (e: Record<string, any>) => {
    const id = Number(e.id);
    Alert.alert('取消報名？', String(e.course_title ?? ''), [
      { text: '不取消', style: 'cancel' },
      {
        text: '取消報名', style: 'destructive',
        onPress: async () => {
          setBusyId(id);
          const err = await api.cancelEnrollment(id);
          setBusyId(null);
          if (err) Alert.alert('取消失敗', err === 'CANNOT_CANCEL' ? '已開始或結束的課程無法取消' : err);
          else { courses.reload(); mine.reload(); }
        },
      },
    ]);
  };

  const summary = mine.data?.summary ?? {};

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="教育訓練" />
      <View style={{ paddingHorizontal: 18 }}>
        <View style={styles.tabs}>
          <TabBtn label="可報名課程" on={tab === 'courses'} onPress={() => setTab('courses')} />
          <TabBtn label="我的課程" on={tab === 'mine'} onPress={() => setTab('mine')} />
          <TabBtn label="證書" on={tab === 'certs'} onPress={() => setTab('certs')} />
        </View>

        {tab === 'courses' ? (
          courses.loading ? <Loading /> : (courses.data ?? []).length === 0 ? (
            <EmptyState title="目前沒有開放的課程" hint="有新課程時會出現在這裡" />
          ) : (
            (courses.data ?? []).map((c) => <CourseCard key={String(c.id)} c={c} onOpen={() => open(Number(c.id))} />)
          )
        ) : tab === 'mine' ? (
          mine.loading ? <Loading /> : (
            <>
              {num(summary.total) > 0 ? (
                <View style={{ flexDirection: 'row', gap: 10, marginBottom: 6 }}>
                  <Stat label="進行中" value={String(num(summary.in_progress))} />
                  <Stat label="已完成" value={String(num(summary.completed))} />
                  <Stat label="總時數" value={trim(num(summary.total_hours))} />
                </View>
              ) : null}
              {(mine.data?.enrollments ?? []).length === 0 ? (
                <EmptyState title="還沒有報名任何課程" hint="到「可報名課程」選一門開始" />
              ) : (
                (mine.data?.enrollments ?? []).map((e) => (
                  <EnrollCard key={String(e.id)} e={e} busy={busyId === Number(e.id)}
                    onOpen={() => open(Number(e.course_id ?? e.id))} onCancel={() => cancel(e)} />
                ))
              )}
            </>
          )
        ) : (
          certs.loading ? <Loading /> : (certs.data ?? []).length === 0 ? (
            <EmptyState title="還沒有結業證書" hint="完成課程並通過測驗即可取得" />
          ) : (
            (certs.data ?? []).map((c, i) => <CertCard key={i} c={c} />)
          )
        )}
      </View>
    </ScrollView>
  );
}

function CourseCard({ c, onOpen }: { c: Record<string, any>; onOpen: () => void }) {
  const enrolled = c.i_enrolled === true || c.my_status;
  return (
    <Pressable onPress={onOpen}>
      <SoftCard colors={C.plainCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {c.category ? <StatusChip label={String(c.category)} color={C.info} /> : null}
          <View style={{ flex: 1 }} />
          {c.is_required ? <StatusChip label="必修" color={C.danger} /> : null}
        </View>
        <Text style={styles.title}>{String(c.title ?? '')}</Text>
        {c.description ? <Text style={styles.desc} numberOfLines={2}>{String(c.description)}</Text> : null}
        <Text style={styles.meta}>
          {[(c.duration_hours ?? c.estimated_hours) ? `${c.duration_hours ?? c.estimated_hours} 小時` : null,
            c.enrolled_count != null ? `已報名 ${c.enrolled_count}` : null].filter(Boolean).join('　·　')}
        </Text>
        <View style={styles.cardFoot}>
          {enrolled ? <StatusChip label="已報名" color={C.accent} /> : <Text style={styles.cta}>查看課程 ›</Text>}
        </View>
      </SoftCard>
    </Pressable>
  );
}

function EnrollCard({ e, busy, onOpen, onCancel }: { e: Record<string, any>; busy: boolean; onOpen: () => void; onCancel: () => void }) {
  const status = String(e.status ?? '');
  const canCancel = status === '已報名';
  return (
    <Pressable onPress={onOpen}>
      <SoftCard colors={C.plainCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={styles.title}>{String(e.course_title ?? '')}</Text>
          <View style={{ flex: 1 }} />
          <StatusChip label={statusLabel(status)} color={statusColor(status)} />
        </View>
        <Text style={styles.meta}>
          {[e.category, e.score != null ? `成績 ${e.score}` : null, e.completed_at ? `完成 ${String(e.completed_at).slice(0, 10)}` : null]
            .filter(Boolean).join('　·　')}
        </Text>
        <View style={styles.cardFoot}>
          <Text style={styles.cta}>繼續學習 ›</Text>
          <View style={{ flex: 1 }} />
          {canCancel ? (
            <Pressable onPress={onCancel} hitSlop={8} disabled={busy}>
              <Text style={styles.cancel}>{busy ? '取消中…' : '取消報名'}</Text>
            </Pressable>
          ) : null}
        </View>
      </SoftCard>
    </Pressable>
  );
}

function CertCard({ c }: { c: Record<string, any> }) {
  const tier = String(c.tier ?? '');
  const icon = ({ 金: '🥇', 銀: '🥈', 銅: '🥉' } as any)[tier] || '🎓';
  return (
    <SoftCard colors={C.plainCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ fontSize: 34 }}>{icon}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{String(c.course_title ?? c.title ?? '結業證書')}</Text>
          <Text style={styles.meta}>
            {[tier ? `${tier} 級` : null, c.score != null ? `成績 ${c.score}` : null,
              c.issued_at ? `發證 ${String(c.issued_at).slice(0, 10)}` : null].filter(Boolean).join('　·　')}
          </Text>
        </View>
      </View>
    </SoftCard>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <SoftCard padded={false} style={{ padding: 14 }}>
        <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.textMuted }}>{label}</Text>
        <Text style={{ fontSize: 22, fontWeight: '700', color: C.text, marginTop: 8 }}>{value}</Text>
      </SoftCard>
    </View>
  );
}

function TabBtn({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tab, on && { backgroundColor: C.text }]}>
      <Text style={{ fontSize: 13.5, fontWeight: '700', color: on ? C.white : C.textSecondary }}>{label}</Text>
    </Pressable>
  );
}

function statusLabel(s: string): string {
  if (s === '已完成' || s === 'completed') return '已完成';
  if (s === 'in_progress' || s === '進行中') return '進行中';
  if (s === '未通過' || s === 'failed') return '未通過';
  if (s === '已報名' || s === 'enrolled') return '已報名';
  return s || '—';
}
function statusColor(s: string): string {
  if (s === '已完成' || s === 'completed') return C.accent;
  if (s === '未通過' || s === 'failed') return C.danger;
  return C.warning;
}
function num(v: any): number { const n = typeof v === 'number' ? v : parseFloat(String(v ?? 0)); return Number.isFinite(n) ? n : 0; }
function trim(v: number): string { return Number.isInteger(v) ? String(v) : v.toFixed(1); }

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 14, marginTop: 4 },
  tab: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  title: { fontSize: 16.5, fontWeight: '700', color: C.text, marginTop: 10 },
  desc: { fontSize: 13.5, color: C.textSecondary, marginTop: 6, lineHeight: 20 },
  meta: { fontSize: 12.5, color: C.textMuted, marginTop: 8 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  cta: { fontSize: 13.5, fontWeight: '700', color: C.accent },
  cancel: { fontSize: 13, fontWeight: '700', color: C.danger },
});
