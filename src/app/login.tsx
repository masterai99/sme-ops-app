import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Api } from '@/lib/api';
import { DEV_LINE_USER_ID, useIdentity } from '@/lib/identity';
import { lineLogin } from '@/lib/lineLogin';
import { C } from '@/lib/theme';

// LINE 品牌綠 —— 第三方登入鈕用品牌色是慣例，讓人一眼認出「這是 LINE 登入」。
const LINE_GREEN = '#06C755';

// 登入頁（對齊 Flutter login_page.dart）。走 LINE 原生登入取得 line_user_id，
// 與現行 LIFF 用同一個 channel，既有員工綁定直接沿用、不必重綁。
export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { signIn } = useIdentity();

  const busyRef = useRef(false); // 擋連點（在第一個 await 前就擋）
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [manualId, setManualId] = useState('');

  // LINE 認得這個人 ≠ 公司認得。要再向後端確認綁得到員工才算登入成功，
  // 否則會存進一個查無資料的身分，之後每頁空白卻說不出原因。
  const bindToEmployee = async (userId: string, fallbackName?: string | null) => {
    try {
      const me = await new Api(userId).me();
      if (!me || me.id == null) {
        setError('這個 LINE 帳號尚未綁定員工資料。\n請先完成綁定，或聯絡人資協助。');
        return;
      }
      await signIn(userId, (me.name as string) ?? fallbackName ?? null);
      router.replace('/(tabs)');
    } catch (e) {
      setError('無法確認員工資料，請確認網路連線後再試');
      setDetail(String(e));
    }
  };

  const onLineSignIn = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setDetail(null);
    try {
      const r = await lineLogin();
      switch (r.kind) {
        case 'cancelled':
          return; // 使用者自己取消，不跳紅字
        case 'unavailable':
          setError('LINE 登入需要正式版 App（dev build）才能使用；\nExpo Go 收不到 LINE 原生登入。開發中請用下方手動登入。');
          return;
        case 'failed':
          setError(r.message);
          setDetail(r.detail ?? null);
          return;
        case 'ok':
          await bindToEmployee(r.userId, r.displayName);
          return;
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const onManual = async (id: string) => {
    const uid = id.trim();
    if (!uid || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setDetail(null);
    try {
      await bindToEmployee(uid);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 28, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}
      keyboardShouldPersistTaps="handled">
      <View style={styles.brandBox}>
        <View style={styles.badge}><Ionicons name="id-card" size={34} color={C.accent} /></View>
        <Text style={styles.title}>SME Ops</Text>
        <Text style={styles.subtitle}>員工行動工作站</Text>
      </View>

      <View style={{ height: 36 }} />

      <Pressable
        onPress={onLineSignIn}
        disabled={busy}
        style={({ pressed }) => [styles.lineBtn, { opacity: busy ? 0.7 : pressed ? 0.9 : 1 }]}>
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Ionicons name="chatbubble" size={20} color="#fff" />
            <Text style={styles.lineBtnText}>使用 LINE 登入</Text>
          </>
        )}
      </Pressable>

      <Text style={styles.hint}>用你平常收公司通知的那個 LINE 帳號登入即可，不需要另外註冊。</Text>

      {error ? (
        <View style={styles.errBox}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Ionicons name="alert-circle" size={20} color={C.danger} />
            <Text style={styles.errText}>{error}</Text>
          </View>
          {detail ? (
            <>
              <Pressable onPress={() => setShowDetail((v) => !v)} hitSlop={6}>
                <Text style={styles.detailToggle}>{showDetail ? '收合技術細節' : '顯示技術細節'}</Text>
              </Pressable>
              {showDetail ? <Text style={styles.detailText} selectable>{detail}</Text> : null}
            </>
          ) : null}
        </View>
      ) : null}

      {/* 開發模式：手動輸入身分（模擬器沒裝 LINE，靠這條驗後端串接）。
          __DEV__ 在正式版會被編掉，不會流到員工手上。 */}
      {__DEV__ ? (
        <View style={styles.devBox}>
          <View style={styles.divider} />
          <Text style={styles.devLabel}>開發模式 · 手動輸入身分</Text>
          <TextInput
            value={manualId}
            onChangeText={setManualId}
            placeholder="LINE User ID（U 開頭 33 碼）"
            placeholderTextColor={C.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <Pressable style={[styles.devBtn, { flex: 1 }]} onPress={() => onManual(manualId)}>
              <Text style={styles.devBtnText}>以此身分登入</Text>
            </Pressable>
            <Pressable style={[styles.devBtn, styles.devBtnGhost]} onPress={() => onManual(DEV_LINE_USER_ID)}>
              <Text style={[styles.devBtnText, { color: C.accent }]}>用開發帳號（劉家君）</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  brandBox: { alignItems: 'center' },
  badge: { width: 72, height: 72, borderRadius: 22, backgroundColor: C.accentDim, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '800', color: C.text, letterSpacing: 0.5 },
  subtitle: { fontSize: 14, color: C.textSecondary, marginTop: 4 },
  lineBtn: { height: 54, borderRadius: 14, backgroundColor: LINE_GREEN, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  lineBtnText: { fontSize: 18, fontWeight: '800', color: '#fff' },
  hint: { fontSize: 13, color: C.textMuted, textAlign: 'center', marginTop: 16, lineHeight: 20 },
  errBox: { backgroundColor: C.dangerDim, borderRadius: 14, padding: 14, marginTop: 24 },
  errText: { flex: 1, fontSize: 14.5, color: C.text, lineHeight: 21 },
  detailToggle: { fontSize: 13, color: C.info, textDecorationLine: 'underline', marginTop: 10, marginLeft: 28 },
  detailText: { fontSize: 12, color: C.textSecondary, marginTop: 6, marginLeft: 28 },
  devBox: { marginTop: 32 },
  divider: { height: 1, backgroundColor: C.border, marginBottom: 14 },
  devLabel: { fontSize: 12, color: C.textMuted, marginBottom: 10 },
  input: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, paddingHorizontal: 14, fontSize: 14, color: C.text },
  devBtn: { height: 44, borderRadius: 11, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  devBtnGhost: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.accent },
  devBtnText: { fontSize: 13.5, fontWeight: '700', color: C.white },
});
