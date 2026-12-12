import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabIcon } from '@/components/navigation/TabIcon';
import { ProfileIcon } from '@/components/profile/ProfileIcons';
import { useCatalogue } from '@/data/catalogue';
import { useLanguage } from '@/i18n/LanguageProvider';
import { FocusPressable } from '@/components/FocusPressable';
import { useResponsive } from '@/theme/responsive';
import { colors, glass, radii, spacing, typography } from '@/theme/tokens';

type Row = {
  title: string;
  value?: string;
  onPress: () => void;
};

/**
 * Personal profile page. There is no account system yet, so the header
 * shows an honest guest state instead of an invented name or email, and
 * Edit Profile is present but disabled until accounts exist.
 */
export function ProfileScreen() {
  const { t, language } = useLanguage();
  const { account, signOut } = useCatalogue();
  const insets = useSafeAreaInsets();
  const { railVisible, bottomClearance } = useResponsive();
  const wide = railVisible;
  const displayName = account?.name?.trim() || account?.username?.trim() || t('guest');
  const displaySub = account?.username
    ? t('signedInAs', { username: account.username })
    : t('signInNotSetUp');

  const content: Row[] = [
    { title: t('watchHistory'), onPress: () => router.push('/history') },
    { title: t('downloads'), onPress: () => router.push('/downloads') },
  ];
  const settings: Row[] = [
    {

      title: t('language'),
      value: language === 'ar' ? 'العربية' : 'English',
      onPress: () => router.push('/settings'),
    },
    {

      title: t('appearance'),
      value: t('darkBlack'),
      onPress: () => router.push('/settings'),
    },
  ];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.lg,
          paddingBottom: bottomClearance + insets.bottom,
        },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={[styles.column, wide && styles.columnWide]}>
        <Text style={styles.title}>{t('profileTitle')}</Text>

        <View style={styles.header}>
          <View style={styles.avatar}>
            <View style={styles.avatarIcon}>
              <TabIcon route="profile" color={colors.textSecondary} focused={false} />
            </View>
          </View>
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.email}>{displaySub}</Text>
          {account ? (
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('signOut')}
              onPress={() => void signOut()}
              style={({ pressed }) => [styles.signOutButton, pressed && styles.pressed]}>
              <Text style={styles.signOutText}>{t('signOut')}</Text>
            </FocusPressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('editProfileLabel')}
              accessibilityState={{ disabled: true }}
              disabled
              style={styles.editButton}>
              <Text style={styles.editText}>{t('editProfile')}</Text>
            </Pressable>
          )}
        </View>

        <Section title={t('myContent')} rows={content} />
        <Section title={t('settingsGroup')} rows={settings} />
      </View>
    </ScrollView>
  );
}

function Section({ title, rows }: { title: string; rows: Row[] }) {
  const { isRTL } = useLanguage();
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.group}>
        {rows.map((row, index) => (
          <FocusPressable
            focusScale={1}
            key={row.title}
            accessibilityRole="button"
            accessibilityLabel={row.value ? `${row.title}, ${row.value}` : row.title}
            onPress={row.onPress}
            style={({ pressed }) => [
              styles.row,
              index > 0 && styles.rowDivider,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.rowTitle}>{row.title}</Text>
            {row.value ? <Text style={styles.rowValue}>{row.value}</Text> : null}
            <View style={isRTL ? styles.chevronRtl : undefined}>
              <ProfileIcon name="chevron" color={colors.textTertiary} size={18} />
            </View>
          </FocusPressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  column: {
    width: '100%',
    maxWidth: 640,
  },
  columnWide: {
    maxWidth: 720,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  header: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  avatar: {
    width: 104,
    height: 104,
    borderRadius: radii.capsule,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarIcon: {
    transform: [{ scale: 2.2 }],
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  email: {
    fontSize: typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  editButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.capsule,
    backgroundColor: colors.surfaceElevated,
    opacity: 0.55,
  },
  editText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  signOutButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.capsule,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.textTertiary,
    marginBottom: spacing.md,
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
    minHeight: 60,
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
  rowValue: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  chevronRtl: {
    transform: [{ scaleX: -1 }],
  },
  pressed: {
    opacity: glass.pressedOpacity,
  },
});
