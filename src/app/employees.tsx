import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';

import { BackHeader, EmptyState, Loading } from '@/components/kit';
import { useT } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 員工資料（主管查看）。可搜尋、依門市分組。查看用，不編輯 —— 編輯留電腦版。
export default function EmployeesScreen() {
  const api = useApi();
  const t = useT();
  const q = useAsync(() => api.listEmployees(), []);
  const [kw, setKw] = useState('');

  const sections = useMemo(() => {
    const list = (q.data ?? []).filter((e) => {
      if (!kw.trim()) return true;
      // 職稱、部門用原文和譯文都搜得到 —— 切到英文時打 "manager" 也找得到店長
      const pos = String(e.position ?? '');
      const dept = String(e.dept ?? '');
      const s = `${e.name ?? ''} ${e.name_en ?? ''} ${pos} ${t(pos)} ${dept} ${t(dept)} ${e.store ?? ''}`;
      return s.toLowerCase().includes(kw.trim().toLowerCase());
    });
    const byStore: Record<string, any[]> = {};
    for (const e of list) {
      // 沒門市的歸到空字串那組，標題顯示時才翻成「未分配門市」，排最後
      const store = String(e.store || '');
      (byStore[store] ??= []).push(e);
    }
    return Object.entries(byStore)
      .sort((a, b) => Number(a[0] === '') - Number(b[0] === '') || a[0].localeCompare(b[0]))
      .map(([title, data]) => ({ title, data }));
  }, [q.data, kw, t]);

  const total = (q.data ?? []).length;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <BackHeader title={t('員工資料')} />
      <View style={{ paddingHorizontal: 18, paddingBottom: 10 }}>
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={C.textMuted} />
          <TextInput
            value={kw}
            onChangeText={setKw}
            placeholder={t('搜尋 {n} 位員工（姓名／職位／門市）', { n: total })}
            placeholderTextColor={C.textMuted}
            style={{ flex: 1, marginLeft: 8, fontSize: 15, color: C.text, paddingVertical: 10 }}
          />
          {kw ? <Ionicons name="close-circle" size={18} color={C.textMuted} onPress={() => setKw('')} /> : null}
        </View>
      </View>

      {q.loading ? <Loading /> : total === 0 ? (
        <EmptyState title={t('沒有員工資料')} hint={t('需要主管權限')} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item, i) => String(item.id ?? i)}
          contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: NAV_SPACE }}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Text style={styles.store}>{section.title || t('未分配門市')}　·　{t('{n} 人', { n: section.data.length })}</Text>
          )}
          renderItem={({ item }) => <Row e={item} />}
          ListEmptyComponent={<EmptyState title={t('找不到符合的員工')} />}
        />
      )}
    </View>
  );
}

function Row({ e }: { e: Record<string, any> }) {
  const t = useT();
  // 職稱、部門是後端的中文值，譯文在 strings/expo-data.ts；查不到就原樣顯示
  const meta = [e.position, e.dept].filter(Boolean).map((v) => t(String(v)));
  const router = useRouter();
  const go = () => router.push({
    pathname: '/employee/[id]',
    params: { id: String(e.id), name: String(e.name ?? ''), name_en: String(e.name_en ?? ''),
      position: String(e.position ?? ''), dept: String(e.dept ?? ''), store: String(e.store ?? '') },
  });
  return (
    <Pressable style={({ pressed }) => [styles.row, { opacity: pressed ? 0.85 : 1 }]} onPress={go}>
      <View style={styles.avatar}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: C.accent }}>{String(e.name ?? '?').slice(0, 1)}</Text>
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={styles.name}>{String(e.name ?? '')}{e.name_en ? `　${e.name_en}` : ''}</Text>
        <Text style={styles.meta}>{meta.join('　·　') || '—'}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={C.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 14 },
  store: { fontSize: 12.5, fontWeight: '700', color: C.textMuted, marginTop: 18, marginBottom: 8, letterSpacing: 0.5 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 14, marginBottom: 10 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.accentDim, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15.5, fontWeight: '700', color: C.text },
  meta: { fontSize: 12.5, color: C.textMuted, marginTop: 3 },
});
