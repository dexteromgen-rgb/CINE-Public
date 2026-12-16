import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DownloadIcon } from '@/components/downloads/DownloadIcons';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { FocusPressable } from '@/components/FocusPressable';
import { PosterArt } from '@/components/home/PosterArt';
import {
  useDownloads,
  removeDownload,
  type DownloadRecord,
} from '@/downloads/manager';
import { formatBytes } from '@/downloads/format';
import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, radii, spacing, typography } from '@/theme/tokens';

/**
 * Screen 2 of the downloads hierarchy: the seasons of one downloaded series.
 * Tapping a season opens its episode screen; deleting a season removes only
 * that season's downloaded episodes after explicit confirmation.
 */
export function SeriesSeasonsScreen() {
  const { t, isRTL } = useLanguage();
  const insets = useSafeAreaInsets();
  const downloads = useDownloads();
  const { seriesId } = useLocalSearchParams<{ seriesId: string }>();

  const seriesRecords = useMemo(
    () =>
      downloads.filter(
        (record) =>
          record.metadata.mediaType === 'tv' &&
          (record.metadata.seriesId ?? record.metadata.seriesTitle ?? record.title) === seriesId,
      ),
    [downloads, seriesId],
  );

  const seasons = useMemo(() => {
    const map = new Map<number, DownloadRecord[]>();
    for (const record of seriesRecords) {
      const seasonNumber = record.metadata.seasonNumber ?? 0;
      map.set(seasonNumber, [...(map.get(seasonNumber) ?? []), record]);
    }
    return [...map.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([number, records]) => ({
        number,
        records,
        bytes: records.reduce((sum, record) => sum + (record.fileSize ?? 0), 0),
        posterUrl: records[0]?.metadata.posterUrl,
        rawPosterUrl: records[0]?.metadata.rawStillUrl ?? records[0]?.metadata.rawPosterUrl,
        palette: records[0]?.metadata.palette ?? (['#161616', '#2E2E2E'] as [string, string]),
        motif: records[0]?.metadata.motif ?? 0,
      }));
  }, [seriesRecords]);

  const seriesTitle = seriesRecords[0]?.metadata.seriesTitle ?? seriesId ?? '';

  const confirmRemoveSeason = (seasonNumber: number) => {
    Alert.alert(
      t('removeDownloadTitle'),
      t('removeSeasonConfirm', { season: seasonNumber }),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('remove'),
          style: 'destructive',
          onPress: () => {
            for (const record of seriesRecords) {
              if ((record.metadata.seasonNumber ?? 0) === seasonNumber) {
                void removeDownload(record.id);
              }
            }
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
        <Text style={styles.seasonCount}>
          {t('seasonsCount', { count: seasons.length })}
        </Text>
      </View>

      {seasons.map((season) => (
        <View key={season.number} style={styles.seasonRow}>
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('seasonN', { season: season.number })}
            onPress={() =>
              router.push({
                pathname: '/downloads/series/[seriesId]/season/[season]',
                params: { seriesId: seriesId ?? '', season: String(season.number) },
              })
            }
            style={({ pressed }) => [styles.seasonCard, pressed && styles.pressed]}>
            <View style={styles.seasonArt}>
              <PosterArt
                id={`season-${season.number}`}
                title={`${seriesTitle} S${season.number}`}
                palette={season.palette}
                motif={season.motif}
                imageUrl={season.posterUrl}
                fallbackImageUrl={season.rawPosterUrl}
              />
            </View>
            <View style={styles.seasonBody}>
              <Text style={styles.seasonTitle}>{t('seasonN', { season: season.number })}</Text>
              <Text style={styles.seasonMeta}>
                {t('episodesCount', { count: season.records.length })}
                {season.bytes > 0 ? ` · ${formatBytes(season.bytes)}` : ''}
              </Text>
            </View>
            <View style={styles.chevron}>
              <DownloadIcon name="chevron" color={colors.textTertiary} size={16} />
            </View>
          </FocusPressable>
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('remove')}
            onPress={() => confirmRemoveSeason(season.number)}
            hitSlop={8}
            style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}>
            <DownloadIcon name="trash" color={colors.textSecondary} size={18} />
          </FocusPressable>
        </View>
      ))}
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
  seasonCount: {
    marginTop: spacing.xs,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  seasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  seasonCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
  },
  seasonArt: { width: 92, aspectRatio: 16 / 9, borderRadius: radii.md, overflow: 'hidden' },
  seasonBody: { flex: 1, gap: 4 },
  seasonTitle: { fontSize: 16, fontWeight: '600', color: colors.textPrimary },
  seasonMeta: { fontSize: 13, color: colors.textSecondary },
  chevron: { marginRight: spacing.xs },
  removeButton: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
});
