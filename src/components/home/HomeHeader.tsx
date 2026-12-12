import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, spacing, typography } from '@/theme/tokens';
import { GlassIconButton } from '@/components/navigation/GlassSurface';
import { TabIcon } from '@/components/navigation/TabIcon';

export function HomeHeader() {
  const router = useRouter();
  const { t } = useLanguage();

  return (
    <View style={styles.container}>
      <View style={styles.brandBlock}>
        <Text style={styles.brand}>CINE</Text>
      </View>
      <View style={styles.actions}>
        <GlassIconButton accessibilityLabel={t('tabSearch')} onPress={() => router.navigate('/search')}>
          <TabIcon route="search" color={colors.textPrimary} focused={false} />
        </GlassIconButton>
        <GlassIconButton accessibilityLabel={t('tabProfile')} onPress={() => router.navigate('/profile')}>
          <TabIcon route="profile" color={colors.textPrimary} focused={false} />
        </GlassIconButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  brandBlock: {
    gap: 2,
  },
  brand: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 3,
    color: colors.textPrimary,
  },
  greeting: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
