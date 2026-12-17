import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DownloadIcon } from '@/components/downloads/DownloadIcons';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PlayIcon,
} from '@/components/icons';
import { FocusPressable } from '@/components/FocusPressable';
import { PosterArt } from '@/components/home/PosterArt';
import {
  useDownloads,
  removeDownload,
  type DownloadRecord,
} from '@/downloads/manager';
import { episodeCode, formatBytes } from '@/downloads/format';
import { playDownload } from '@/downloads/playback';
import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, radii, spacing, typography } from '@/theme/tokens';

/**
 * Screen 3 of the downloads hierarchy: the episodes of one season of one
 * downloaded series. Each episode is a square still with a centered play
 * action; while downloading its live progress sits beside it; a completed
 * episode shows its delete action at the far (left) side. Deleting touches
 * only that record. The list scrolls independently in a bounded container.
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
    <View style={styles.screen}>
      <ScrollView
        style={styles.list}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.lg,
            paddingBottom: insets.bottom + spacing.xl,
          },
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
          <Text style={styles.title} numberOfLines={1}>
            {seriesTitle}
          </Text>
          <Text style={styles.seasonLabel}>{t('seasonN', { season: seasonNumber })}</Text>
        </View>

        {episodes.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>{t('downloadsEmptyTitle')}</Text>
          </View>
        ) : (
          episodes.map((record) => {
            const code = episodeCode(record.metadata.seasonNumber, record.metadata.episodeNumber);
            const completed = record.status === 'completed';
            const percent =
              record.totalBytes && record.totalBytes > 0
                ? Math.min(100, Math.round((record.receivedBytes / record.totalBytes) * 100))
                : null;
            const statusLine = completed
              ? t('episodeReady')
              : record.status === 'failed'
                ? (t as (key: string) => string)('downloadError_' + (record.error ?? 'network'))
                : percent !== null
                  ? t('episodeProgress', { percent })
                  : formatBytes(record.receivedBytes);
            return (
              <View key={record.id} style={styles.episodeRow}>
                <FocusPressable
                  focusScale={completed ? 0.97 : 1}
                  accessibilityRole={completed ? 'button' : undefined}
                  accessibilityLabel={
                    completed
                      ? t('play')
                      : code
                        ? `${code} ${statusLine}`
                        : record.title
                  }
                  disabled={!completed}
                  onPress={() => {
                    void playDownload(record).then((result) => {
                      if (!result.ok) {
                        updateToMissing(record);
                      }
                    });
                  }}
                  style={({ pressed }) => [styles.stillWrap, pressed && completed && styles.pressed]}>
                  <PosterArt
                    id={record.id}
                    title={`${seriesTitle} ${code ?? ''}`}
                    palette={record.metadata.palette ?? (['#161616', '#2E2E2E'] as [string, string])}
                    motif={record.metadata.motif ?? 0}
                    imageUrl={record.metadata.stillUrl}
                    fallbackImageUrl={record.metadata.rawStillUrl}
                  />
                  {completed ? (
                    <View style={styles.playOverlay} pointerEvents="none">
                      <View style={styles.playDisc}>
                        <PlayIcon color={colors.textPrimary} size={22} />
                      </View>
                    </View>
                  ) : (
                    <View style={styles.pendingOverlay} pointerEvents="none" />
                  )}
                </FocusPressable>
                <View style={styles.episodeBody}>
                  <Text numberOfLines={1} style={styles.episodeTitle}>
                    {code ? `${code} · ${record.metadata.episodeTitle ?? ''}` : record.title}
                  </Text>
                  <Text numberOfLines={1} style={styles.episodeMeta}>
                    {statusLine}
                  </Text>
                  {!completed && percent !== null ? (
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${percent}%` }]} />
                    </View>
                  ) : null}
                </View>
                {completed ? (
                  <FocusPressable
                    accessibilityRole="button"
                    accessibilityLabel={t('remove')}
                    onPress={() => confirmRemove(record)}
                    hitSlop={8}
                    style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}>
                    <DownloadIcon name="trash" color={colors.textSecondary} size={18} />
                  </FocusPressable>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

function updateToMissing(record: DownloadRecord): void {
  // playDownload already flips the record to fileMissing when the file is
  // gone; nothing else to do here — the list re-renders from the store.
  void record;
}

const styles = StyleSheet.create({
  // The screen is a fixed flex container; the list scrolls inside it. The
  // screen itself can never grow beyond the viewport.
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  list: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, alignItems: 'stretch' },
  back: { alignSelf: 'flex-start', paddingVertical: spacing.xs, minHeight: 32, justifyContent: 'center' },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  backText: { fontSize: 15, fontWeight: '600', color: colors.accentText },
  pressed: { opacity: 0.7 },
  headerBlock: { marginTop: spacing.sm, marginBottom: spacing.md },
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
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  stillWrap: {
    width: 92,
    height: 92,
    borderRadius: radii.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  playOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  playDisc: {
    width: 44,
    height: 44,
    borderRadius: radii.capsule,
    backgroundColor: 'rgba(10, 10, 10, 0.72)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  episodeBody: { flex: 1, gap: 6, minWidth: 0 },
  episodeTitle: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  episodeMeta: { fontSize: 13, color: colors.textSecondary },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.surfaceElevated,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  removeButton: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
});
