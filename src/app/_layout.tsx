import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LangProvider } from '@/i18n';
import { AppServices } from '@/lib/app-services';
import { IdentityProvider } from '@/lib/identity';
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
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: C.bg },
          }}>
          <Stack.Screen name="(tabs)" />
        </Stack>
      </IdentityProvider>
      </LangProvider>
    </SafeAreaProvider>
  );
}

export default wrapRoot(RootLayout);
