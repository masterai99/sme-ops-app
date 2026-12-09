import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { BackHeader, Eyebrow, Loading, PillButton, SoftCard } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 課程內頁 —— 對齊 LIFF TrainingCourse.jsx。
// view: list(總覽) / lesson(單元：文字/影片/PDF/作業) / quiz(測驗) / result(結果)。
type V = 'list' | 'lesson' | 'quiz' | 'result';
type Q = { type?: string; question?: string; options?: string[]; answer_index?: number; answer_indices?: number[]; points?: number };

const qType = (q: Q) => q.type || 'single';
function isCorrect(q: Q, ans: any): boolean {
  if (qType(q) === 'multiple') {
    const c = [...(q.answer_indices ?? [])].sort((a, b) => a - b);
    const g = Array.isArray(ans) ? [...ans].sort((a, b) => a - b) : [];
    return c.length > 0 && c.length === g.length && c.every((v, k) => v === g[k]);
  }
  return ans === q.answer_index;
}

export default function CourseScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const courseId = Number(id);
  const api = useApi();
  const router = useRouter();

  const detail = useAsync(() => api.courseDetail(courseId), [courseId]);
  const d: any = detail.data;

  const [view, setView] = useState<V>('list');
  const [lesson, setLesson] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<number, any>>({});
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  if (detail.loading) return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: 70 }}><Loading /></View>;
  if (!d || d.ok === false) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <BackHeader title="教育訓練" />
        <Text style={styles.err}>{d?.error ? String(d.error) : '找不到課程'}</Text>
      </View>
    );
  }

  const course = d.course ?? {};
  const enrollment = d.enrollment ?? null;
  const sections: any[] = d.sections ?? [];
  const progress: Record<string, any> = d.progress ?? {};
  const submissions: Record<string, any> = d.submissions ?? {};
  const lessons = sections.flatMap((s) => s.lessons ?? []);
  const doneCount = lessons.filter((l) => progress[l.id]?.completed).length;
  const pct = lessons.length ? Math.round((doneCount / lessons.length) * 100) : 0;
  const nextLesson = lessons.find((l) => !progress[l.id]?.completed) ?? lessons[0];
  const isPhysical = course.delivery_mode === '實體';
  const passing = course.passing_score || 80;

  const reload = () => detail.reload();

  const doEnroll = async () => {
    setBusy(true);
    const err = await api.enrollCourse(courseId);
    setBusy(false);
    if (err) Alert.alert('報名失敗', err === 'ALREADY_ENROLLED' ? '你已經報名過了' : err);
    else reload();
  };

  const openLesson = (l: any) => {
    setLesson(l); setAnswers({}); setResult(null);
    setView(l.type === 'quiz' ? 'quiz' : 'lesson');
  };

  const markComplete = async () => {
    if (busy || !lesson) return;
    setBusy(true);
    const r: any = await api.completeLesson(Number(lesson.id));
    setBusy(false);
    if (!r?.ok) { Alert.alert('操作失敗', r?.error ?? ''); return; }
    if (r.course_completed) { setResult({ courseCompleted: true, tier: r.tier }); setView('result'); return; }
    reload(); setView('list');
  };

  const uploadAssignment = async () => {
    if (busy || !lesson) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert('需要相簿權限'); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.6, mediaTypes: ['images'] });
    if (res.canceled || !res.assets?.[0]?.base64) return;
    const a = res.assets[0];
    setBusy(true);
    const err = await api.submitAssignment(Number(lesson.id), {
      base64: a.base64!, name: a.fileName || `assignment-${Date.now()}.jpg`, mime: a.mimeType || 'image/jpeg',
    });
    setBusy(false);
    if (err) { Alert.alert('上傳失敗', err); return; }
    setResult({ pending: true }); setView('result');
  };

  // 測驗作答
  const questions: Q[] = Array.isArray(lesson?.quiz_data) ? lesson.quiz_data : [];
  const hasEssay = questions.some((q) => qType(q) === 'essay');
  const selectAns = (i: number, oi: number) => {
    const q = questions[i];
    if (qType(q) === 'multiple') {
      setAnswers((p) => {
        const cur = new Set<number>(Array.isArray(p[i]) ? p[i] : []);
        cur.has(oi) ? cur.delete(oi) : cur.add(oi);
        return { ...p, [i]: [...cur].sort((a, b) => a - b) };
      });
    } else setAnswers((p) => ({ ...p, [i]: oi }));
  };
  const setEssay = (i: number, t: string) => setAnswers((p) => ({ ...p, [i]: t }));
  const isAnsweredQ = (q: Q, i: number) =>
    qType(q) === 'essay' ? typeof answers[i] === 'string' && answers[i].trim().length > 0
      : qType(q) === 'multiple' ? Array.isArray(answers[i]) && answers[i].length > 0
      : answers[i] !== undefined;

  const submitQuiz = async () => {
    if (!questions.every(isAnsweredQ)) { Alert.alert('請回答所有題目'); return; }
    const totalP = questions.reduce((s, q) => s + (q.points || 1), 0);
    const autoP = questions.reduce((s, q, i) => s + (qType(q) !== 'essay' && isCorrect(q, answers[i]) ? (q.points || 1) : 0), 0);
    setBusy(true);
    if (hasEssay) {
      const answerArr = questions.map((q, i) => answers[i] ?? null);
      const r: any = await api.submitQuizReview(Number(lesson.id), answerArr, autoP, totalP);
      setBusy(false);
      if (!r?.ok) { Alert.alert('提交失敗', r?.error ?? ''); return; }
      setResult({ pending: true }); setView('result'); return;
    }
    const score = totalP ? Math.round((autoP / totalP) * 100) : 0;
    const passed = score >= passing;
    const r: any = await api.submitQuiz(Number(lesson.id), score, passed);
    setBusy(false);
    if (!r?.ok) { Alert.alert('提交失敗', r?.error ?? ''); return; }
    setResult({ score, passed, courseCompleted: r.course_completed, tier: r.tier }); setView('result');
  };

  // ───────── 結果頁 ─────────
  if (view === 'result') {
    const pending = result?.pending;
    const tierIcon = ({ 金: '🥇', 銀: '🥈', 銅: '🥉' } as any)[result?.tier] || '🎓';
    return (
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
        <BackHeader title="教育訓練" />
        <View style={styles.center}>
          <Text style={{ fontSize: 60 }}>{pending ? '📝' : result.courseCompleted ? tierIcon : result.passed ? '✅' : '❌'}</Text>
          <Text style={styles.resultTitle}>
            {pending ? '已提交，等待批閱' : result.courseCompleted ? '恭喜完成整門課程！' : result.passed ? '測驗通過！' : '未達標準'}
          </Text>
          {pending ? <Text style={styles.resultSub}>此測驗含申論題，需管理者人工批閱，批閱完成後才會計算成績。</Text> : null}
          {result?.score != null ? <Text style={styles.resultSub}>得分 {result.score} 分（及格 {passing} 分）</Text> : null}
          {result?.courseCompleted ? <Text style={[styles.resultSub, { color: C.green, fontWeight: '700' }]}>已獲得 {result.tier} 級結業證書</Text> : null}
          <View style={{ height: 20 }} />
          {!pending && !result.passed && !result.courseCompleted && lesson?.type === 'quiz' ? (
            <PillButton label="重新作答" expand onPress={() => { setAnswers({}); setResult(null); setView('quiz'); }} />
          ) : null}
          <View style={{ height: 10 }} />
          <PillButton label="返回課程" expand onPress={() => { reload(); setView('list'); }} />
        </View>
      </ScrollView>
    );
  }

  // ───────── 測驗頁 ─────────
  if (view === 'quiz' && lesson) {
    const submitted = submissions[lesson.id]?.status === 'submitted' && !progress[lesson.id]?.completed;
    return (
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
        <SubHeader title="返回課程" onBack={() => setView('list')} />
        <View style={{ paddingHorizontal: 18 }}>
          <Text style={styles.lessonTitle}>{lesson.title}</Text>
          <Text style={styles.lessonMeta}>共 {questions.length} 題・及格 {passing} 分</Text>
          {submitted ? (
            <SoftCard colors={C.plainCard}><Text style={styles.note}>📝 已提交，批閱中 —— 管理者評分後才會計算成績。</Text></SoftCard>
          ) : questions.length === 0 ? (
            <SoftCard colors={C.plainCard}><Text style={styles.note}>此測驗尚未設定題目</Text></SoftCard>
          ) : (
            <>
              {questions.map((q, i) => {
                const essay = qType(q) === 'essay';
                const multi = qType(q) === 'multiple';
                const typeLabel = essay ? '申論題・人工批閱' : multi ? '複選・可多選' : qType(q) === 'truefalse' ? '是非題' : '單選題';
                return (
                  <SoftCard key={i} colors={C.plainCard}>
                    <Text style={styles.qTitle}>{i + 1}. {q.question}</Text>
                    <Text style={styles.qType}>{typeLabel}</Text>
                    {essay ? (
                      <TextInput
                        value={typeof answers[i] === 'string' ? answers[i] : ''}
                        onChangeText={(t) => setEssay(i, t)}
                        placeholder="請輸入你的作答…" placeholderTextColor={C.textMuted}
                        multiline style={styles.essay} />
                    ) : (q.options ?? []).map((opt, oi) => {
                      const sel = multi ? Array.isArray(answers[i]) && answers[i].includes(oi) : answers[i] === oi;
                      return (
                        <Pressable key={oi} onPress={() => selectAns(i, oi)}
                          style={[styles.opt, { borderColor: sel ? C.accent : C.border, backgroundColor: sel ? C.accentDim : 'transparent' }]}>
                          <View style={[styles.optMark, { borderRadius: multi ? 4 : 9, borderColor: sel ? C.accent : C.border, backgroundColor: sel ? C.accent : 'transparent' }]} />
                          <Text style={[styles.optText, { color: sel ? C.accent : C.textSecondary }]}>{opt}</Text>
                        </Pressable>
                      );
                    })}
                  </SoftCard>
                );
              })}
              {hasEssay ? <Text style={styles.essayNote}>※ 含申論題，提交後需管理者批閱才計成績。</Text> : null}
              <View style={{ marginTop: 6 }}>
                <PillButton label={busy ? '提交中…' : '提交測驗'} expand busy={busy} onPress={submitQuiz} />
              </View>
            </>
          )}
        </View>
      </ScrollView>
    );
  }

  // ───────── 單元頁 ─────────
  if (view === 'lesson' && lesson) {
    const done = progress[lesson.id]?.completed;
    const sub = submissions[lesson.id]?.status;
    return (
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
        <SubHeader title="返回課程" onBack={() => setView('list')} />
        <View style={{ paddingHorizontal: 18 }}>
          <Text style={styles.lessonTitle}>{lesson.title}</Text>
          <Text style={styles.lessonMeta}>🕐 {lesson.duration_minutes} 分鐘</Text>

          {lesson.type === 'video' && lesson.content ? (
            <Pressable style={styles.media} onPress={() => Linking.openURL(String(lesson.content))}>
              <Ionicons name="play-circle" size={54} color={C.white} />
              <Text style={styles.mediaText}>點擊播放影片 ↗</Text>
            </Pressable>
          ) : lesson.type === 'pdf' ? (
            lesson.content ? (
              <Pressable style={[styles.media, { backgroundColor: C.accent }]} onPress={() => Linking.openURL(String(lesson.content))}>
                <Ionicons name="document-text" size={44} color={C.white} />
                <Text style={styles.mediaText}>開啟 PDF ↗</Text>
              </Pressable>
            ) : <SoftCard colors={C.plainCard}><Text style={styles.note}>此單元尚無 PDF</Text></SoftCard>
          ) : lesson.type === 'assignment' ? (
            <>
              <SoftCard colors={C.plainCard}><Text style={styles.body}>{lesson.content || '（此作業尚無說明）'}</Text></SoftCard>
              {done ? (
                <SoftCard colors={C.plainCard}><Text style={[styles.body, { color: C.green, fontWeight: '700' }]}>✓ 作業已通過</Text></SoftCard>
              ) : sub === 'submitted' ? (
                <SoftCard colors={C.plainCard}><Text style={[styles.body, { color: C.orange, fontWeight: '700' }]}>📤 已上傳，批閱中 —— 管理者確認後才算完成。</Text></SoftCard>
              ) : (
                <PillButton label={busy ? '上傳中…' : '📤 上傳作業（拍照 / 選檔）'} expand busy={busy} onPress={uploadAssignment} />
              )}
              <Text style={styles.hint}>支援照片，上限約 50MB。</Text>
            </>
          ) : (
            <SoftCard colors={C.plainCard}><Text style={styles.body}>{lesson.content || '（此單元尚無內容）'}</Text></SoftCard>
          )}

          {lesson.type !== 'assignment' ? (
            <View style={{ marginTop: 12 }}>
              <PillButton label={done ? '✓ 已完成' : busy ? '處理中…' : '標記完成'} expand busy={busy} disabled={done} onPress={markComplete} />
            </View>
          ) : null}
        </View>
      </ScrollView>
    );
  }

  // ───────── 課程總覽 ─────────
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="教育訓練" />
      <View style={{ paddingHorizontal: 18 }}>
        <SoftCard colors={C.greenCard}>
          <Text style={styles.courseTitle}>{course.title}</Text>
          {course.description ? <Text style={styles.courseDesc}>{course.description}</Text> : null}
          <View style={styles.tagRow}>
            {course.category ? <Text style={styles.tag}>● {course.category}</Text> : null}
            {course.estimated_hours ? <Text style={styles.tag}>⏱ {course.estimated_hours}h</Text> : null}
            {course.is_required ? <Text style={[styles.tag, { color: C.danger }]}>必修</Text> : null}
          </View>

          {enrollment ? (
            <>
              {!isPhysical && lessons.length > 0 ? (
                <View style={{ marginTop: 14 }}>
                  <Text style={styles.progLabel}>{doneCount}/{lessons.length} 單元完成</Text>
                  <View style={styles.progTrack}><View style={[styles.progFill, { width: `${pct}%` }]} /></View>
                </View>
              ) : null}
              {nextLesson && !isPhysical ? (
                <View style={{ marginTop: 14 }}>
                  <PillButton
                    label={enrollment.status === '已完成' ? '重新觀看' : doneCount > 0 ? '繼續學習' : '開始學習'}
                    expand onPress={() => openLesson(nextLesson)} />
                </View>
              ) : null}
            </>
          ) : (
            <View style={{ marginTop: 14 }}>
              <PillButton label={busy ? '報名中…' : '立即報名'} expand busy={busy} onPress={doEnroll} />
            </View>
          )}
        </SoftCard>

        {isPhysical ? (
          <SoftCard colors={C.plainCard}>
            <Text style={styles.body}>此為實體課程，由講師現場點名簽到，簽到後即完成。</Text>
          </SoftCard>
        ) : (
          sections.map((sec) => (
            <View key={sec.id} style={{ marginBottom: 6 }}>
              <Eyebrow>{sec.title}</Eyebrow>
              <View style={{ height: 6 }} />
              {(sec.lessons ?? []).map((l: any) => {
                const dn = progress[l.id]?.completed;
                const pend = !dn && submissions[l.id]?.status === 'submitted';
                const icon = l.type === 'video' ? 'play' : l.type === 'quiz' ? 'create' : l.type === 'assignment' ? 'cloud-upload' : 'document-text';
                return (
                  <Pressable key={l.id} disabled={!enrollment} onPress={() => enrollment && openLesson(l)}
                    style={[styles.lessonRow, { opacity: enrollment ? 1 : 0.55 }]}>
                    <Ionicons name={icon as any} size={18} color={dn ? C.green : C.textMuted} />
                    <Text style={[styles.lessonRowText, { color: dn ? C.green : C.text }]} numberOfLines={1}>{l.title}</Text>
                    {dn ? <Ionicons name="checkmark-circle" size={18} color={C.green} />
                      : pend ? <Text style={styles.pending}>批閱中</Text>
                      : <Text style={styles.min}>{l.duration_minutes}分</Text>}
                  </Pressable>
                );
              })}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function SubHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.subHeader}>
      <Pressable onPress={onBack} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Ionicons name="arrow-back" size={22} color={C.text} />
        <Text style={styles.subHeaderText}>{title}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  err: { fontSize: 14, color: C.textMuted, textAlign: 'center', marginTop: 50 },
  center: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 30 },
  resultTitle: { fontSize: 20, fontWeight: '800', color: C.text, marginTop: 12, marginBottom: 6, textAlign: 'center' },
  resultSub: { fontSize: 14, color: C.textSecondary, lineHeight: 21, textAlign: 'center', marginTop: 4 },
  subHeader: { paddingTop: 54, paddingBottom: 10, paddingHorizontal: 18 },
  subHeaderText: { fontSize: 16, fontWeight: '700', color: C.text },
  lessonTitle: { fontSize: 19, fontWeight: '800', color: C.text, marginTop: 4 },
  lessonMeta: { fontSize: 12.5, color: C.textMuted, marginTop: 4, marginBottom: 14 },
  body: { fontSize: 15, color: C.textSecondary, lineHeight: 24 },
  note: { fontSize: 14, color: C.textSecondary, lineHeight: 21 },
  hint: { fontSize: 12, color: C.textMuted, marginTop: 8 },
  media: { height: 190, borderRadius: 14, backgroundColor: '#1A1A1A', alignItems: 'center', justifyContent: 'center', gap: 8 },
  mediaText: { color: C.white, fontSize: 13, fontWeight: '700' },
  qTitle: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 4 },
  qType: { fontSize: 11, color: C.textMuted, marginBottom: 10 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingHorizontal: 12, marginBottom: 6, borderRadius: 10, borderWidth: 1 },
  optMark: { width: 16, height: 16, borderWidth: 2 },
  optText: { fontSize: 14, flex: 1 },
  essay: { borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 12, fontSize: 14, color: C.text, minHeight: 100, textAlignVertical: 'top' },
  essayNote: { fontSize: 12, color: C.textMuted, marginHorizontal: 4, marginBottom: 8 },
  courseTitle: { fontSize: 18, fontWeight: '800', color: C.text },
  courseDesc: { fontSize: 13.5, color: C.textSecondary, marginTop: 6, lineHeight: 20 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
  tag: { fontSize: 12, color: C.textMuted },
  progLabel: { fontSize: 12, color: C.textMuted, marginBottom: 4 },
  progTrack: { height: 6, backgroundColor: C.surfaceAlt, borderRadius: 3, overflow: 'hidden' },
  progFill: { height: '100%', backgroundColor: C.accent, borderRadius: 3 },
  lessonRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, paddingHorizontal: 14, marginBottom: 6, borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  lessonRowText: { flex: 1, fontSize: 14, fontWeight: '600' },
  pending: { fontSize: 12, fontWeight: '700', color: C.orange },
  min: { fontSize: 12, color: C.textMuted },
});
