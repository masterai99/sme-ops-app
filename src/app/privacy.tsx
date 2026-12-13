import { ScrollView, StyleSheet, Text, View } from 'react-native';

import policy from '../../assets/legal/privacy-policy.json';
import { BackHeader } from '@/components/kit';
import { useI18n } from '@/i18n';
import { C } from '@/lib/theme';

// 隱私權政策（Apple 要求 App 內看得到；未登入也能開 —— 見 _layout 的登入閘門）。
// 全文在 assets/legal/privacy-policy.json，與網頁版 docs/privacy.html 同一份來源。
// 只有中、英兩版：越南文、泰文介面顯示英文版。

type Doc = { title: string; updated: string; intro: string; sections: { h: string; p: string[] }[] };

export default function PrivacyScreen() {
  const { t, lang } = useI18n();
  const doc: Doc = lang === 'zh' ? policy.zh : policy.en;
  const fill = (s: string) =>
    s.replaceAll('{operator}', lang === 'zh' ? policy.operator : policy.operatorEn).replaceAll('{email}', policy.email);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 48 }}>
      <BackHeader title={t('隱私權政策')} />
      <View style={{ paddingHorizontal: 20 }}>
        <Text style={styles.title}>{doc.title}</Text>
        <Text style={styles.updated}>{doc.updated}</Text>
        <Text style={styles.p}>{fill(doc.intro)}</Text>
        {doc.sections.map((s) => (
          <View key={s.h}>
            <Text style={styles.h}>{s.h}</Text>
            {s.p.map((p, i) => (
              <Text key={i} style={styles.p}>{fill(p)}</Text>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '800', color: C.text, marginTop: 8 },
  updated: { fontSize: 12.5, color: C.textMuted, marginTop: 4, marginBottom: 8 },
  h: { fontSize: 15.5, fontWeight: '700', color: C.text, marginTop: 20, marginBottom: 4 },
  p: { fontSize: 14, lineHeight: 22, color: C.textSecondary, marginTop: 6 },
});
