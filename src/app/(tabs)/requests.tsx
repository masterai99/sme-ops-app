import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, ToastAndroid, View } from 'react-native';

import { PageHeader, SectionLabel } from '@/components/kit';
import { useT } from '@/i18n';
import { FORM_CATALOG, FormSpec } from '@/lib/formDefs';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE, Radii } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  leave: 'umbrella-outline',
  overtime: 'time-outline',
  correction: 'finger-print-outline',
  early_leave: 'exit-outline',
  off_request: 'calendar-outline',
  shift_swap: 'swap-horizontal-outline',
  resignation: 'log-out-outline',
  loa: 'pause-circle-outline',
  transfer: 'git-branch-outline',
  headcount: 'person-add-outline',
};
// 鍵是 FORM_CATALOG 的 group（中文原文，不翻）
const ACCENTS: Record<string, string> = {
  '出勤': C.info, '排班': C.purple, '人事': C.pink,
};

export default function RequestsScreen() {
  const t = useT();
  const api = useApi();
  const perms = useAsync(() => api.permissions(['nav.hr']), []);
  const has = (code?: string) => !code || (perms.data?.has(code) ?? false);

  const groups: Record<string, FormSpec[]> = {};
  for (const f of FORM_CATALOG) {
    if (!has(f.code)) continue;
    (groups[f.group] ??= []).push(f);
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <PageHeader eyebrow={t('只顯示你有權限送的單')} title={t('送出申請')} />
      <View style={{ paddingHorizontal: 18 }}>
        {Object.entries(groups).map(([group, items]) => (
          <View key={group}>
            <SectionLabel>{t(group)}</SectionLabel>
            <View style={styles.grid}>
              {items.map((f) => <Tile key={f.id} spec={f} />)}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

// 緊湊方塊：一列三格、正方形，省空間、一頁看得到越多越好。
function Tile({ spec }: { spec: FormSpec }) {
  const t = useT();
  const router = useRouter();
  const accent = ACCENTS[spec.group] ?? C.accent;
  const open = () => {
    if (spec.ready) router.push((spec.route ?? `/form/${spec.id}`) as never);
    else ToastAndroid?.show?.(t('「{title}」還沒搬進 App，目前請先用 LINE 操作', { title: t(spec.title) }), ToastAndroid.SHORT);
  };
  return (
    <View style={styles.cell}>
      <Pressable onPress={open} style={({ pressed }) => [styles.tile, { opacity: pressed ? 0.85 : 1 }]}>
        {!spec.ready ? <View style={styles.soon}><Text style={styles.soonText}>{t('施工中')}</Text></View> : null}
        <View style={[styles.icon, { backgroundColor: dim(accent) }]}>
          <Ionicons name={ICONS[spec.id] ?? 'document-outline'} size={22} color={accent} />
        </View>
        <Text style={styles.title} numberOfLines={2}>{t(spec.title)}</Text>
      </Pressable>
    </View>
  );
}

function dim(c: string) {
  if (c === C.info) return C.infoDim;
  if (c === C.pink) return '#F6EAEE';
  if (c === C.purple) return '#EEEAF4';
  return C.accentDim;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  cell: { width: '25%', padding: 4 },
  tile: {
    aspectRatio: 1,
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.border,
    borderRadius: Radii.md,
    alignItems: 'center', justifyContent: 'center', gap: 7,
    paddingHorizontal: 4,
  },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 11.5, fontWeight: '700', color: C.text, textAlign: 'center', lineHeight: 15 },
  soon: {
    position: 'absolute', top: 5, right: 5,
    backgroundColor: C.track, borderRadius: 999, paddingHorizontal: 5, paddingVertical: 1.5,
  },
  soonText: { fontSize: 8.5, fontWeight: '700', color: C.textMuted },
});
