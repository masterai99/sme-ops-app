import { useLocalSearchParams } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, Eyebrow, InfoRow, Loading, SoftCard } from '@/components/kit';
import { useApi } from '@/lib/identity';
import { C, NAV_SPACE } from '@/lib/theme';
import { useAsync } from '@/lib/useAsync';

// 員工明細（主管查看）。基本頭像/職稱先用清單帶過來的參數即時顯示，
// 其餘人事欄位向 liff_get_employee_detail 撈（權限 nav.org.employees + 同組織，不含薪資/證件）。
export default function EmployeeDetailScreen() {
  const p = useLocalSearchParams<{ id?: string; name?: string; name_en?: string; position?: string; dept?: string; store?: string }>();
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
      <BackHeader title="員工資料" />
      <View style={{ paddingHorizontal: 18 }}>
        {/* 個人卡 */}
        <SoftCard colors={C.greenCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            {val(d.avatar_url) ? (
              <Image source={{ uri: val(d.avatar_url) }} style={styles.avatarImg} />
            ) : (
              <View style={styles.avatar}><Text style={styles.avatarText}>{name.slice(0, 1) || '?'}</Text></View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{name || '—'}</Text>
              {nameEn ? <Text style={styles.nameEn}>{nameEn}</Text> : null}
              <Text style={styles.sub}>{[position, dept].filter(Boolean).join('　·　') || '—'}</Text>
            </View>
            {d.status ? <View style={styles.statusChip}><Text style={styles.statusText}>{String(d.status)}</Text></View> : null}
          </View>
        </SoftCard>

        {/* 基本資料 */}
        <SoftCard colors={C.plainCard}>
          <Eyebrow>基本資料</Eyebrow>
          <View style={{ height: 8 }} />
          <InfoRow label="員工編號" value={val(d.employee_number) || (p.id ? `#${p.id}` : '—')} />
          <InfoRow label="職位" value={position || '—'} />
          {(val(d.position_secondary) || val(d.position_third)) ? (
            <InfoRow label="兼任職位" value={[val(d.position_secondary), val(d.position_third)].filter(Boolean).join('、')} />
          ) : null}
          <InfoRow label="部門" value={dept || '—'} />
          <InfoRow label="門市" value={store || '—'} />
          {val(d.employment_type) ? <InfoRow label="聘用類型" value={val(d.employment_type)} /> : null}
          {val(d.join_date) ? <InfoRow label="到職日" value={ymd(d.join_date)} /> : null}
          {val(d.probation_end) ? <InfoRow label="試用期至" value={ymd(d.probation_end)} /> : null}
          {val(d.birth_date) ? <InfoRow label="生日" value={ymd(d.birth_date)} /> : null}
          {val(d.gender) ? <InfoRow label="性別" value={val(d.gender)} /> : null}
          {val(d.nationality) ? <InfoRow label="國籍" value={val(d.nationality)} /> : null}
          {val(d.supervisor) ? <InfoRow label="直屬主管" value={val(d.supervisor)} /> : null}
          {(d.is_manager || d.is_line_manager) ? (
            <InfoRow label="主管身分" value={[d.is_manager ? '主管' : '', d.is_line_manager ? 'LINE 管理' : ''].filter(Boolean).join('、')} />
          ) : null}
        </SoftCard>

        {/* 聯絡方式 */}
        {(val(d.phone) || val(d.email) || val(d.address)) ? (
          <SoftCard colors={C.plainCard}>
            <Eyebrow>聯絡方式</Eyebrow>
            <View style={{ height: 8 }} />
            {val(d.phone) ? <InfoRow label="電話" value={val(d.phone)} /> : null}
            {val(d.email) ? <InfoRow label="Email" value={val(d.email)} /> : null}
            {val(d.address) ? <InfoRow label="地址" value={val(d.address)} /> : null}
          </SoftCard>
        ) : null}

        {/* 工作設定 */}
        {(Number(d.weekly_hours) > 0 || d.can_open || d.can_close || val(d.work_permit_number)) ? (
          <SoftCard colors={C.plainCard}>
            <Eyebrow>工作設定</Eyebrow>
            <View style={{ height: 8 }} />
            {Number(d.weekly_hours) > 0 ? <InfoRow label="每週工時" value={`${d.weekly_hours} 小時`} /> : null}
            {(d.can_open || d.can_close) ? (
              <InfoRow label="開關店" value={[d.can_open ? '可開店' : '', d.can_close ? '可關店' : ''].filter(Boolean).join('、')} />
            ) : null}
            {val(d.work_permit_number) ? <InfoRow label="工作證號" value={val(d.work_permit_number)} /> : null}
            {val(d.work_permit_expiry) ? <InfoRow label="工作證到期" value={ymd(d.work_permit_expiry)} /> : null}
          </SoftCard>
        ) : null}

        {/* 緊急聯絡人 */}
        {(val(d.emergency_name) || val(d.emergency_phone)) ? (
          <SoftCard colors={C.plainCard}>
            <Eyebrow>緊急聯絡人</Eyebrow>
            <View style={{ height: 8 }} />
            {val(d.emergency_name) ? <InfoRow label="姓名" value={val(d.emergency_name)} /> : null}
            {val(d.emergency_phone) ? <InfoRow label="電話" value={val(d.emergency_phone)} /> : null}
          </SoftCard>
        ) : null}

        {/* 備註 */}
        {val(d.notes) ? (
          <SoftCard colors={C.plainCard}>
            <Eyebrow>備註</Eyebrow>
            <View style={{ height: 8 }} />
            <Text style={styles.notes}>{val(d.notes)}</Text>
          </SoftCard>
        ) : null}

        {detail.loading ? <Loading /> : null}
        {!detail.loading && !detail.data ? (
          <Text style={styles.foot}>讀不到完整人事資料（需要員工資料權限，或此員不在你的組織）。</Text>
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
  avatarImg: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: C.accent + '40' },
  avatarText: { fontSize: 24, fontWeight: '800', color: C.accent },
  notes: { fontSize: 14, color: C.textSecondary, lineHeight: 21 },
  name: { fontSize: 20, fontWeight: '800', color: C.text },
  nameEn: { fontSize: 13, color: C.textSecondary, marginTop: 2 },
  sub: { fontSize: 13, color: C.textMuted, marginTop: 4 },
  statusChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: C.greenDim },
  statusText: { fontSize: 12, fontWeight: '700', color: C.green },
  foot: { fontSize: 12.5, color: C.textMuted, textAlign: 'center', marginTop: 16, lineHeight: 19 },
});
