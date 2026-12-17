import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { Api } from '@/lib/api';
import { useIdentity } from '@/lib/identity';
import { lineLogin } from '@/lib/lineLogin';
import { C } from '@/lib/theme';

// LINE 品牌綠 —— 第三方登入鈕用品牌色是慣例，讓人一眼認出「這是 LINE 登入」。
const LINE_GREEN = '#06C755';

const TERMS_URL = 'https://01hr.findyourlight.tw/terms.html';

type Candidate = { id: number; name: string; name_en?: string | null; store?: string | null };

// 登入頁（對齊 Flutter login_page.dart + 自助綁定）。
// 流程：LINE 登入拿 line_user_id → me() 綁得到員工就進 App；綁不到 → 進「輸入姓名綁定」
// （呼叫 liff_bind_by_name，配到一位就綁、多位讓你選），取代官方帳號 /註冊。
export default function LoginScreen() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { signIn } = useIdentity();

  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [manualId, setManualId] = useState('');

  // Email 登入（目前只給商店審核用的示範帳號；一般員工用 LINE）
  const [showEmail, setShowEmail] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // 綁定模式：拿到 LINE 身分但還沒綁員工時進入
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pendingName, setPendingName] = useState<string | null>(null);
  const [bindName, setBindName] = useState('');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [taxId, setTaxId] = useState('');       // 公司統編（8 碼）
  const [orgName, setOrgName] = useState<string | null>(null); // 查到的公司名
  const [orgChecking, setOrgChecking] = useState(false);

  // 統編滿 8 碼 → 查公司名給使用者確認沒打錯
  const onTaxId = (text: string) => {
    const v = text.replace(/[^0-9]/g, '').slice(0, 8);
    setTaxId(v);
    setOrgName(null);
    if (v.length === 8) {
      setOrgChecking(true);
      new Api(pendingId ?? '').orgByTaxId(v)
        .then((r) => setOrgName(r.ok ? (r.name ?? '') : ''))
        .finally(() => setOrgChecking(false));
    }
  };

  const enter = async (userId: string, displayName?: string | null) => {
    // LINE 認得 ≠ 公司認得。查得到員工才算登入；查不到就進自助綁定。
    try {
      const me = await new Api(userId).me();
      if (me && me.id != null) {
        await signIn(userId, (me.name as string) ?? displayName ?? null);
        router.replace('/(tabs)');
        return;
      }
      // 尚未綁定 → 進綁定模式
      setPendingId(userId);
      setPendingName(displayName ?? null);
      setBindName(displayName ?? '');
      setCandidates([]);
      setError(null);
      setDetail(null);
    } catch (e) {
      setError(t('無法確認員工資料，請確認網路連線後再試'));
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
          return;
        case 'unavailable':
          setError(t('LINE 登入需要正式版 App（dev build）才能使用；\nExpo Go 收不到 LINE 原生登入。開發中請用下方手動登入。'));
          return;
        case 'failed':
          setError(t(r.message));
          setDetail(r.detail ?? null);
          return;
        case 'ok':
          await enter(r.userId, r.displayName);
          return;
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const onEmailSignIn = async () => {
    if (!email.trim() || !password || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setDetail(null);
    try {
      const id = await Api.emailLogin(email, password);
      if (!id) {
        setError(t('Email 或密碼不正確'));
        return;
      }
      await enter(id);
    } catch (e) {
      if (String(e).includes('LOGIN_LOCKED')) {
        setError(t('密碼錯誤次數太多，請 15 分鐘後再試'));
      } else {
        setError(t('無法登入，請確認網路連線後再試'));
        setDetail(String(e));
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
      await enter(uid);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  // 自助綁定：以 pendingId 這個 line_user_id + 姓名綁員工
  const doBind = async (name: string) => {
    const nm = name.trim();
    if (!pendingId || !nm || busyRef.current) return;
    if (taxId.length !== 8) { setError(t('請輸入 8 碼公司統編')); return; }
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const r = await new Api(pendingId).bindByName(nm, pendingName, taxId);
      if (r.ok) {
        await signIn(pendingId, (r.name as string) ?? pendingName ?? null);
        router.replace('/(tabs)');
        return;
      }
      if (r.error === 'MULTIPLE') {
        setCandidates(Array.isArray(r.candidates) ? (r.candidates as Candidate[]) : []);
        setError(t('找到多位同名員工，請點選你本人：'));
      } else if (r.error === 'ORG_NOT_FOUND') {
        setCandidates([]);
        setError(t('查不到這個統編的公司，請確認公司統編是否正確。'));
      } else if (r.error === 'NOT_FOUND') {
        setCandidates([]);
        setError(t('這家公司查不到在職員工「{name}」。\n請確認姓名是否正確，或聯絡人資協助。', { name: nm }));
      } else if (String(r.error ?? '').includes('LINE_ACCOUNT_ARCHIVED')) {
        setCandidates([]);
        setError(t('這個 LINE 帳號已刪除，無法再綁定。如需恢復，請聯絡人資。'));
      } else if (r.error === 'NAME_REQUIRED') {
        setError(t('請輸入你的姓名'));
      } else {
        setError(t('綁定失敗，請稍後再試'));
        setDetail(String(r.error ?? ''));
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const backToLogin = () => {
    setPendingId(null);
    setPendingName(null);
    setCandidates([]);
    setError(null);
    setDetail(null);
    setTaxId('');
    setOrgName(null);
  };

  const binding = pendingId != null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 28, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}
      keyboardShouldPersistTaps="handled">
      <View style={styles.brandBox}>
        <View style={styles.badge}><Ionicons name={binding ? 'link' : 'id-card'} size={34} color={C.accent} /></View>
        <Text style={styles.title}>SME Ops</Text>
        <Text style={styles.subtitle}>{binding ? t('綁定員工資料') : t('員工行動工作站')}</Text>
      </View>

      <View style={{ height: 32 }} />

      {binding ? (
        <>
          <Text style={styles.bindHint}>{t('第一次使用 —— 輸入公司統編 + 你的姓名完成綁定，之後用這個 LINE 就能直接登入。')}</Text>
          <TextInput
            value={taxId}
            onChangeText={onTaxId}
            placeholder={t('公司統編（8 碼）')}
            placeholderTextColor={C.textMuted}
            keyboardType="number-pad"
            maxLength={8}
            style={styles.input}
            autoFocus
          />
          {taxId.length === 8 ? (
            orgChecking ? <Text style={styles.orgChecking}>{t('查詢公司中…')}</Text>
              : orgName ? <Text style={styles.orgFound}>✓ {t('公司：{name}', { name: orgName })}</Text>
              : <Text style={styles.orgMiss}>{t('查不到這個統編的公司')}</Text>
          ) : null}
          <View style={{ height: 10 }} />
          <TextInput
            value={bindName}
            onChangeText={setBindName}
            placeholder={t('你的姓名（與公司名冊相同）')}
            placeholderTextColor={C.textMuted}
            style={styles.input}
          />
          <Pressable
            onPress={() => doBind(bindName)}
            disabled={busy}
            style={({ pressed }) => [styles.primaryBtn, { opacity: busy ? 0.7 : pressed ? 0.9 : 1 }]}>
            {busy ? <ActivityIndicator color={C.white} /> : <Text style={styles.primaryBtnText}>{t('綁定並登入')}</Text>}
          </Pressable>

          {candidates.length > 0 ? (
            <View style={{ marginTop: 16 }}>
              {candidates.map((c) => (
                <Pressable key={c.id} style={styles.candidate} onPress={() => doBind(c.name)}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.candidateName}>{c.name}{c.name_en ? `（${c.name_en}）` : ''}</Text>
                    {c.store ? <Text style={styles.candidateSub}>{c.store}</Text> : null}
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={C.textMuted} />
                </Pressable>
              ))}
            </View>
          ) : null}

          {error ? <ErrorBox message={error} detail={detail} show={showDetail} onToggle={() => setShowDetail((v) => !v)} /> : null}

          <Pressable onPress={backToLogin} hitSlop={8} style={{ marginTop: 20, alignItems: 'center' }}>
            <Text style={styles.backText}>← {t('換一個帳號登入')}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Pressable
            onPress={onLineSignIn}
            disabled={busy}
            style={({ pressed }) => [styles.lineBtn, { opacity: busy ? 0.7 : pressed ? 0.9 : 1 }]}>
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="chatbubble" size={20} color="#fff" />
                <Text style={styles.lineBtnText}>{t('使用 LINE 登入')}</Text>
              </>
            )}
          </Pressable>

          <Text style={styles.hint}>{t('用你平常收公司通知的那個 LINE 帳號登入即可，不需要另外註冊。')}</Text>
          <View style={styles.legalRow}>
            <Text style={styles.privacyLink} onPress={() => router.push('/privacy')}>{t('隱私權政策')}</Text>
            <Text style={styles.privacyLink} onPress={() => WebBrowser.openBrowserAsync(TERMS_URL)}>{t('使用條款')}</Text>
          </View>

          {error ? <ErrorBox message={error} detail={detail} show={showDetail} onToggle={() => setShowDetail((v) => !v)} /> : null}

          {showEmail ? (
            <View style={styles.devBox}>
              <View style={styles.divider} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email"
                placeholderTextColor={C.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                textContentType="username"
                style={styles.input}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={t('密碼')}
                placeholderTextColor={C.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry
                textContentType="password"
                onSubmitEditing={onEmailSignIn}
                style={[styles.input, { marginTop: 10 }]}
              />
              <Pressable
                onPress={onEmailSignIn}
                disabled={busy}
                style={({ pressed }) => [styles.primaryBtn, { opacity: busy ? 0.7 : pressed ? 0.9 : 1 }]}>
                {busy ? <ActivityIndicator color={C.white} /> : <Text style={styles.primaryBtnText}>{t('登入')}</Text>}
              </Pressable>
            </View>
          ) : (
            <Pressable onPress={() => setShowEmail(true)} hitSlop={8} style={{ marginTop: 28, alignItems: 'center' }}>
              <Text style={styles.emailLink}>{t('使用 Email 登入')}</Text>
            </Pressable>
          )}

          {__DEV__ ? (
            <View style={styles.devBox}>
              <View style={styles.divider} />
              <Text style={styles.devLabel}>{t('開發模式 · 手動輸入身分')}</Text>
              <TextInput
                value={manualId}
                onChangeText={setManualId}
                placeholder={t('LINE User ID（U 開頭 33 碼）')}
                placeholderTextColor={C.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
              />
              <Pressable style={[styles.devBtn, { marginTop: 10 }]} onPress={() => onManual(manualId)}>
                <Text style={styles.devBtnText}>{t('以此身分登入')}</Text>
              </Pressable>
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

function ErrorBox({ message, detail, show, onToggle }: { message: string; detail: string | null; show: boolean; onToggle: () => void }) {
  const t = useT();
  return (
    <View style={styles.errBox}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Ionicons name="alert-circle" size={20} color={C.danger} />
        <Text style={styles.errText}>{message}</Text>
      </View>
      {detail ? (
        <>
          <Pressable onPress={onToggle} hitSlop={6}>
            <Text style={styles.detailToggle}>{show ? t('收合技術細節') : t('顯示技術細節')}</Text>
          </Pressable>
          {show ? <Text style={styles.detailText} selectable>{detail}</Text> : null}
        </>
      ) : null}
    </View>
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
  legalRow: { flexDirection: 'row', justifyContent: 'center', gap: 18 },
  privacyLink: { fontSize: 13, color: C.accent, textAlign: 'center', marginTop: 10, textDecorationLine: 'underline' },
  emailLink: { fontSize: 14, color: C.textSecondary, fontWeight: '600' },
  bindHint: { fontSize: 14, color: C.textSecondary, textAlign: 'center', marginBottom: 16, lineHeight: 21 },
  orgChecking: { fontSize: 12.5, color: C.textMuted, marginTop: 7, marginLeft: 4 },
  orgFound: { fontSize: 13, color: C.green, fontWeight: '700', marginTop: 7, marginLeft: 4 },
  orgMiss: { fontSize: 13, color: C.danger, fontWeight: '600', marginTop: 7, marginLeft: 4 },
  primaryBtn: { height: 52, borderRadius: 14, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  primaryBtnText: { fontSize: 17, fontWeight: '800', color: C.white },
  candidate: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, marginBottom: 8 },
  candidateName: { fontSize: 15.5, fontWeight: '700', color: C.text },
  candidateSub: { fontSize: 12.5, color: C.textMuted, marginTop: 2 },
  backText: { fontSize: 14, color: C.accent, fontWeight: '600' },
  errBox: { backgroundColor: C.dangerDim, borderRadius: 14, padding: 14, marginTop: 20 },
  errText: { flex: 1, fontSize: 14.5, color: C.text, lineHeight: 21 },
  detailToggle: { fontSize: 13, color: C.info, textDecorationLine: 'underline', marginTop: 10, marginLeft: 28 },
  detailText: { fontSize: 12, color: C.textSecondary, marginTop: 6, marginLeft: 28 },
  devBox: { marginTop: 32 },
  divider: { height: 1, backgroundColor: C.border, marginBottom: 14 },
  devLabel: { fontSize: 12, color: C.textMuted, marginBottom: 10 },
  input: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, paddingHorizontal: 14, fontSize: 14, color: C.text },
  devBtn: { height: 44, borderRadius: 11, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  devBtnText: { fontSize: 13.5, fontWeight: '700', color: C.white },
});
