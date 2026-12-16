import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileIcon } from '@/components/profile/ProfileIcons';
import { clearAllCaches, getCacheSummary, type CacheSummary } from '@/cache/manager';
import { useCatalogue } from '@/data/catalogue';
import { useLanguage, type Language } from '@/i18n/LanguageProvider';
import { FocusPressable } from '@/components/FocusPressable';
import { UpdatesSection } from '@/components/settings/UpdatesSection';
import { getInstalledInfo } from '@/updates/updates';
import { colors, glass, radii, spacing, typography } from '@/theme/tokens';

/**
 * Complete Profile experience: one premium screen holding the compact
 * account header and every real setting the app has — account information,
 * appearance & language (inline selection), library shortcuts, storage &
 * cache, app updates and application information. Nothing is invented:
 * sections that have no backing functionality (edit profile, playback
 * preferences, download quality, notification toggles, privacy controls)
 * do not appear. No Firebase is used; account data comes from the
 * catalogue API session only.
 */

const APP_ICON = require('../../../assets/app-icon-192.png') as number;

const LANGUAGE_OPTIONS: { value: Language; label: string }[] = [
  { value: 'ar', label: 'العربية' },
  { value: 'en', label: 'English' },
];

export function ProfileScreen() {
  const { t, language, setLanguage, isRTL } = useLanguage();
  const { account, signOut } = useCatalogue();
  const insets = useSafeAreaInsets();
  const installed = useMemo(() => getInstalledInfo(), []);
  const [languageOpen, setLanguageOpen] = useState(false);
  const displayName =
    account?.name?.trim() || account?.username?.trim() || t('guest');
  const initial = displayName.trim().charAt(0).toUpperCase() || 'C';
  const signedIn = Boolean(account?.username);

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

        {/* ── A. Profile header: compact, honest, no fabricated data ── */}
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

        {/* ── B. Account ── */}
        {signedIn ? (
          <>
            <Text style={styles.sectionTitle}>{t('accountTitle')}</Text>
            <View style={styles.group}>
              <View style={styles.row}>
                <Text style={styles.rowTitle}>{t('accountUsername')}</Text>
                <Text style={styles.rowValue}>{account?.username}</Text>
              </View>
              {account?.expiration ? (
                <>
                  <View style={styles.rowDivider} />
                  <View style={styles.row}>
                    <Text style={styles.rowTitle}>{t('accountExpiration')}</Text>
                    <Text style={styles.rowValue}>{account.expiration}</Text>
                  </View>
                </>
              ) : null}
              {account?.remainingDays != null ? (
                <>
                  <View style={styles.rowDivider} />
                  <View style={styles.row}>
                    <Text style={styles.rowTitle}>{t('accountRemaining')}</Text>
                    <Text style={styles.rowValue}>{String(account.remainingDays)}</Text>
                  </View>
                </>
              ) : null}
              <View style={styles.rowDivider} />
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('signOut')}
                onPress={() => void signOut()}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                <Text style={[styles.rowTitle, styles.signOutLabel]}>{t('signOut')}</Text>
              </FocusPressable>
            </View>
          </>
        ) : null}

        {/* ── C. Appearance & Language: inline selection, no subpages ── */}
        <Text style={styles.sectionTitle}>{t('preferencesTitle')}</Text>
        <View style={styles.group}>
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('language')}
            accessibilityState={{ expanded: languageOpen }}
            onPress={() => setLanguageOpen(true)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <ProfileIcon name="language" color={colors.accent} size={20} />
            <Text style={styles.rowTitle}>{t('language')}</Text>
            <Text style={styles.rowValue}>
              {language === 'ar' ? 'العربية' : 'English'}
            </Text>
            <View style={isRTL ? styles.chevronRtl : undefined}>
              <ProfileIcon name="chevron" color={colors.textTertiary} size={16} />
            </View>
          </FocusPressable>
          <View style={styles.rowDivider} />
          <View style={styles.row}>
            <ProfileIcon name="appearance" color={colors.accent} size={20} />
            <Text style={styles.rowTitle}>{t('appearance')}</Text>
            <Text style={styles.rowValue}>{t('darkBlack')}</Text>
          </View>
        </View>

        {/* ── Library shortcuts ── */}
        <Text style={styles.sectionTitle}>{t('myContent')}</Text>
        <View style={styles.group}>
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('watchHistory')}
            onPress={() => router.push('/history')}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <Text style={styles.rowTitle}>{t('watchHistory')}</Text>
            <View style={isRTL ? styles.chevronRtl : undefined}>
              <ProfileIcon name="chevron" color={colors.textTertiary} size={16} />
            </View>
          </FocusPressable>
          <View style={styles.rowDivider} />
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('downloads')}
            onPress={() => router.push('/downloads')}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <Text style={styles.rowTitle}>{t('downloads')}</Text>
            <View style={isRTL ? styles.chevronRtl : undefined}>
              <ProfileIcon name="chevron" color={colors.textTertiary} size={16} />
            </View>
          </FocusPressable>
        </View>

        {/* ── Storage & cache (real actions only) ── */}
        <CacheSection />

        {/* ── App updates (automatic detection + honest status) ── */}
        <UpdatesSection />

        {/* ── Application information: name, version, build. No privacy
             policy / terms exist, so nothing is fabricated. ── */}
        <Text style={styles.sectionTitle}>{t('aboutTitle')}</Text>
        <View style={styles.group}>
          <View style={styles.row}>
            <Image source={APP_ICON} style={styles.aboutIcon} />
            <Text style={styles.rowTitle}>CINE</Text>
            <Text style={styles.rowValue}>
              {t('appVersion', {
                version: installed.version,
                build: installed.buildNumber != null ? String(installed.buildNumber) : '—',
              })}
            </Text>
          </View>
        </View>
      </View>

      {/* Language selection: compact bottom sheet. Dismisses on backdrop
          tap and on Android back (onRequestClose); marks the selected
          value; accessible as a dialog. */}
      <Modal
        transparent
        visible={languageOpen}
        animationType="fade"
        onRequestClose={() => setLanguageOpen(false)}
        accessibilityViewIsModal>
        <Pressable
          accessibilityLabel={t('cancel')}
          onPress={() => setLanguageOpen(false)}
          style={styles.sheetBackdrop}>
          <Pressable
            accessible={false}
            style={styles.sheet}>
            <Text style={styles.sheetTitle}>{t('language')}</Text>
            {LANGUAGE_OPTIONS.map((option) => (
              <FocusPressable
                focusScale={1}
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ selected: language === option.value }}
                accessibilityLabel={option.label}
                onPress={() => {
                  setLanguage(option.value);
                  setLanguageOpen(false);
                }}
                style={({ pressed }) => [
                  styles.row,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.rowTitle}>{option.label}</Text>
                {language === option.value ? (
                  <ProfileIcon name="check" color={colors.accent} size={18} />
                ) : null}
              </FocusPressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

function formatWhen(timestamp: number, language: Language): string {
  try {
    return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(timestamp);
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}

/**
 * Truthful cache panel: shows what is stored, refreshes the catalogue on
 * demand, and clears only cache records plus cached artwork. Downloads and
 * playback progress are deliberately outside this scope.
 */
function CacheSection() {
  const { t, language } = useLanguage();
  const { reloadCatalogue, catalogueUpdatedAt } = useCatalogue();
  const [summary, setSummary] = useState<CacheSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const refreshStats = useCallback(async () => {
    setSummary(await getCacheSummary());
  }, []);

  useEffect(() => {
    let alive = true;
    void getCacheSummary().then((next) => {
      if (alive) setSummary(next);
    });
    return () => {
      alive = false;
    };
  }, [catalogueUpdatedAt]);

  const handleRefresh = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await reloadCatalogue();
      await refreshStats();
    } finally {
      setBusy(false);
    }
  };

  const handleClear = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await clearAllCaches();
      await refreshStats();
      setNotice(t('cacheCleared'));
    } finally {
      setConfirming(false);
      setBusy(false);
    }
  };

  const catalogueValue = summary?.catalogueSavedAt
    ? t('cacheUpdated', { time: formatWhen(summary.catalogueSavedAt, language) })
    : t('cacheEmpty');

  return (
    <>
      <Text style={styles.sectionTitle}>{t('storageCache')}</Text>
      <View style={styles.group}>
        <View style={styles.row}>
          <Text style={styles.rowTitle}>{t('cacheCatalogue')}</Text>
          <Text style={styles.rowValue}>{catalogueValue}</Text>
        </View>
      </View>
      <View style={styles.cacheActions}>
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={t('cacheRefresh')}
          disabled={busy}
          onPress={() => void handleRefresh()}
          style={({ pressed }) => [styles.cacheButton, pressed && styles.pressed]}>
          {busy ? (
            <ActivityIndicator size="small" color={colors.textPrimary} />
          ) : (
            <Text style={styles.cacheButtonText}>{t('cacheRefresh')}</Text>
          )}
        </FocusPressable>
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={confirming ? t('cacheClearConfirm') : t('cacheClear')}
          disabled={busy}
          onPress={() => void handleClear()}
          style={({ pressed }) => [
            styles.cacheButton,
            styles.cacheDanger,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.cacheDangerText}>
            {confirming ? t('cacheClearConfirm') : t('cacheClear')}
          </Text>
        </FocusPressable>
      </View>
      {notice ? <Text style={styles.note}>{notice}</Text> : null}
    </>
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
    overflow: 'hidden',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surfaceElevated,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    paddingBottom: 28,
  },
  sheetTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: colors.textTertiary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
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
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.textTertiary,
    marginBottom: spacing.md,
    marginTop: spacing.xl,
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
  rowValue: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'right',
  },
  chevronRtl: {
    transform: [{ scaleX: -1 }],
  },
  signOutLabel: {
    color: colors.error,
  },
  cacheActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  cacheButton: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.capsule,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cacheButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  cacheDanger: {
    borderColor: colors.error,
  },
  cacheDangerText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.error,
  },
  aboutIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
  },
  note: {
    fontSize: typography.body,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
  pressed: {
    opacity: glass.pressedOpacity,
  },
});
