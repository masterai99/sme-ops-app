import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LangProvider } from '@/i18n';
import { AppServices } from '@/lib/app-services';
import { IdentityProvider, useIdentity } from '@/lib/identity';
import { initMonitoring, wrapRoot } from '@/lib/monitoring';
import { C } from '@/lib/theme';

// Sentry 要在第一個畫面之前啟動，才接得到啟動期的錯誤
initMonitoring();

function RootLayout() {
  return (
    <SafeAreaProvider>
      <LangProvider>
      <IdentityProvider>
        <AppServices />
        <StatusBar style="dark" />
        <RootNav />
      </IdentityProvider>
      </LangProvider>
    </SafeAreaProvider>
  );
}

// 登入閘門：未登入一律導到 /login，已登入卻停在登入頁則導回 App。
function RootNav() {
  const { ready, lineUserId } = useIdentity();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    const onLogin = segments[0] === 'login';
    // 隱私權政策未登入也要看得到（登入頁有連結；Apple 審核要求）
    const isPublic = segments[0] === 'privacy';
    if (!lineUserId && !onLogin && !isPublic) router.replace('/login');
    else if (lineUserId && onLogin) router.replace('/(tabs)');
  }, [ready, lineUserId, segments, router]);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={C.accent} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="login" options={{ animation: 'fade' }} />
    </Stack>
  );
}

export default wrapRoot(RootLayout);
