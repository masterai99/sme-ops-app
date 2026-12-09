import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { BackHeader, Eyebrow, InfoRow, Loading, PillButton, SoftCard } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 面試明細 + 填寫評核 —— 對齊 LIFF RecruitmentInterviewEval。
// 有評核模板 → 多維度星等（加權平均）；無模板 → 單一 1~5 星。結果通過/不通過 + 備註。
type Dim = { key: string; label: string; max?: number; weight?: number };

export default function InterviewEvalScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const interviewId = Number(id);
  const api = useApi();
  const router = useRouter();

  const detail = useAsync(() => api.interviewDetail(interviewId), [interviewId]);
  const d: any = detail.data;

  const [scores, setScores] = useState<Record<string, number>>({});
  const [single, setSingle] = useState(0);
  const [result, setResult] = useState('');
  const [note, setNote] = useState('');
  const [inited, setInited] = useState(false);
  const [busy, setBusy] = useState(false);

  const tpl = d?.evaluation_template;
  const dims: Dim[] = tpl?.dimensions ?? [];
  const iv = d?.interview ?? {};
  const cand = d?.candidate ?? {};

  // 初始化既有評分（只做一次）
  if (d && !d.error && !inited) {
    setScores(iv.scores || {});
    setSingle(iv.score || 0);
    setResult(iv.result === '待定' ? '' : (iv.result || ''));
    setNote(iv.note || '');
    setInited(true);
  }

  const weightedAvg = useMemo(() => {
    if (!dims.length) return 0;
    let sum = 0, w = 0;
    for (const dim of dims) {
      const v = Number(scores[dim.key] || 0);
      const weight = Number(dim.weight || 1);
      if (v > 0) { sum += v * weight; w += weight; }
    }
    return w > 0 ? Math.round((sum / w) * 10) / 10 : 0;
  }, [dims, scores]);

  const finalScore = tpl ? weightedAvg : single;

  const submit = async () => {
    if (!result) { Alert.alert('請選擇結果（通過 / 不通過）'); return; }
    if (tpl && weightedAvg === 0) { Alert.alert('請完成至少一個維度評分'); return; }
    if (!tpl && single === 0) { Alert.alert('請填寫評分'); return; }
    setBusy(true);
    const err = await api.submitInterviewEval(interviewId, tpl ? scores : {}, finalScore, result, note || null);
    setBusy(false);
    if (err) { Alert.alert('送出失敗', err); return; }
    Alert.alert('評核已送出', 'HR 將收到通知', [{ text: '好', onPress: () => router.replace('/recruitment') }]);
  };

  if (detail.loading) return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: 70 }}><Loading /></View>;
  if (!d || d.error) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <BackHeader title="面試評核" />
        <Text style={styles.err}>{d?.error === 'forbidden' ? '你不是這場面試的面試官' : '找不到此面試'}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE + 20 }}>
      <BackHeader title="面試評核" />
      <View style={{ paddingHorizontal: 18 }}>
        <SoftCard colors={C.greenCard}>
          <Text style={styles.candName}>{cand.name}</Text>
          <Text style={styles.candSub}>{[iv.round, d.job?.title].filter(Boolean).join('　·　')}</Text>
          {iv.scheduled_at ? <InfoRow label="面試時間" value={fmtDt(iv.scheduled_at)} /> : null}
          {iv.location ? <InfoRow label="地點" value={String(iv.location)} /> : null}
        </SoftCard>

        {/* 評分 */}
        {tpl ? (
          <SoftCard colors={C.plainCard}>
            <Eyebrow>多維度評核 — {tpl.name}</Eyebrow>
            <View style={{ height: 10 }} />
            {dims.map((dim) => {
              const v = Number(scores[dim.key] || 0);
              const max = dim.max || 5;
              return (
                <View key={dim.key} style={{ marginBottom: 14 }}>
                  <View style={styles.dimHead}>
                    <Text style={styles.dimLabel}>
                      {dim.label}
                      {dim.weight && dim.weight !== 1 ? <Text style={styles.weight}>　權重 ×{dim.weight}</Text> : null}
                    </Text>
                    <Text style={styles.dimScore}>{v} / {max}</Text>
                  </View>
                  <View style={styles.stars}>
                    {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
                      <Pressable key={n} hitSlop={4} onPress={() => setScores((s) => ({ ...s, [dim.key]: v === n ? 0 : n }))}>
                        <Ionicons name={n <= v ? 'star' : 'star-outline'} size={28} color={n <= v ? C.orange : C.border} />
                      </Pressable>
                    ))}
                  </View>
                </View>
              );
            })}
            {weightedAvg > 0 ? (
              <View style={styles.avgBox}><Text style={styles.avgText}>加權平均：{weightedAvg} / 5</Text></View>
            ) : null}
          </SoftCard>
        ) : (
          <SoftCard colors={C.plainCard}>
            <Eyebrow>整體評分（1–5）</Eyebrow>
            <View style={[styles.stars, { justifyContent: 'center', marginTop: 12, gap: 10 }]}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable key={n} hitSlop={4} onPress={() => setSingle(single === n ? 0 : n)}>
                  <Ionicons name={n <= single ? 'star' : 'star-outline'} size={34} color={n <= single ? C.orange : C.border} />
                </Pressable>
              ))}
            </View>
          </SoftCard>
        )}

        {/* 結果 */}
        <SoftCard colors={C.plainCard}>
          <Eyebrow>結果 *</Eyebrow>
          <View style={styles.resultRow}>
            <Pressable onPress={() => setResult('通過')}
              style={[styles.resultBtn, { borderColor: result === '通過' ? C.green : C.border, backgroundColor: result === '通過' ? C.greenDim : 'transparent' }]}>
              <Ionicons name="checkmark" size={18} color={result === '通過' ? C.green : C.textMuted} />
              <Text style={[styles.resultText, { color: result === '通過' ? C.green : C.textSecondary }]}>通過</Text>
            </Pressable>
            <Pressable onPress={() => setResult('不通過')}
              style={[styles.resultBtn, { borderColor: result === '不通過' ? C.red : C.border, backgroundColor: result === '不通過' ? C.redDim : 'transparent' }]}>
              <Ionicons name="close" size={18} color={result === '不通過' ? C.red : C.textMuted} />
              <Text style={[styles.resultText, { color: result === '不通過' ? C.red : C.textSecondary }]}>不通過</Text>
            </Pressable>
          </View>
        </SoftCard>

        {/* 備註 */}
        <SoftCard colors={C.plainCard}>
          <Eyebrow>備註 / 評語</Eyebrow>
          <TextInput value={note} onChangeText={setNote} multiline
            placeholder="可寫優缺點、特別觀察、建議下一輪重點…" placeholderTextColor={C.textMuted}
            style={styles.note} />
        </SoftCard>

        <View style={{ marginTop: 6 }}>
          <PillButton label={busy ? '送出中…' : '送出評核'} expand busy={busy} onPress={submit} />
        </View>
      </View>
    </ScrollView>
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
  candName: { fontSize: 18, fontWeight: '800', color: C.text },
  candSub: { fontSize: 13, color: C.textSecondary, marginTop: 4, marginBottom: 4 },
  dimHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  dimLabel: { fontSize: 14, fontWeight: '600', color: C.text },
  weight: { fontSize: 11, color: C.textMuted, fontWeight: '400' },
  dimScore: { fontSize: 12.5, fontWeight: '700', color: C.accent },
  stars: { flexDirection: 'row', gap: 6 },
  avgBox: { marginTop: 4, padding: 9, borderRadius: 8, backgroundColor: C.accentDim, alignItems: 'flex-end' },
  avgText: { fontSize: 13, fontWeight: '700', color: C.accent },
  resultRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  resultBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 13, borderRadius: 10, borderWidth: 2 },
  resultText: { fontSize: 15, fontWeight: '700' },
  note: { marginTop: 10, borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 12, fontSize: 14, color: C.text, minHeight: 90, textAlignVertical: 'top' },
});
