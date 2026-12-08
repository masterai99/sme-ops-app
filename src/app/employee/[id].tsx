import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, Eyebrow, InfoRow, Loading, SectionLabel, SoftCard } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 員工明細（主管查看）。資料來自員工清單帶過來的欄位 + 該員工的可打卡門市。
// 查看用、不編輯；更完整的個資（到職日／聯絡方式等）之後補專屬 RPC。
export default function EmployeeDetailScreen() {
  const p = useLocalSearchParams<{ id?: string; name?: string; name_en?: string; position?: string; dept?: string; store?: string }>();
  const api = useApi();
  const empId = Number(p.id);

  const stores = useAsync(() => (Number.isFinite(empId) ? api.clockStores(empId) : Promise.resolve([])), [empId]);

  const name = String(p.name ?? '');
  const nameEn = String(p.name_en ?? '');

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title="員工資料" />
      <View style={{ paddingHorizontal: 18 }}>
        {/* 個人卡 */}
        <SoftCard colors={C.greenCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{name.slice(0, 1) || '?'}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{name || '—'}</Text>
              {nameEn ? <Text style={styles.nameEn}>{nameEn}</Text> : null}
              <Text style={styles.sub}>{[p.position, p.dept].filter(Boolean).join('　·　') || '—'}</Text>
            </View>
          </View>
        </SoftCard>

        {/* 基本資料 */}
        <SoftCard colors={C.plainCard}>
          <Eyebrow>基本資料</Eyebrow>
          <View style={{ height: 8 }} />
          <InfoRow label="姓名" value={name || '—'} />
          {nameEn ? <InfoRow label="英文名" value={nameEn} /> : null}
          <InfoRow label="職位" value={String(p.position || '—')} />
          <InfoRow label="部門" value={String(p.dept || '—')} />
          <InfoRow label="門市" value={String(p.store || '—')} />
          <InfoRow label="員工編號" value={p.id ? `#${p.id}` : '—'} />
        </SoftCard>

        {/* 可打卡門市 */}
        <SectionLabel>可打卡門市</SectionLabel>
        {stores.loading ? <Loading /> : (stores.data ?? []).length === 0 ? (
          <SoftCard colors={C.plainCard}><Text style={styles.empty}>沒有指派的打卡門市。</Text></SoftCard>
        ) : (
          <SoftCard colors={C.plainCard}>
            {(stores.data ?? []).map((s, i) => (
              <InfoRow
                key={String(s.id ?? i)}
                label={String(s.name ?? '—')}
                value={s.clock_radius ? `範圍 ${s.clock_radius}m` : ''}
              />
            ))}
          </SoftCard>
        )}

        <Text style={styles.foot}>更完整的個資（到職日、聯絡方式、身分別等）之後會補上。</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.accentDim, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.accent + '40' },
  avatarText: { fontSize: 24, fontWeight: '800', color: C.accent },
  name: { fontSize: 20, fontWeight: '800', color: C.text },
  nameEn: { fontSize: 13, color: C.textSecondary, marginTop: 2 },
  sub: { fontSize: 13, color: C.textMuted, marginTop: 4 },
  empty: { fontSize: 13.5, color: C.textSecondary, lineHeight: 20 },
  foot: { fontSize: 12, color: C.textMuted, textAlign: 'center', marginTop: 16, lineHeight: 18 },
});
