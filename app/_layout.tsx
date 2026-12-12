import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BootLoadingScreen, SignInScreen } from '@/components/auth/SignInScreen';
import { CatalogueProvider, useCatalogue } from '@/data/catalogue';
import { DownloadNotificationBridge } from '@/downloads/DownloadNotificationBridge';
import { LanguageProvider } from '@/i18n/LanguageProvider';
import { colors } from '@/theme/tokens';

function AuthGate({ children }: { children: ReactNode }) {
  const { authStatus } = useCatalogue();

  if (authStatus === 'booting') return <BootLoadingScreen />;
  if (authStatus === 'signed_out') return <SignInScreen />;
  return <>{children}</>;
}

export default function RootLayout() {
  const content = (
    <AuthGate>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="genre/[slug]" />
        <Stack.Screen name="collection/[key]" />
        <Stack.Screen name="history" />
        <Stack.Screen name="downloads" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="movie/[id]" />
        <Stack.Screen name="tv/[id]" />
        <Stack.Screen name="player" options={{ animation: 'fade' }} />
      </Stack>
    </AuthGate>
  );

  return (
    <LanguageProvider>
      <SafeAreaProvider>
        <CatalogueProvider>
          <StatusBar style="light" />
          <DownloadNotificationBridge />
          <View style={styles.fill}>{content}</View>
        </CatalogueProvider>
      </SafeAreaProvider>
    </LanguageProvider>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
