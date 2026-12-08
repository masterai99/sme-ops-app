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
import { useI18n } from '@/i18n';
import { C, Gap, Radii } from '@/lib/theme';

// 共用元件 —— 沿用 Flutter kit.dart 的視覺語言：
// 漸層軟卡、小標、藥丸鈕、狀態籤。
//
// 文字一律由呼叫端翻好再傳進來（title、label…）；只有元件自己產生的
// 文字（簽核鏈的狀態、關卡名）在這裡翻。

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
  const bg = primary ? C.text : C.white;
  const fg = primary ? C.white : C.text;
  return (
    <Pressable
      onPress={disabled || busy ? undefined : onPress}
      style={({ pressed }) => [
        styles.pill,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.88 : 1 },
        expand && { alignSelf: 'stretch' },
        !primary && { borderWidth: 1, borderColor: C.border },
      ]}>
      {busy ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <Text style={[styles.pillText, { color: fg }]}>{label}</Text>
      )}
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

type Step = { label?: string; name?: string; status?: string; reject_reason?: string };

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
              <Text style={styles.stepName}>{st.name ?? t('未指定')}</Text>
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

function dim(color: string): string {
  switch (color) {
    case C.accent:
      return C.accentDim;
    case C.danger:
      return C.dangerDim;
    case C.warning:
      return C.warningDim;
    case C.info:
      return C.infoDim;
    default:
      return C.surfaceAlt;
  }
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.xl,
    marginBottom: Gap.lg,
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
  stepReason: { fontSize: 13, color: C.danger, marginTop: 4 },
});
