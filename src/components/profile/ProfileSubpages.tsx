import { router } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileIcon } from '@/components/profile/ProfileIcons';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { clearAllCaches, formatBytes, getCacheSummary, type CacheSummary } from '@/cache/manager';
import { useCatalogue } from '@/data/catalogue';
import { useLanguage, type Language } from '@/i18n/LanguageProvider';
import { FocusPressable } from '@/components/FocusPressable';
import { UpdatesSection } from '@/components/settings/UpdatesSection';
import { colors, glass, radii, spacing, typography } from '@/theme/tokens';

function Subpage({ title, children }: { title: string; children: ReactNode }) {
  const { t, isRTL } = useLanguage();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.column}>
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={t('backToProfile')}
          onPress={() => router.back()}
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <View style={styles.backRow}>
            {isRTL ? (
              <ChevronRightIcon color={colors.accent} size={18} />
            ) : (
              <ChevronLeftIcon color={colors.accent} size={18} />
            )}
            <Text style={styles.backText}>{t('profileBack')}</Text>
          </View>
        </FocusPressable>
        <Text style={styles.title}>{title}</Text>
        {children}
      </View>
    </ScrollView>
  );
}

function OptionRow({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress?: () => void;
}) {
  const content = (
    <>
      <Text style={styles.optionLabel}>{label}</Text>
      {selected ? <ProfileIcon name="check" color={colors.accent} size={20} /> : null}
    </>
  );
  if (!onPress) {
    return (
      <View accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={label} style={styles.optionRow}>
        {content}
      </View>
    );
  }
  return (
    <FocusPressable
      focusScale={1}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.optionRow, pressed && styles.pressed]}>
      {content}
    </FocusPressable>
  );
}

const LANGUAGE_OPTIONS: { value: Language; label: string }[] = [
  { value: 'ar', label: 'العربية' },
  { value: 'en', label: 'English' },
];

/**
 * Language switches live between Arabic (RTL) and English (LTR) and the
 * choice is persisted. Appearance stays Dark Black, the only theme.
 */
export function SettingsScreen() {
  const { t, language, setLanguage } = useLanguage();
  return (
    <Subpage title={t('settingsTitle')}>
      <Text style={styles.sectionTitle}>{t('language')}</Text>
      <View style={styles.group}>
        {LANGUAGE_OPTIONS.map((option) => (
          <OptionRow
            key={option.value}
            label={option.label}
            selected={language === option.value}
            onPress={() => setLanguage(option.value)}
          />
        ))}
      </View>

      <Text style={[styles.sectionTitle, styles.sectionSpacing]}>{t('appearance')}</Text>
      <View style={styles.group}>
        <OptionRow label={t('darkBlack')} selected />
      </View>

      <CacheSection />
      <UpdatesSection />
    </Subpage>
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

  const posterValue = summary
    ? `${t('cacheFileCount', { count: summary.imageFiles })} · ${formatBytes(summary.imageBytes)}`
    : t('cacheWorking');
  const catalogueValue = summary?.catalogueSavedAt
    ? t('cacheUpdated', { time: formatWhen(summary.catalogueSavedAt, language) })
    : t('cacheEmpty');

  return (
    <>
      <Text style={[styles.sectionTitle, styles.sectionSpacing]}>{t('storageCache')}</Text>
      <View style={styles.group}>
        <View style={styles.optionRow}>
          <Text style={styles.optionLabel}>{t('cachePosters')}</Text>
          <Text style={styles.optionNote}>{posterValue}</Text>
        </View>
        <View style={[styles.optionRow, styles.rowDivider]}>
          <Text style={styles.optionLabel}>{t('cacheCatalogue')}</Text>
          <Text style={styles.optionNote}>{catalogueValue}</Text>
        </View>
      </View>
      <View style={styles.cacheActions}>
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={t('cacheRefresh')}
          disabled={busy}
          onPress={() => void handleRefresh()}
          style={({ pressed }) => [styles.cacheButton, pressed && styles.pressed]}>
          <Text style={styles.cacheButtonText}>
            {busy ? t('cacheWorking') : t('cacheRefresh')}
          </Text>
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
      <Text style={styles.note}>{notice ?? t('cacheClearNote')}</Text>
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
    alignItems: 'center',
  },
  column: {
    width: '100%',
    maxWidth: 640,
  },
  back: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.sm,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.accent,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.textTertiary,
    marginBottom: spacing.md,
  },
  sectionSpacing: {
    marginTop: spacing.xl,
  },
  group: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  optionRow: {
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
  optionLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  optionNote: {
    fontSize: 14,
    color: colors.textSecondary,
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
