import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileIcon } from '@/components/profile/ProfileIcons';
import { FocusPressable } from '@/components/FocusPressable';
import { useCatalogue } from '@/data/catalogue';
import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, glass, radii, spacing, typography } from '@/theme/tokens';

/**
 * Profile: compact account header plus navigation into the dedicated
 * screens. All individual settings live in the Settings hub (/settings) and
 * its sub-screens; nothing is duplicated here and nothing is invented.
 */
export function ProfileScreen() {
  const { t, isRTL } = useLanguage();
  const { account } = useCatalogue();
  const insets = useSafeAreaInsets();
  const displayName = account?.name?.trim() || account?.username?.trim() || t('guest');
  const initial = displayName.trim().charAt(0).toUpperCase() || 'C';

  const destinations = useMemo(
    () => [
      { label: t('settingsTitle'), route: '/settings' as const },
      { label: t('watchHistory'), route: '/history' as const },
      { label: t('downloads'), route: '/downloads' as const },
    ],
    [t],
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.xl,
        },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.column}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarInitial}>{initial}</Text>
          </View>
          <Text style={styles.name}>{displayName}</Text>
          {account?.username ? (
            <Text style={styles.identifier}>
              {t('signedInAs', { username: account.username })}
            </Text>
          ) : null}
          {account?.expiration ? (
            <View style={styles.statusChip}>
              <ProfileIcon name="check" color={colors.accent} size={14} />
              <Text style={styles.statusChipText}>
                {t('accountExpiration')}: {account.expiration}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.group}>
          {destinations.map((destination, index) => (
            <View key={destination.label}>
              {index > 0 ? <View style={styles.rowDivider} /> : null}
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={destination.label}
                onPress={() => router.push(destination.route)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                <Text style={styles.rowTitle}>{destination.label}</Text>
                <View style={isRTL ? styles.chevronRtl : undefined}>
                  <ProfileIcon name="chevron" color={colors.textTertiary} size={16} />
                </View>
              </FocusPressable>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
  },
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  header: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: radii.capsule,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  avatarInitial: {
    fontSize: 36,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.md,
  },
  identifier: {
    fontSize: typography.body,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.capsule,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  statusChipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  group: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.separator,
  },
  rowTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  chevronRtl: {
    transform: [{ scaleX: -1 }],
  },
  pressed: {
    opacity: glass.pressedOpacity,
  },
});
