import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { IdentityProvider, useIdentity } from '@/lib/identity';
import { C } from '@/lib/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <IdentityProvider>
        <StatusBar style="dark" />
        <RootNav />
      </IdentityProvider>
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
    if (!lineUserId && !onLogin) router.replace('/login');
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
