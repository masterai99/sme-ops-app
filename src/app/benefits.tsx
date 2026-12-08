import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, InfoRow, Loading, SectionLabel, SoftCard } from '@/components/kit';
import { useT } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 我的福利。{ ok, leave[], bonus[] }
export default function BenefitsScreen() {
  const t = useT();
  const api = useApi();
  const q = useAsync(() => api.benefits(), []);
  const leave = (q.data?.leave as any[]) ?? [];
  const bonus = (q.data?.bonus as any[]) ?? [];
  const empty = !leave.length && !bonus.length;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title={t('我的福利')} />
      <View style={{ paddingHorizontal: 18 }}>
        {q.loading ? <Loading /> : empty ? (
          <EmptyState title={t('還沒有額外福利')} hint={t('公司核定的福利會出現在這裡')} />
        ) : (
          <>
            {leave.length ? (
              <>
                <SectionLabel>{t('假期福利')}</SectionLabel>
                <SoftCard>{leave.map((it, i) => <InfoRow key={i} label={t(label(it))} value={t(value(it))} />)}</SoftCard>
              </>
            ) : null}
            {bonus.length ? (
              <>
                <SectionLabel>{t('獎金與補助')}</SectionLabel>
                <SoftCard>{bonus.map((it, i) => <InfoRow key={i} label={t(label(it))} value={t(value(it))} />)}</SoftCard>
              </>
            ) : null}
          </>
        )}
      </View>
    </ScrollView>
  );
}

// 後端給的名稱原樣回傳；顯示時過 t()，查得到的（假別等）會翻，查不到維持原文
function label(it: Record<string, any>): string {
  return String(it.name ?? it.title ?? it.code ?? it.type ?? '福利');
}
function value(it: Record<string, any>): string {
  if (it.amount != null) return `${Number(it.amount).toLocaleString('en-US')}`;
  if (it.value != null) return String(it.value);
  if (it.notes) return String(it.notes);
  return '';
}

const styles = StyleSheet.create({});
