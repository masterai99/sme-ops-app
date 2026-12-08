import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PillButton } from '@/components/kit';
import { useI18n } from '@/i18n';
import { C } from '@/lib/theme';
import { useClock } from '@/lib/useClock';

// 首頁頂部快速打卡 —— 一打開 App 就能打卡，不用先進打卡頁。
// 跟打卡頁共用 useClock() 同一套引擎（定位／範圍／送出都一致）。
export default function QuickClock() {
  const router = useRouter();
  const { hasStores, time, locState, nearest, isInRange, canPunch,
    inAt, outAt, done, action, busy, outing, setOuting, punch } = useClock();
  const { t, locale } = useI18n();

  const timeStr = time.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false });

  // 狀態小字（門市 + 範圍）
  let statusNode: React.ReactNode;
  if (outing) {
    statusNode = <Text style={[styles.status, { color: C.green }]}>{t('外出模式 · 免位置驗證')}</Text>;
  } else if (!hasStores) {
    statusNode = <Text style={styles.statusMuted}>{t('未綁門市，可用外出打卡')}</Text>;
  } else if (locState === 'getting' || locState === 'idle') {
    statusNode = <Text style={styles.statusMuted}>{t('定位中…')}</Text>;
  } else if (locState === 'denied' || locState === 'fail') {
    statusNode = <Text style={[styles.status, { color: C.danger }]}>{t('定位未取得，請進打卡頁重試')}</Text>;
  } else if (nearest?.hasCoords) {
    statusNode = (
      <Text style={[styles.status, { color: isInRange ? C.green : C.danger }]}>
        {nearest.name} · {isInRange ? t('在範圍內') : t('範圍外')} {fmtDist(nearest.dist)}
      </Text>
    );
  } else {
    statusNode = <Text style={styles.statusMuted}>{nearest?.name || t('門市')} · {t('已定位')}</Text>;
  }

  const label = done ? t('今日已完成')
    : outing ? (action === 'clock_in' ? t('外出上班') : t('外出下班'))
      : action === 'clock_in' ? t('上班打卡') : t('下班打卡');

  return (
    <Pressable style={styles.card} onPress={() => router.push('/clock')}>
      <View style={styles.row}>
        <View style={styles.iconBox}><Text style={{ fontSize: 20 }}>⏰</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>{t('快速打卡')}</Text>
          {statusNode}
        </View>
        <Text style={styles.clock}>{timeStr}</Text>
      </View>

      <View style={styles.times}>
        <TimePill tag={t('上班')} value={inAt} on={!!inAt} color={C.green} />
        <TimePill tag={t('下班')} value={outAt} on={!!outAt} color={C.blue} />
      </View>

      {done ? (
        <View style={styles.doneChip}>
          <Ionicons name="checkmark-circle" size={16} color={C.green} />
          <Text style={styles.doneText}>{t('今日打卡已完成')}</Text>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          <View style={{ flex: 1 }}>
            <PillButton label={canPunch ? label : t('範圍外 · 進打卡頁')} expand busy={busy}
              onPress={canPunch ? () => punch(false) : () => router.push('/clock')} />
          </View>
          <PillButton label={outing ? `${t('外出')} ✓` : t('外出')} primary={false} onPress={() => setOuting(!outing)} />
        </View>
      )}
    </Pressable>
  );
}

function TimePill({ tag, value, on, color }: { tag: string; value: string | null; on: boolean; color: string }) {
  return (
    <View style={styles.timePill}>
      <Text style={styles.timeTag}>{tag}</Text>
      <Text style={[styles.timeVal, { color: on ? color : C.textMuted }]}>{value ?? '--:--'}</Text>
    </View>
  );
}

function fmtDist(d: number): string { return d >= 1000 ? `${(d / 1000).toFixed(1)}km` : `${d}m`; }

const styles = StyleSheet.create({
  card: {
    borderRadius: 18, padding: 16, marginBottom: 16,
    backgroundColor: 'rgba(8,145,178,0.06)', borderWidth: 1, borderColor: 'rgba(8,145,178,0.18)',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 42, height: 42, borderRadius: 13, backgroundColor: C.accentDim, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.accent + '40' },
  label: { fontSize: 15, fontWeight: '800', color: C.text },
  status: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  statusMuted: { fontSize: 12, color: C.textMuted, marginTop: 2 },
  clock: { fontSize: 26, fontWeight: '800', color: C.blue, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  times: { flexDirection: 'row', gap: 8, marginTop: 12 },
  timePill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 7, borderRadius: 10, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  timeTag: { fontSize: 11, color: C.textMuted, fontWeight: '600' },
  timeVal: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  doneChip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: C.greenDim },
  doneText: { fontSize: 13.5, fontWeight: '700', color: C.green },
});
