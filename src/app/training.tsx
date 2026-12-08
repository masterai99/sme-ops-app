import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, Loading, PillButton, SectionLabel, SoftCard, StatusChip } from '@/components/kit';
import { useT } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 教育訓練。課程清單可自助報名；我的課程看進度與成績。
export default function TrainingScreen() {
  const t = useT();
  const api = useApi();
  const [tab, setTab] = useState<'courses' | 'mine'>('courses');
  const courses = useAsync(() => api.trainingCourses(), []);
  const mine = useAsync(() => api.myEnrollments(), []);
  const [busyId, setBusyId] = useState<number | null>(null);

  const enroll = (c: Record<string, any>) => {
    const id = Number(c.id);
    Alert.alert(t('報名這門課？'), String(c.title ?? ''), [
      { text: t('取消'), style: 'cancel' },
      {
        text: t('報名'),
        onPress: async () => {
          setBusyId(id);
          const err = await api.enrollCourse(id);
          setBusyId(null);
          if (err) Alert.alert(t('報名失敗'), t(err));
          else { courses.reload(); mine.reload(); }
        },
      },
    ]);
  };

  const summary = mine.data?.summary ?? {};

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title={t('教育訓練')} />
      <View style={{ paddingHorizontal: 18 }}>
        <View style={styles.tabs}>
          <TabBtn label={t('可報名課程')} on={tab === 'courses'} onPress={() => setTab('courses')} />
          <TabBtn label={t('我的課程')} on={tab === 'mine'} onPress={() => setTab('mine')} />
        </View>

        {tab === 'courses' ? (
          courses.loading ? <Loading /> : (courses.data ?? []).length === 0 ? (
            <EmptyState title={t('目前沒有開放的課程')} hint={t('有新課程時會出現在這裡')} />
          ) : (
            (courses.data ?? []).map((c) => <CourseCard key={String(c.id)} c={c} busy={busyId === Number(c.id)} onEnroll={() => enroll(c)} />)
          )
        ) : (
          mine.loading ? <Loading /> : (
            <>
              {num(summary.total) > 0 ? (
                <View style={{ flexDirection: 'row', gap: 10, marginBottom: 6 }}>
                  <Stat label={t('進行中')} value={String(num(summary.in_progress))} />
                  <Stat label={t('已完成')} value={String(num(summary.completed))} />
                  <Stat label={t('總時數')} value={trim(num(summary.total_hours))} />
                </View>
              ) : null}
              {(mine.data?.enrollments ?? []).length === 0 ? (
                <EmptyState title={t('還沒有報名任何課程')} hint={t('到「可報名課程」選一門開始')} />
              ) : (
                (mine.data?.enrollments ?? []).map((e) => <EnrollCard key={String(e.id)} e={e} />)
              )}
            </>
          )
        )}
      </View>
    </ScrollView>
  );
}

function CourseCard({ c, busy, onEnroll }: { c: Record<string, any>; busy: boolean; onEnroll: () => void }) {
  const t = useT();
  const enrolled = c.i_enrolled === true || c.my_status;
  return (
    <SoftCard colors={C.plainCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {c.category ? <StatusChip label={t(String(c.category))} color={C.info} /> : null}
        <View style={{ flex: 1 }} />
        {c.is_required ? <StatusChip label={t('必修')} color={C.danger} /> : null}
      </View>
      <Text style={styles.title}>{String(c.title ?? '')}</Text>
      {c.description ? <Text style={styles.desc}>{String(c.description)}</Text> : null}
      <Text style={styles.meta}>
        {[c.instructor, (c.duration_hours ?? c.estimated_hours) ? t('{n} 小時', { n: c.duration_hours ?? c.estimated_hours }) : null,
          c.enrolled_count != null
            ? t('已報名 {count}', { count: `${c.enrolled_count}${c.max_enrollment ? `/${c.max_enrollment}` : ''}` })
            : null]
          .filter(Boolean).join('　·　')}
      </Text>
      <View style={{ marginTop: 14 }}>
        {enrolled ? <StatusChip label={t('已報名')} color={C.accent} /> : <PillButton label={t('報名')} expand busy={busy} onPress={onEnroll} />}
      </View>
    </SoftCard>
  );
}

function EnrollCard({ e }: { e: Record<string, any> }) {
  const t = useT();
  const status = String(e.status ?? '');
  return (
    <SoftCard colors={C.plainCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[styles.title, { flexShrink: 1, marginRight: 8 }]}>{String(e.course_title ?? '')}</Text>
        <View style={{ flex: 1 }} />
        <StatusChip label={t(statusLabel(status))} color={statusColor(status)} />
      </View>
      <Text style={styles.meta}>
        {[
          e.category ? t(String(e.category)) : null,
          e.instructor,
          e.score != null ? t('成績 {score}', { score: e.score }) : null,
          e.completed_at ? t('完成 {date}', { date: String(e.completed_at).slice(0, 10) }) : null,
        ]
          .filter(Boolean).join('　·　')}
      </Text>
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
      <Text style={{ fontSize: 14, fontWeight: '700', color: on ? C.white : C.textSecondary }}>{label}</Text>
    </Pressable>
  );
}

// 回傳中文（譯文表的鍵），顯示時再過 t()
function statusLabel(s: string): string {
  if (s === 'completed') return '已完成';
  if (s === 'in_progress') return '進行中';
  if (s === 'failed') return '未通過';
  if (s === 'enrolled') return '已報名';
  return s || '—';
}
function statusColor(s: string): string {
  if (s === 'completed') return C.accent;
  if (s === 'failed') return C.danger;
  return C.warning;
}
function num(v: any): number { const n = typeof v === 'number' ? v : parseFloat(String(v ?? 0)); return Number.isFinite(n) ? n : 0; }
function trim(v: number): string { return Number.isInteger(v) ? String(v) : v.toFixed(1); }

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 14, marginTop: 4 },
  tab: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  title: { fontSize: 16.5, fontWeight: '700', color: C.text, marginTop: 10 },
  desc: { fontSize: 13.5, color: C.textSecondary, marginTop: 6, lineHeight: 20 },
  meta: { fontSize: 12.5, color: C.textMuted, marginTop: 8 },
});
