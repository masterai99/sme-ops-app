import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LANGS, useI18n, useLang } from '@/i18n';
import { C, Radii } from '@/lib/theme';

// 語言選單 —— 跟 Flutter 版 lang_picker.dart 同一套：浮起的圓角卡片，
// 每個語言用它自己的寫法列出。圖示用通用的 translate 符號而不是國旗 ——
// 在台的越南、泰國同事選的是語言不是國籍。

/** 小型語言按鈕：翻譯圖示 + 目前語言，點了開選單。 */
export function LangButton() {
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  const current = LANGS.find((l) => l.code === lang)!;
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.button, { opacity: pressed ? 0.85 : 1 }]}>
        <Ionicons name="language-outline" size={18} color={C.textSecondary} />
        <Text style={styles.buttonText}>{current.nativeName}</Text>
      </Pressable>
      <LangSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** 頁首右上角的圓形翻譯鈕：只有圖示，點了開同一個語言選單。 */
export function LangIconButton() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={t('選擇語言')}
        style={({ pressed }) => [styles.iconButton, { opacity: pressed ? 0.85 : 1 }]}>
        <Ionicons name="language-outline" size={20} color={C.text} />
      </Pressable>
      <LangSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

function LangSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const { lang, setLang } = useLang();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose}>
        <Pressable style={[styles.sheet, { marginBottom: insets.bottom + 12 }]} onPress={() => {}}>
          <Text style={styles.title}>{t('選擇語言')}</Text>
          <Text style={styles.hint}>{t('門市名稱、人名與同事填寫的內容會維持原文')}</Text>
          {LANGS.map((l) => {
            const on = l.code === lang;
            return (
              <Pressable
                key={l.code}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  setLang(l.code);
                  onClose();
                }}
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: C.surfaceAlt }]}>
                <Text style={[styles.rowText, { fontWeight: on ? '700' : '500' }]}>{l.nativeName}</Text>
                {on && <Ionicons name="checkmark" size={22} color={C.accent} />}
              </Pressable>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
  },
  buttonText: { fontSize: 14, fontWeight: '600', color: C.text },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
  },
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(23,21,15,0.35)' },
  sheet: {
    marginHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.xl,
    backgroundColor: C.surface,
  },
  title: { fontSize: 18, fontWeight: '700', color: C.text, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 },
  hint: { fontSize: 12.5, lineHeight: 19, color: C.textMuted, paddingHorizontal: 20, paddingBottom: 8 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 },
  rowText: { flex: 1, fontSize: 16, color: C.text },
});
