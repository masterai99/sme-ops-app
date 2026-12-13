import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { BackHeader, EmptyState, Loading, PillButton, SoftCard } from '@/components/kit';
import { useT } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, dimOf, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 換班。從班表點某天進來，列出當天同門市也有班的同事，選一位送出申請。
// 對方同意後還要主管核准（兩段）。
export default function SwapScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const api = useApi();
  const router = useRouter();
  const t = useT();
  const candidates = useAsync(() => (date ? api.swapCandidates(date) : Promise.resolve([])), [date]);

  const [target, setTarget] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (target == null || !date || busy) return;
    setBusy(true);
    const err = await api.requestShiftSwap(target, date, reason.trim() || null);
    setBusy(false);
    if (err) Alert.alert(t('送出失敗'), t(err));
    else {
      const name = (candidates.data ?? []).find((c) => Number(c.emp_id) === target)?.name ?? t('對方');
      Alert.alert(t('換班申請已送出'), t('等 {name} 回覆，同意後再送主管核准', { name: String(name) }));
      router.back();
    }
  };

  // 沒帶日期（直接開 /swap、或連結壞掉）：不要顯示「要換出去的是  這天的班」，
  // 引導回班表點日期
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <BackHeader title={t('申請換班')} />
        <View style={{ padding: 18 }}>
          <EmptyState title={t('從班表點要換的那天')} />
          <PillButton label={t('我的班表')} expand onPress={() => router.replace('/schedule')} />
        </View>
      </View>
    );
  }

  const list = candidates.data ?? [];
  // 日期要粗體，所以把譯文從 {date} 切開
  const [notePre, notePost = ''] = t('要換出去的是 {date} 這天的班。').split('{date}');

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <BackHeader title={t('申請換班')} />
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: NAV_SPACE }}>
        <View style={[styles.note, { backgroundColor: dimOf(C.purple) }]}>
          <Text style={[styles.noteText, { color: C.purple }]}>
            {notePre}<Text style={{ fontWeight: '800' }}>{date}</Text>{notePost}{' '}
            {t('挑一位同門市、當天也有班的同事，對方同意後再送主管核准。')}
          </Text>
        </View>

        <Text style={styles.label}>{t('換給誰')}</Text>
        {candidates.loading ? <Loading /> : list.length === 0 ? (
          <EmptyState title={t('這天沒有可換的同事')} hint={t('同門市且當天也有班的人才能互換')} />
        ) : (
          list.map((c, i) => {
            // 候選人的 id 欄位是 emp_id、班別是 shift（實測，不是 id/shift_label）
            const id = Number(c.emp_id);
            const on = target === id;
            return (
              <Pressable key={`${id}-${i}`} onPress={() => setTarget(id)}>
                <SoftCard colors={on ? C.greenCard : C.plainCard}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={[styles.avatar, { backgroundColor: on ? C.accent : C.accentDim }]}>
                      <Text style={{ fontSize: 17, fontWeight: '700', color: on ? C.white : C.accent }}>
                        {String(c.name ?? '?').slice(0, 1)}
                      </Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.name}>{String(c.name ?? '')}</Text>
                      {c.shift ? <Text style={styles.sub}>{t('當天班別：{shift}', { shift: String(c.shift) })}</Text> : null}
                    </View>
                    {on ? <Text style={{ color: C.accent, fontWeight: '700' }}>✓</Text> : null}
                  </View>
                </SoftCard>
              </Pressable>
            );
          })
        )}

        {list.length ? (
          <>
            <Text style={[styles.label, { marginTop: 10 }]}>{t('原因（選填）')}</Text>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder={t('例：家裡臨時有事')}
              placeholderTextColor={C.textMuted}
              style={styles.input}
            />
            <View style={{ height: 18 }} />
            <PillButton label={t('送出換班申請')} expand busy={busy} disabled={target == null} onPress={submit} />
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { borderRadius: 14, padding: 13, marginBottom: 18 },
  noteText: { fontSize: 13, lineHeight: 21 },
  label: { fontSize: 13.5, fontWeight: '700', color: C.textSecondary, marginBottom: 10 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '700', color: C.text },
  sub: { fontSize: 12.5, color: C.textMuted, marginTop: 2 },
  input: { borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 14, fontSize: 15, color: C.text, backgroundColor: C.surface },
});
