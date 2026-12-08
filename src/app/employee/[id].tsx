import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, Eyebrow, InfoRow, Loading, SoftCard } from '@/components/kit';
import { useT } from '@/i18n';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 員工明細（主管查看）。基本頭像/職稱先用清單帶過來的參數即時顯示，
// 其餘人事欄位向 liff_get_employee_detail 撈（權限 nav.org.employees + 同組織，不含薪資/證件）。
export default function EmployeeDetailScreen() {
  const p = useLocalSearchParams<{ id?: string; name?: string; name_en?: string; position?: string; dept?: string; store?: string }>();
  const t = useT();
  const api = useApi();
  const empId = Number(p.id);

  const detail = useAsync(() => (Number.isFinite(empId) ? api.employeeDetail(empId) : Promise.resolve(null)), [empId]);
  const d = detail.data ?? {};

  const name = String(d.name ?? p.name ?? '');
  const nameEn = String(d.name_en ?? p.name_en ?? '');
  const position = String(d.position ?? p.position ?? '');
  const dept = String(d.dept ?? p.dept ?? '');
  const store = String(d.store ?? p.store ?? '');

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <BackHeader title={t('員工資料')} />
      <View style={{ paddingHorizontal: 18 }}>
        {/* 個人卡 */}
        <SoftCard colors={C.greenCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{name.slice(0, 1) || '?'}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{name || '—'}</Text>
              {nameEn ? <Text style={styles.nameEn}>{nameEn}</Text> : null}
              <Text style={styles.sub}>{[position, dept].filter(Boolean).join('　·　') || '—'}</Text>
            </View>
            {d.status ? <View style={styles.statusChip}><Text style={styles.statusText}>{t(String(d.status))}</Text></View> : null}
          </View>
        </SoftCard>

        {/* 基本資料 */}
        <SoftCard colors={C.plainCard}>
          <Eyebrow>{t('基本資料')}</Eyebrow>
          <View style={{ height: 8 }} />
          <InfoRow label={t('員工編號')} value={val(d.employee_number) || (p.id ? `#${p.id}` : '—')} />
          <InfoRow label={t('職位')} value={position || '—'} />
          <InfoRow label={t('部門')} value={dept || '—'} />
          <InfoRow label={t('門市')} value={store || '—'} />
          {val(d.employment_type) ? <InfoRow label={t('聘用類型')} value={t(val(d.employment_type))} /> : null}
          {val(d.join_date) ? <InfoRow label={t('到職日')} value={ymd(d.join_date)} /> : null}
          {val(d.gender) ? <InfoRow label={t('性別')} value={t(val(d.gender))} /> : null}
          {val(d.nationality) ? <InfoRow label={t('國籍')} value={t(val(d.nationality))} /> : null}
          {val(d.supervisor) ? <InfoRow label={t('直屬主管')} value={val(d.supervisor)} /> : null}
        </SoftCard>

        {/* 聯絡方式 */}
        {(val(d.phone) || val(d.email)) ? (
          <SoftCard colors={C.plainCard}>
            <Eyebrow>{t('聯絡方式')}</Eyebrow>
            <View style={{ height: 8 }} />
            {val(d.phone) ? <InfoRow label={t('電話')} value={val(d.phone)} /> : null}
            {val(d.email) ? <InfoRow label="Email" value={val(d.email)} /> : null}
          </SoftCard>
        ) : null}

        {/* 緊急聯絡人 */}
        {(val(d.emergency_name) || val(d.emergency_phone)) ? (
          <SoftCard colors={C.plainCard}>
            <Eyebrow>{t('緊急聯絡人')}</Eyebrow>
            <View style={{ height: 8 }} />
            {val(d.emergency_name) ? <InfoRow label={t('姓名')} value={val(d.emergency_name)} /> : null}
            {val(d.emergency_phone) ? <InfoRow label={t('電話')} value={val(d.emergency_phone)} /> : null}
          </SoftCard>
        ) : null}

        {detail.loading ? <Loading /> : null}
        {!detail.loading && !detail.data ? (
          <Text style={styles.foot}>{t('讀不到完整人事資料（需要員工資料權限，或此員不在你的組織）。')}</Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

function val(v: unknown): string {
  const s = String(v ?? '').trim();
  return s && s !== 'null' ? s : '';
}
function ymd(v: unknown): string {
  const s = String(v ?? '');
  return s.length >= 10 ? s.slice(0, 10) : s;
}

const styles = StyleSheet.create({
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.accentDim, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.accent + '40' },
  avatarText: { fontSize: 24, fontWeight: '800', color: C.accent },
  name: { fontSize: 20, fontWeight: '800', color: C.text },
  nameEn: { fontSize: 13, color: C.textSecondary, marginTop: 2 },
  sub: { fontSize: 13, color: C.textMuted, marginTop: 4 },
  statusChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: C.greenDim },
  statusText: { fontSize: 12, fontWeight: '700', color: C.green },
  foot: { fontSize: 12.5, color: C.textMuted, textAlign: 'center', marginTop: 16, lineHeight: 19 },
});
