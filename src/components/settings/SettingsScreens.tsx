import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileIcon, type ProfileIconName } from '@/components/profile/ProfileIcons';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { FocusPressable } from '@/components/FocusPressable';
import { clearAllCaches, getCacheSummary, type CacheSummary } from '@/cache/manager';
import { useCatalogue } from '@/data/catalogue';
import { useLanguage, type Language } from '@/i18n/LanguageProvider';
import { UpdatesSection } from '@/components/settings/UpdatesSection';
import { getInstalledInfo } from '@/updates/updates';
import { colors, glass, radii, spacing, typography } from '@/theme/tokens';

/**
 * Settings as a set of dedicated screens (rebuilt from the single-page
 * layout). The main screen is a category hub only; every category with real
 * functionality opens its own screen. Categories without backing
 * functionality (playback preferences, download quality, notification
 * toggles, privacy controls) are not invented. Watch History reuses the
 * existing /history route; nothing is duplicated.
 */

const APP_ICON = require('../../../assets/app-icon-192.png') as number;

const LANGUAGE_OPTIONS: { value: Language; label: string }[] = [
  { value: 'ar', label: 'العربية' },
  { value: 'en', label: 'English' },
];

/** Shared chrome: back header + centered readable column. */
function SettingsScreen({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { t, isRTL } = useLanguage();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.column}>
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={t('back')}
          onPress={() => router.back()}
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <View style={styles.backRow}>
            {isRTL ? (
              <ChevronRightIcon color={colors.accentText} size={18} />
            ) : (
              <ChevronLeftIcon color={colors.accentText} size={18} />
            )}
            <Text style={styles.backText}>{t('back')}</Text>
          </View>
        </FocusPressable>
        <Text style={styles.screenTitle}>{title}</Text>
        {children}
      </View>
    </ScrollView>
  );
}

type RowProps = {
  label: string;
  value?: string;
  icon?: ProfileIconName | null;
  onPress?: () => void;
  destructive?: boolean;
  isRTL?: boolean;
};

/** One setting row: static when there is no onPress, tappable otherwise. */
function SettingsRow({ label, value, icon, onPress, destructive, isRTL }: RowProps) {
  const content = (
    <>
      {icon ? <ProfileIcon name={icon} color={colors.accent} size={20} /> : null}
      <Text style={[styles.rowTitle, destructive ? styles.signOutLabel : null]}>{label}</Text>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      {onPress ? (
        <View style={isRTL ? styles.chevronRtl : undefined}>
          <ProfileIcon name="chevron" color={colors.textTertiary} size={16} />
        </View>
      ) : null}
    </>
  );
  if (!onPress) {
    return <View style={styles.row}>{content}</View>;
  }
  return (
    <FocusPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {content}
    </FocusPressable>
  );
}

function Divider(): React.ReactElement {
  return <View style={styles.rowDivider} />;
}

function Group({ children }: { children: React.ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

/* ── Hub ─────────────────────────────────────────────────────────────── */

export function SettingsHubScreen() {
  const { t, isRTL, language } = useLanguage();
  const { account } = useCatalogue();
  const installed = useMemo(() => getInstalledInfo(), []);

  const categories: { label: string; value?: string; onPress: () => void }[] = [
    {
      label: t('appearance'),
      value: t('darkBlack'),
      onPress: () => router.push('/settings/appearance'),
    },
    {
      label: t('language'),
      value: language === 'ar' ? 'العربية' : 'English',
      onPress: () => router.push('/settings/language'),
    },
    {
      label: t('storageCache'),
      onPress: () => router.push('/settings/storage'),
    },
    {
      label: t('watchHistory'),
      onPress: () => router.push('/history'),
    },
    ...(account?.username
      ? [
          {
            label: t('accountTitle'),
            value: account.username,
            onPress: () => router.push('/settings/account'),
          },
        ]
      : []),
    {
      label: t('aboutTitle'),
      value: t('appVersion', {
        version: installed.version,
        build: installed.buildNumber != null ? String(installed.buildNumber) : '—',
      }),
      onPress: () => router.push('/settings/about'),
    },
  ];

  return (
    <SettingsScreen title={t('settingsTitle')}>
      <Group>
        {categories.map((category, index) => (
          <View key={category.label}>
            {index > 0 ? <Divider /> : null}
            <SettingsRow
              label={category.label}
              value={category.value}
              onPress={category.onPress}
              isRTL={isRTL}
            />
          </View>
        ))}
      </Group>
    </SettingsScreen>
  );
}

/* ── Appearance ──────────────────────────────────────────────────────── */

export function AppearanceScreen() {
  const { t, isRTL } = useLanguage();
  return (
    <SettingsScreen title={t('appearance')}>
      <Group>
        <SettingsRow label={t('darkBlack')} value={t('selected')} icon="appearance" isRTL={isRTL} />
      </Group>
    </SettingsScreen>
  );
}

/* ── Language ────────────────────────────────────────────────────────── */

export function LanguageScreen() {
  const { t, language, setLanguage } = useLanguage();
  return (
    <SettingsScreen title={t('language')}>
      <Group>
        {LANGUAGE_OPTIONS.map((option, index) => (
          <View key={option.value}>
            {index > 0 ? <Divider /> : null}
            <FocusPressable
              focusScale={1}
              accessibilityRole="radio"
              accessibilityState={{ selected: language === option.value }}
              accessibilityLabel={option.label}
              onPress={() => setLanguage(option.value)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
              <Text style={styles.rowTitle}>{option.label}</Text>
              {language === option.value ? (
                <ProfileIcon name="check" color={colors.accent} size={18} />
              ) : null}
            </FocusPressable>
          </View>
        ))}
      </Group>
    </SettingsScreen>
  );
}

/* ── Storage & cache ─────────────────────────────────────────────────── */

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

export function StorageScreen() {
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
    <SettingsScreen title={t('storageCache')}>
      <SectionTitle>{t('cacheCatalogue')}</SectionTitle>
      <Group>
        <SettingsRow label={t('cacheCatalogue')} value={catalogueValue} />
      </Group>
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
    </SettingsScreen>
  );
}

/* ── Account ─────────────────────────────────────────────────────────── */

export function AccountScreen() {
  const { t, isRTL } = useLanguage();
  const { account, signOut } = useCatalogue();

  if (!account?.username) {
    return (
      <SettingsScreen title={t('accountTitle')}>
        <Group>
          <SettingsRow label={t('guest')} isRTL={isRTL} />
        </Group>
      </SettingsScreen>
    );
  }

  return (
    <SettingsScreen title={t('accountTitle')}>
      <Group>
        <SettingsRow label={t('accountUsername')} value={account.username} />
        {account.expiration ? (
          <>
            <Divider />
            <SettingsRow label={t('accountExpiration')} value={account.expiration} />
          </>
        ) : null}
        {account.remainingDays != null ? (
          <>
            <Divider />
            <SettingsRow label={t('accountRemaining')} value={String(account.remainingDays)} />
          </>
        ) : null}
        <Divider />
        <SettingsRow
          label={t('signOut')}
          destructive
          onPress={() => void signOut()}
          isRTL={isRTL}
        />
      </Group>
    </SettingsScreen>
  );
}

/* ── About & updates ─────────────────────────────────────────────────── */

export function AboutScreen() {
  const { t } = useLanguage();
  const installed = useMemo(() => getInstalledInfo(), []);
  return (
    <SettingsScreen title={t('aboutTitle')}>
      <SectionTitle>{t('aboutTitle')}</SectionTitle>
      <Group>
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
      </Group>
      <UpdatesSection />
    </SettingsScreen>
  );
}

/* ── Shared styles ───────────────────────────────────────────────────── */

export const settingsScreenStyles = StyleSheet.create({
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
  back: { alignSelf: 'flex-start', paddingVertical: spacing.xs, minHeight: 32, justifyContent: 'center' },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  backText: { fontSize: 15, fontWeight: '600', color: colors.accentText },
  screenTitle: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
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

const styles = settingsScreenStyles;
