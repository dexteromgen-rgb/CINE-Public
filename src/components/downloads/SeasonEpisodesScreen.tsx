import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DownloadCard } from '@/components/downloads/DownloadCard';
import { DownloadIcon } from '@/components/downloads/DownloadIcons';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { FocusPressable } from '@/components/FocusPressable';
import { useDownloads, removeDownload, type DownloadRecord } from '@/downloads/manager';
import { episodeCode } from '@/downloads/format';
import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, radii, spacing, typography } from '@/theme/tokens';

/**
 * Screen 3 of the downloads hierarchy: the episodes of one season of one
 * downloaded series. Every row is a real download record with its own
 * actions; deleting an episode touches only that record.
 */
export function SeasonEpisodesScreen() {
  const { t, isRTL } = useLanguage();
  const insets = useSafeAreaInsets();
  const downloads = useDownloads();
  const { seriesId, season } = useLocalSearchParams<{ seriesId: string; season: string }>();
  const seasonNumber = Number(season);

  const episodes = useMemo(
    () =>
      downloads
        .filter(
          (record) =>
            record.metadata.mediaType === 'tv' &&
            (record.metadata.seriesId ?? record.metadata.seriesTitle ?? record.title) === seriesId &&
            (record.metadata.seasonNumber ?? 0) === seasonNumber,
        )
        .sort((a, b) => (a.metadata.episodeNumber ?? 0) - (b.metadata.episodeNumber ?? 0)),
    [downloads, seriesId, seasonNumber],
  );

  const seriesTitle =
    episodes[0]?.metadata.seriesTitle ?? episodes[0]?.title ?? seriesId ?? '';

  const confirmRemove = (record: DownloadRecord) => {
    const code = episodeCode(record.metadata.seasonNumber, record.metadata.episodeNumber);
    Alert.alert(
      t('removeDownloadTitle'),
      t('removeEpisodeConfirm', { code: code ?? record.title }),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('remove'),
          style: 'destructive',
          onPress: () => {
            void removeDownload(record.id);
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl },
      ]}
      showsVerticalScrollIndicator={false}>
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

      <View style={styles.headerBlock}>
        <Text style={styles.title}>{seriesTitle}</Text>
        <Text style={styles.seasonLabel}>{t('seasonN', { season: seasonNumber })}</Text>
      </View>

      {episodes.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{t('downloadsEmptyTitle')}</Text>
        </View>
      ) : (
        episodes.map((record) => (
          <View key={record.id} style={styles.episodeRow}>
            <DownloadCard record={record} />
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('remove')}
              onPress={() => confirmRemove(record)}
              hitSlop={8}
              style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}>
              <DownloadIcon name="trash" color={colors.textSecondary} size={18} />
            </FocusPressable>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.lg },
  back: { alignSelf: 'flex-start', paddingVertical: spacing.xs, minHeight: 32, justifyContent: 'center' },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  backText: { fontSize: 15, fontWeight: '600', color: colors.accentText },
  pressed: { opacity: 0.7 },
  headerBlock: { marginTop: spacing.sm, marginBottom: spacing.lg },
  title: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  seasonLabel: {
    marginTop: spacing.xs,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  empty: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  emptyText: { color: colors.textSecondary, fontSize: 15 },
  episodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  removeButton: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
});
