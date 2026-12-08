import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LangIconButton } from '@/components/lang-picker';
import { type I18n, useI18n } from '@/i18n';
import { C, dimOf, Gap, Radii } from '@/lib/theme';

// 共用元件 —— 對齊 LIFF 的視覺語言：深色卡、彩色狀態籤、青→藍漸層主鈕。
//
// 文字一律由呼叫端翻好再傳進來（title、label…）；只有元件自己產生的
// 文字（簽核鏈的狀態、關卡名、停留時間）在這裡翻。

export function SoftCard({
  children,
  colors = C.plainCard,
  style,
  onPress,
  padded = true,
}: {
  children: React.ReactNode;
  colors?: readonly [string, string];
  style?: ViewStyle;
  onPress?: () => void;
  padded?: boolean;
}) {
  const inner = (
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.card,
        padded && { padding: 18 },
        style,
      ]}>
      {children}
    </LinearGradient>
  );
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
        {inner}
      </Pressable>
    );
  }
  return inner;
}

export function Eyebrow({ children, color = C.textMuted }: { children: React.ReactNode; color?: string }) {
  return <Text style={[styles.eyebrow, { color }]}>{children}</Text>;
}

export function CardTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.cardTitle}>{children}</Text>;
}

export function StatusChip({ label, color = C.textSecondary }: { label: string; color?: string }) {
  return (
    <View style={[styles.chip, { backgroundColor: dim(color) }]}>
      <Text style={[styles.chipText, { color }]}>{label}</Text>
    </View>
  );
}

export function PillButton({
  label,
  onPress,
  primary = true,
  expand = false,
  busy = false,
  disabled = false,
}: {
  label: string;
  onPress?: () => void;
  primary?: boolean;
  expand?: boolean;
  busy?: boolean;
  disabled?: boolean;
}) {
  const fg = primary ? C.white : C.text;
  const content = busy ? (
    <ActivityIndicator color={fg} size="small" />
  ) : (
    <Text style={[styles.pillText, { color: fg }]}>{label}</Text>
  );
  // 主鈕：LIFF 的 cyan→blue 漸層；次鈕：深色玻璃卡 + 邊框。
  if (primary) {
    return (
      <Pressable
        onPress={disabled || busy ? undefined : onPress}
        style={({ pressed }) => [
          { opacity: disabled ? 0.5 : pressed ? 0.88 : 1 },
          expand && { alignSelf: 'stretch' },
        ]}>
        <LinearGradient colors={C.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pill}>
          {content}
        </LinearGradient>
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={disabled || busy ? undefined : onPress}
      style={({ pressed }) => [
        styles.pill,
        { backgroundColor: C.surface, borderWidth: 1, borderColor: C.borderStrong, opacity: disabled ? 0.5 : pressed ? 0.88 : 1 },
        expand && { alignSelf: 'stretch' },
      ]}>
      {content}
    </Pressable>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <Text style={styles.section}>{children}</Text>;
}

export function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ paddingVertical: 48, alignItems: 'center' }}>
      <ActivityIndicator color={C.accent} />
    </View>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={{ paddingVertical: 48, alignItems: 'center' }}>
      <Text style={{ fontSize: 16, fontWeight: '700', color: C.textSecondary }}>{title}</Text>
      {hint ? (
        <Text style={{ marginTop: 6, fontSize: 13, color: C.textMuted, textAlign: 'center' }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/** 子頁頂部返回列。返回不了就回「我的」。 */
export function BackHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.backHeader, { paddingTop: insets.top + 6 }]}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/more'))}
        hitSlop={10}
        style={{ padding: 6 }}>
        <Ionicons name="arrow-back" size={24} color={C.text} />
      </Pressable>
      <Text style={styles.backTitle}>{title}</Text>
      <View style={{ flex: 1 }} />
      {right}
    </View>
  );
}

/** 大標頁首（分頁頁用，無返回鍵）。右上角固定放語言鈕。 */
export function PageHeader({ eyebrow, title }: { eyebrow?: string; title: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        paddingTop: insets.top + 8,
        paddingHorizontal: 18,
        marginBottom: 6,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
      }}>
      <View style={{ flex: 1 }}>
        {eyebrow ? <Text style={{ fontSize: 13, color: C.textMuted }}>{eyebrow}</Text> : null}
        <Text style={styles.pageTitle}>{title}</Text>
      </View>
      <LangIconButton />
    </View>
  );
}

type Step = { label?: string; name?: string; status?: string; reject_reason?: string; signed_at?: string | null };

// 簽核人：name 為 '-' / 空 → 回空字串，由呼叫端顯示「未指定」（後端未到關或撈不到時會回 '-'）
function cleanName(n?: string): string {
  const s = String(n ?? '').trim();
  return !s || s === '-' ? '' : s;
}
// 簽核時間 M/D HH:mm
function fmtAt(iso?: string | null): string {
  const d = new Date(String(iso ?? ''));
  if (isNaN(d.getTime())) return '';
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
// 停留時長（這一關簽核時間 − 上一關簽核時間）
function stayLabel(steps: Step[], i: number, t: I18n['t']): string {
  const cur = steps[i]?.signed_at, prev = steps[i - 1]?.signed_at;
  if (!cur || !prev) return '';
  const ms = new Date(String(cur)).getTime() - new Date(String(prev)).getTime();
  if (!Number.isFinite(ms) || ms < 0) return '';
  const min = Math.floor(ms / 60000);
  if (min < 60) return t('{n} 分', { n: min });
  const hr = Math.floor(min / 60);
  if (hr < 24) return t('{n} 小時', { n: hr });
  const day = Math.floor(hr / 24);
  return hr % 24 ? `${t('{n} 天', { n: day })} ${t('{n} 小時', { n: hr % 24 })}` : t('{n} 天', { n: day });
}

/** 簽核鏈時間軸。status 是英文代碼：completed/current/rejected/pending。 */
export function ChainTimeline({ steps }: { steps: Step[] }) {
  const { t, tOr } = useI18n();
  const meta = (s?: string) => {
    switch (s) {
      case 'completed':
        return { c: C.accent, icon: 'checkmark' as const, label: '已核准' };
      case 'current':
        return { c: C.warning, icon: 'ellipsis-horizontal' as const, label: '簽核中' };
      case 'rejected':
        return { c: C.danger, icon: 'close' as const, label: '已退回' };
      default:
        return { c: C.textMuted, icon: 'ellipse-outline' as const, label: '等待中' };
    }
  };
  return (
    <View>
      {steps.map((st, i) => {
        const m = meta(st.status);
        const last = i === steps.length - 1;
        return (
          <View key={i} style={{ flexDirection: 'row' }}>
            <View style={{ alignItems: 'center', width: 26 }}>
              <View style={[styles.dot, { backgroundColor: st.status === 'pending' ? C.track : dim(m.c) }]}>
                <Ionicons name={m.icon} size={14} color={m.c} />
              </View>
              {!last && <View style={styles.line} />}
            </View>
            <View style={{ flex: 1, paddingLeft: 12, paddingBottom: last ? 0 : 18 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.stepLabel}>{tOr(st.label, t('第 {n} 關', { n: i + 1 }))}</Text>
                <View style={{ flex: 1 }} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: m.c }}>{t(m.label)}</Text>
              </View>
              <Text style={styles.stepName}>{cleanName(st.name) || t('未指定')}</Text>
              {st.signed_at ? (
                <Text style={styles.stepTime}>
                  {fmtAt(st.signed_at)}
                  {stayLabel(steps, i, t) ? ` · ${t('停留 {d}', { d: stayLabel(steps, i, t) })}` : ''}
                </Text>
              ) : null}
              {st.reject_reason ? (
                <Text style={styles.stepReason}>{t('退回原因：{reason}', { reason: st.reject_reason })}</Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const dim = dimOf;

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.xl,
    marginBottom: Gap.lg,
    borderWidth: 1,
    borderColor: C.border,
  },
  eyebrow: {
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: C.text },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  pill: {
    minHeight: 54,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  pillText: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  section: {
    fontSize: 12.5,
    fontWeight: '700',
    color: C.textMuted,
    marginTop: Gap.lg,
    marginBottom: Gap.sm,
    letterSpacing: 0.5,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
  },
  infoLabel: { fontSize: 14, color: C.textSecondary },
  infoValue: { fontSize: 14, fontWeight: '600', color: C.text, flexShrink: 1, textAlign: 'right' },
  backHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingBottom: 6, gap: 4 },
  backTitle: { fontSize: 19, fontWeight: '700', color: C.text },
  pageTitle: { fontSize: 30, fontWeight: '700', color: C.text, letterSpacing: -1, marginTop: 4 },
  dot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: { width: 2, flex: 1, backgroundColor: C.border, marginVertical: 3 },
  stepLabel: { fontSize: 14.5, fontWeight: '700', color: C.text },
  stepName: { fontSize: 13, color: C.textSecondary, marginTop: 2 },
  stepTime: { fontSize: 12, color: C.textMuted, marginTop: 2 },
  stepReason: { fontSize: 13, color: C.danger, marginTop: 4 },
});
