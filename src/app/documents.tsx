import * as Linking from 'expo-linking';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, Loading, SoftCard } from '@/components/kit';
import { useT } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE, Radii } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 公司文件。依分類篩選；點開用系統瀏覽器開連結。
export default function DocumentsScreen() {
  const t = useT();
  const api = useApi();
  const q = useAsync(() => api.documents(), []);
  const [cat, setCat] = useState<string | null>(null);

  const docs = (q.data?.documents ?? []).filter((d) => !cat || String(d.category) === cat);
  const categories = q.data?.categories ?? [];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title={t('公司文件')} />
      <View style={{ paddingHorizontal: 18 }}>
        {q.loading ? <Loading /> : (q.data?.documents ?? []).length === 0 ? (
          <EmptyState title={t('還沒有文件')} hint={t('公司上傳後會出現在這裡')} />
        ) : (
          <>
            {categories.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                <Chip label={t('全部')} on={!cat} onPress={() => setCat(null)} />
                {/* 篩選比對用原始分類名，只有顯示過 t() */}
                {categories.map((c) => <Chip key={c} label={t(c)} on={cat === c} onPress={() => setCat(c)} />)}
              </ScrollView>
            ) : null}
            {docs.map((d) => <DocRow key={String(d.id)} d={d} />)}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, { backgroundColor: on ? C.text : C.surface, borderColor: on ? C.text : C.border }]}>
      <Text style={{ fontSize: 13, fontWeight: '700', color: on ? C.white : C.textSecondary }}>{label}</Text>
    </Pressable>
  );
}

function DocRow({ d }: { d: Record<string, any> }) {
  const t = useT();
  const url = d.url ? String(d.url) : null;
  return (
    <SoftCard colors={C.plainCard} onPress={url ? () => Linking.openURL(url) : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={styles.icon}><Ionicons name="document-text-outline" size={22} color={C.info} /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{String(d.name ?? '')}</Text>
          <Text style={styles.meta}>
            {[d.category ? t(String(d.category)) : null, d.size, d.upload_date].filter(Boolean).join('　·　')}
          </Text>
        </View>
        {url ? <Ionicons name="open-outline" size={20} color={C.textMuted} /> : null}
      </View>
    </SoftCard>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, marginRight: 8 },
  icon: { width: 46, height: 46, borderRadius: 12, backgroundColor: C.infoDim, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15.5, fontWeight: '700', color: C.text },
  meta: { fontSize: 12.5, color: C.textMuted, marginTop: 4 },
});
