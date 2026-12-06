import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, NAV_SPACE } from '@/lib/theme';

// 施工中 —— 外殼先通，內容逐頁搬。
export default function RequestsScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ paddingBottom: NAV_SPACE }}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 18 }}>
        <Text style={styles.title}>送出申請</Text>
        <View style={styles.box}>
          <Text style={styles.hint}>這一頁還在搬，外殼先通。</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '700', color: C.text, letterSpacing: -0.5, marginTop: 8 },
  box: { marginTop: 24, padding: 22, borderRadius: 18, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  hint: { fontSize: 14, color: C.textMuted },
});
