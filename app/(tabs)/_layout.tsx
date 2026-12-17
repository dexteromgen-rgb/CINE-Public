import { Tabs } from 'expo-router';

import { CINEFloatingTabBar } from '@/components/navigation/CINEFloatingTabBar';
import { useConnectivity } from '@/connectivity';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useResponsive } from '@/theme/responsive';
import { colors } from '@/theme/tokens';

export default function TabsLayout() {
  const { t, isRTL } = useLanguage();
  const { railVisible, railOffset } = useResponsive();
  const online = useConnectivity();
  // With the tablet/TV rail, scenes leave room at the reading-start side
  // so nothing hides under it. Explicit left/right: logical padding does
  // not flip reliably on web.
  const sceneInset = railVisible
    ? isRTL
      ? { paddingRight: railOffset }
      : { paddingLeft: railOffset }
    : null;
  return (
    <Tabs
      tabBar={(props) => (online ? <CINEFloatingTabBar {...props} /> : null)}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background, ...sceneInset },
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: t('tabHome'), href: online ? undefined : null }}
      />
      <Tabs.Screen
        name="search"
        options={{ title: t('tabSearch'), href: online ? undefined : null }}
      />
      <Tabs.Screen
        name="library"
        options={{ title: t('tabLibrary'), href: online ? undefined : null }}
      />
      <Tabs.Screen name="downloads" options={{ title: t('tabDownloads') }} />
      <Tabs.Screen
        name="profile"
        options={{ title: t('tabProfile'), href: online ? undefined : null }}
      />
    </Tabs>
  );
}
