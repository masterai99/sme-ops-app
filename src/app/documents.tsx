import Ionicons from '@expo/vector-icons/Ionicons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Linking from 'expo-linking';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, EmptyState, Loading, SoftCard } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 公司文件。依分類篩選；點文件 → 下載到手機並用系統「分享/開啟」(可存檔、用其他 App 開)。
export default function DocumentsScreen() {
  const api = useApi();
  const q = useAsync(() => api.documents(), []);
  const [cat, setCat] = useState<string | null>(null);

  const docs = (q.data?.documents ?? []).filter((d) => !cat || String(d.category) === cat);
  const categories = q.data?.categories ?? [];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="公司文件" />
      <View style={{ paddingHorizontal: 18 }}>
        {q.loading ? <Loading /> : (q.data?.documents ?? []).length === 0 ? (
          <EmptyState title="還沒有文件" hint="公司上傳後會出現在這裡" />
        ) : (
          <>
            {categories.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                <Chip label="全部" on={!cat} onPress={() => setCat(null)} />
                {categories.map((c) => <Chip key={c} label={c} on={cat === c} onPress={() => setCat(c)} />)}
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
  const url = d.url ? String(d.url) : null;
  const [busy, setBusy] = useState(false);

  const download = async () => {
    if (!url || busy) return;
    setBusy(true);
    try {
      const name = String(d.name ?? 'document').replace(/[/\\?%*:|"<>]+/g, '_').trim();
      const ext = extOf(url) || extOf(String(d.type ?? '')) || 'pdf';
      const target = `${FileSystem.cacheDirectory}${name}.${ext}`;
      const { uri } = await FileSystem.downloadAsync(url, target);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: mimeOf(ext), dialogTitle: name, UTI: utiOf(ext) });
      } else {
        await Linking.openURL(url);
      }
    } catch {
      // 下載失敗 → 退回用瀏覽器開
      try { await Linking.openURL(url); } catch { Alert.alert('無法開啟文件', '請稍後再試'); }
    } finally {
      setBusy(false);
    }
  };

  return (
    <SoftCard colors={C.plainCard} onPress={url ? download : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={styles.icon}><Ionicons name={iconOf(String(d.type ?? ''))} size={22} color={C.info} /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{String(d.name ?? '')}</Text>
          <Text style={styles.meta}>{[d.type, d.size, d.upload_date].filter(Boolean).join('　·　')}</Text>
        </View>
        {url ? (
          busy ? <ActivityIndicator size="small" color={C.accent} />
            : <Ionicons name="download-outline" size={22} color={C.accent} />
        ) : (
          <Text style={styles.noFile}>無附檔</Text>
        )}
      </View>
    </SoftCard>
  );
}

function extOf(s: string): string {
  const m = String(s).toLowerCase().match(/\.?([a-z0-9]{2,5})(?:\?|#|$)/i);
  const e = m?.[1] ?? '';
  return /^(pdf|docx?|xlsx?|pptx?|png|jpe?g|zip|txt|csv)$/i.test(e) ? e.toLowerCase() : '';
}
function iconOf(type: string): any {
  const t = type.toLowerCase();
  if (t.includes('pdf')) return 'document-text-outline';
  if (t.includes('doc')) return 'document-outline';
  if (t.includes('xls') || t.includes('csv')) return 'grid-outline';
  if (t.includes('ppt')) return 'easel-outline';
  if (t.includes('jpg') || t.includes('png') || t.includes('image')) return 'image-outline';
  return 'document-text-outline';
}
function mimeOf(ext: string): string {
  const m: Record<string, string> = {
    pdf: 'application/pdf', doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', csv: 'text/csv', txt: 'text/plain',
  };
  return m[ext] ?? 'application/octet-stream';
}
function utiOf(ext: string): string | undefined {
  const m: Record<string, string> = { pdf: 'com.adobe.pdf', png: 'public.png', jpg: 'public.jpeg', jpeg: 'public.jpeg', txt: 'public.plain-text' };
  return m[ext];
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, marginRight: 8 },
  icon: { width: 46, height: 46, borderRadius: 12, backgroundColor: C.infoDim, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15.5, fontWeight: '700', color: C.text },
  meta: { fontSize: 12.5, color: C.textMuted, marginTop: 4 },
  noFile: { fontSize: 11.5, color: C.textMuted },
});
