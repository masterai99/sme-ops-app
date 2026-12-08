import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';

import { BackHeader, EmptyState, InfoRow, Loading, PillButton, SoftCard, StatusChip } from '@/components/kit';
import { useI18n } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 待認領代班。別人請假／換班空出來的班，先搶先得。
export default function CoverScreen() {
  const api = useApi();
  const { t, tOr } = useI18n();
  const q = useAsync(() => api.openCoverRequests(), []);
  const [busyId, setBusyId] = useState<number | null>(null);

  const claim = (r: Record<string, any>) => {
    const id = Number(r.id);
    Alert.alert(t('認領這個班？'), `${r.shift_date ?? ''} ${tOr(r.shift_label)}\n${r.store ?? ''}`, [
      { text: t('取消'), style: 'cancel' },
      {
        text: t('認領'),
        onPress: async () => {
          setBusyId(id);
          const err = await api.claimCover(id);
          setBusyId(null);
          if (err) Alert.alert(t('認領失敗'), t(err));
          else { Alert.alert(t('已認領'), t('這個班現在是你的了')); q.reload(); }
        },
      },
    ]);
  };

  const list = q.data ?? [];
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title={t('待認領代班')} />
      <View style={{ paddingHorizontal: 18 }}>
        {q.loading ? <Loading /> : list.length === 0 ? (
          <EmptyState title={t('目前沒有待認領的班')} hint={t('有人需要人代班時會出現在這裡')} />
        ) : (
          list.map((r) => (
            <SoftCard key={String(r.id)} colors={C.sandCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <StatusChip label={t('代班')} color={C.warning} />
                <View style={{ flex: 1 }} />
                {r.expires_at ? <Text style={styles.exp}>{t('{date} 前', { date: String(r.expires_at).slice(5, 10) })}</Text> : null}
              </View>
              <Text style={styles.title}>{String(r.shift_date ?? '')}　{tOr(r.shift_label)}</Text>
              <View style={{ marginTop: 8 }}>
                {r.store ? <InfoRow label={t('門市')} value={String(r.store)} /> : null}
                {r.absent_emp_name ? <InfoRow label={t('原班人員')} value={String(r.absent_emp_name)} /> : null}
                {r.actual_start && r.actual_end ? <InfoRow label={t('時段')} value={`${hhmm(r.actual_start)} – ${hhmm(r.actual_end)}`} /> : null}
                {r.reason ? <InfoRow label={t('原因')} value={String(r.reason)} /> : null}
              </View>
              <View style={{ marginTop: 14 }}>
                <PillButton label={t('我要代這個班')} expand busy={busyId === Number(r.id)} onPress={() => claim(r)} />
              </View>
            </SoftCard>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function hhmm(v: any): string {
  const s = String(v ?? '');
  return s.length >= 5 ? s.slice(0, 5) : s;
}

const styles = StyleSheet.create({
  exp: { fontSize: 12.5, color: C.textMuted },
  title: { fontSize: 17, fontWeight: '700', color: C.text, marginTop: 10 },
});
