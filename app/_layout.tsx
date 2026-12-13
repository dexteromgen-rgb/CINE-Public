import { router, Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BootLoadingScreen, SignInScreen } from '@/components/auth/SignInScreen';
import { startConnectivityMonitoring, useConnectivity } from '@/connectivity';
import { CatalogueProvider, useCatalogue } from '@/data/catalogue';
import { DownloadNotificationBridge } from '@/downloads/DownloadNotificationBridge';
import { LanguageProvider } from '@/i18n/LanguageProvider';
import { UpdateDialog } from '@/components/settings/UpdateDialog';
import { useAutoUpdateWatcher } from '@/updates/autoCheck';
import { colors } from '@/theme/tokens';

// The native splash (pure black, centered CINE logo, configured in app.json)
// stays up until the React tree has mounted below.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function AuthGate({ children }: { children: ReactNode }) {
  const { authStatus } = useCatalogue();
  const offline = !useConnectivity();

  // Offline Mode never needs the API: downloads live on the device, so the
  // sign-in gate and the boot spinner are skipped while there is no internet.
  if (offline && authStatus !== 'signed_in') return <>{children}</>;
  if (authStatus === 'booting') return <BootLoadingScreen />;
  if (authStatus === 'signed_out') return <SignInScreen />;
  return <>{children}</>;
}

/**
 * Offline Mode routing: with no validated internet the Downloads screen
 * becomes the primary destination. Online routes (tabs, details,
 * collections) are left as-is so recovery needs no route duplication; the
 * player and history are also left alone so local playback is not
 * interrupted by the switch in either direction.
 */
function OfflineController() {
  const online = useConnectivity();
  const pathname = usePathname() ?? '/';

  useEffect(() => {
    startConnectivityMonitoring();
  }, []);

  useEffect(() => {
    if (online) return;
    const offlineSafe =
      pathname.startsWith('/downloads') ||
      pathname.startsWith('/player') ||
      pathname.startsWith('/history');
    if (!offlineSafe) router.replace('/downloads');
  }, [online, pathname]);

  return null;
}

function UpdatePopup() {
  // Real automatic detection: launch + throttled foreground checks against
  // the official source. Renders nothing when up to date, offline, or the
  // user dismissed this version.
  const { available, popupVersion, dismiss } = useAutoUpdateWatcher();
  if (!available || !popupVersion) return null;
  return <UpdateDialog available={available} onDismiss={() => void dismiss()} />;
}

export default function RootLayout() {
  // Initialization that must finish before the splash is released is done;
  // fonts are system fonts and Firebase is not used, so one mounted hide is
  // the correct timing. Errors are swallowed: the app must never hang on
  // splash because hideAsync was rejected.
  useEffect(() => {
    void SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  const content = (
    <AuthGate>
      <OfflineController />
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
          <UpdatePopup />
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
