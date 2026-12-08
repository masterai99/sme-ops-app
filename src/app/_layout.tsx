import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LangProvider } from '@/i18n';
import { IdentityProvider } from '@/lib/identity';
import { C } from '@/lib/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LangProvider>
      <IdentityProvider>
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
