import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolvePlaySources, type ResolvedPlaySources } from '@/api/starnet';
import {
  ActionButtons,
  DetailsHero,
  DetailsLoadingState,
  GenreChips,
  NotFound,
  Overview,
  SimilarRow,
  detailsStyles,
} from '@/components/details/DetailsShared';
import { DownloadButton } from '@/components/downloads/DownloadButton';
import { FocusPressable } from '@/components/FocusPressable';
import { PosterArt } from '@/components/home/PosterArt';
import { PlayIcon } from '@/components/icons/PlayIcon';
import { GlassSurface } from '@/components/navigation/GlassSurface';
import { ProfileIcon } from '@/components/profile/ProfileIcons';
import {
  useCatalogue,
  type CatalogueEpisode,
  type CatalogueSeason,
  type LoadedSeriesInfo,
} from '@/data/catalogue';
import type { MediaItem } from '@/data/homeMock';
import { startDownload, useDownload } from '@/downloads/manager';
import { useLanguage } from '@/i18n/LanguageProvider';
import { openPlayer } from '@/player/types';
import { useResponsive } from '@/theme/responsive';
import { colors, glass, radii, spacing, typography } from '@/theme/tokens';

/**
 * TV series details connected to /api/series-info: hero, overview, Watch
 * first episode, season selector, visual episode cards, and per-episode downloads.
 */
export function TvDetailsScreen({ id }: { id: string }) {
  const { t, genreName } = useLanguage();
  const {
    findTitleById,
    similarTitles,
    loadSeriesDetails,
    getCachedSeriesDetails,
    recordRecentView,
    loading,
  } = useCatalogue();
  const insets = useSafeAreaInsets();
  const { detailsMaxWidth } = useResponsive({ inTabs: false });

  const baseItem = findTitleById(id);
  const rawSeriesId = baseItem?.rawId;
  const [loadedState, setLoadedState] = useState<{
    id: string;
    info: LoadedSeriesInfo | null;
  } | null>(() => {
    if (!baseItem || !rawSeriesId) return null;
    const cached = getCachedSeriesDetails(rawSeriesId);
    return cached ? { id, info: cached } : null;
  });
  const [watchingFirst, setWatchingFirst] = useState(false);
  const [noticeState, setNoticeState] = useState<{ id: string; text: string } | null>(null);
  const recordedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!baseItem || recordedRef.current === baseItem.id) return;
    recordedRef.current = baseItem.id;
    void recordRecentView(baseItem);
  }, [baseItem, recordRecentView]);

  const seriesInfo = loadedState?.id === id ? loadedState.info : null;
  const loadingEpisodes = Boolean(rawSeriesId) && loadedState?.id !== id;
  const notice = noticeState?.id === id ? noticeState.text : null;

  const playCacheRef = useRef<Map<string, Promise<ResolvedPlaySources | null>>>(new Map());

  const resolveEpisode = useCallback((ep: CatalogueEpisode): Promise<ResolvedPlaySources | null> => {
    const key = `${ep.rawId}:${ep.containerExtension}`;
    const existing = playCacheRef.current.get(key);
    if (existing) return existing;
    const promise = resolvePlaySources('episode', ep.rawId, ep.containerExtension).catch((err) => {
      playCacheRef.current.delete(key);
      throw err;
    });
    playCacheRef.current.set(key, promise);
    return promise;
  }, []);

  useEffect(() => {
    let alive = true;
    if (!rawSeriesId) return () => undefined;
    loadSeriesDetails(rawSeriesId)
      .then((info) => {
        if (alive) setLoadedState({ id, info });
      })
      .catch((err) => {
        if (alive) {
          setLoadedState({ id, info: null });
          if (err instanceof Error) {
            setNoticeState({ id, text: err.message });
          }
        }
      });
    return () => {
      alive = false;
    };
  }, [id, loadSeriesDetails, rawSeriesId]);

  if (!baseItem && loading) {
    return <DetailsLoadingState />;
  }
  if (!baseItem || baseItem.type !== 'tv') {
    return <NotFound label={t('tvNotFound')} />;
  }

  const heroItem: MediaItem = {
    ...baseItem,
    year: seriesInfo?.year ?? baseItem.year,
    rating: seriesInfo?.rating ?? baseItem.rating,
    posterUrl: seriesInfo?.posterUrl ?? baseItem.posterUrl,
    rawPosterUrl: seriesInfo?.rawPosterUrl ?? baseItem.rawPosterUrl,
    backdropUrl: seriesInfo?.backdropUrl ?? baseItem.backdropUrl,
    rawBackdropUrl: seriesInfo?.rawBackdropUrl ?? baseItem.rawBackdropUrl,
  };

  const launchEpisode = async (seasonNumber: number, ep: CatalogueEpisode) => {
    const resolved = await resolveEpisode(ep);
    if (!resolved) {
      throw new Error(t('watchUnavailable'));
    }
    const mediaId = `${heroItem.id}-s${seasonNumber}e${ep.number}`;
    const code = `S${String(seasonNumber).padStart(2, '0')} E${String(ep.number).padStart(2, '0')}`;
    openPlayer({
      mediaId,
      title: heroItem.title,
      subtitle: `${code} · ${ep.title}`,
      kind: 'episode',
      mediaType: 'tv',
      year: heroItem.year,
      posterPalette: heroItem.palette,
      posterMotif: heroItem.motif,
      posterUrl: heroItem.posterUrl,
      artwork: {
        posterUrl: heroItem.posterUrl,
        rawPosterUrl: heroItem.rawPosterUrl,
        stillUrl: ep.stillUrl,
        rawStillUrl: ep.rawStillUrl,
        seriesTitle: heroItem.title,
        seasonNumber,
        episodeNumber: ep.number,
        episodeTitle: ep.title,
        episodeId: ep.rawId,
      },
      source: resolved.watchSource,
      fallbackUris: resolved.fallbackUris,
      starnetRef: {
        kind: 'episode',
        rawId: ep.rawId,
        ext: ep.containerExtension,
        rawImg: heroItem.rawPosterUrl,
      },
    });
  };

  const seasons = seriesInfo?.seasons ?? [];
  const firstSeason = seasons[0];
  const firstEpisode = firstSeason?.episodes[0];

  const handleWatchMain = async () => {
    if (!firstSeason || !firstEpisode) {
      setNoticeState({ id, text: loadingEpisodes ? t('loading') : t('watchUnavailable') });
      return;
    }
    setNoticeState(null);
    setWatchingFirst(true);
    try {
      await launchEpisode(firstSeason.number, firstEpisode);
    } catch (err) {
      setNoticeState({
        id,
        text: err instanceof Error ? err.message : t('watchUnavailable'),
      });
    } finally {
      setWatchingFirst(false);
    }
  };

  const overviewText = seriesInfo?.overview ?? baseItem.overview;
  const metaParts = [String(heroItem.year), t('tvShow')];
  const similar = similarTitles(baseItem);

  return (
    <ScrollView
      style={detailsStyles.screen}
      contentContainerStyle={[
        detailsStyles.content,
        { paddingBottom: insets.bottom + spacing.xl },
      ]}
      showsVerticalScrollIndicator={false}>
      <DetailsHero item={heroItem} metaLine={metaParts.join(' · ')} rating={heroItem.rating} />
      <View style={[detailsStyles.inner, { maxWidth: detailsMaxWidth }]}>
        <GenreChips genres={[genreName(heroItem.genre)]} />
        {overviewText ? <Overview text={overviewText} /> : null}
        <ActionButtons
          item={heroItem}
          onWatch={() => void handleWatchMain()}
          watchingBusy={watchingFirst}
          noticeMessage={notice}
        />
        <SeasonsSection
          seasons={seasons}
          loading={loadingEpisodes}
          series={heroItem}
          onPlayEpisode={launchEpisode}
          onResolveEpisode={resolveEpisode}
        />
        <SimilarRow title={t('similarTv')} items={similar} />
      </View>
    </ScrollView>
  );
}

function SeasonsSection({
  seasons,
  loading,
  series,
  onPlayEpisode,
  onResolveEpisode,
}: {
  seasons: CatalogueSeason[];
  loading: boolean;
  series: MediaItem;
  onPlayEpisode: (seasonNumber: number, ep: CatalogueEpisode) => Promise<void>;
  onResolveEpisode: (ep: CatalogueEpisode) => Promise<ResolvedPlaySources | null>;
}) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState(0);
  const season = seasons[selected] ?? seasons[0];

  return (
    <View>
      <Text style={detailsStyles.sectionTitle}>{t('seasonsEpisodes')}</Text>
      {loading && seasons.length === 0 ? (
        <View style={[styles.empty, styles.loadingBox]}>
          <ActivityIndicator size="small" color={colors.accentText} />
        </View>
      ) : seasons.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{t('noEpisodeData')}</Text>
          <Text style={styles.emptyText}>{t('noEpisodeDataText')}</Text>
        </View>
      ) : (
        <>
          <FlatList
            horizontal
            data={seasons}
            keyExtractor={(entry) => String(entry.number)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.seasonRow}
            renderItem={({ item: entry, index }) => (
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('seasonLabel', {
                  name: entry.name,
                  count: entry.episodes.length,
                })}
                accessibilityState={{ selected: index === selected }}
                onPress={() => setSelected(index)}
                style={({ pressed }) => pressed && styles.pressed}>
                <GlassSurface
                  variant="control"
                  style={{
                    ...styles.seasonChip,
                    ...(index === selected ? styles.seasonChipSelected : null),
                  }}>
                  <Text style={[styles.seasonText, index === selected && styles.seasonTextSelected]}>
                    {entry.name}
                  </Text>
                  <Text style={styles.seasonCount}>
                    {t('episodesCount', { count: entry.episodes.length })}
                  </Text>
                </GlassSurface>
              </FocusPressable>
            )}
          />
          {!season || season.episodes.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>{t('noEpisodesSeason')}</Text>
            </View>
          ) : (
            season.episodes.map((episode) => (
              <EpisodeCard
                key={`${season.number}-${episode.rawId}-${episode.number}`}
                episode={episode}
                seasonNumber={season.number}
                series={series}
                onPlay={() => onPlayEpisode(season.number, episode)}
                onResolveEpisode={onResolveEpisode}
              />
            ))
          )}
        </>
      )}
    </View>
  );
}

function EpisodeCard({
  episode,
  seasonNumber,
  series,
  onPlay,
  onResolveEpisode,
}: {
  episode: CatalogueEpisode;
  seasonNumber: number;
  series: MediaItem;
  onPlay: () => Promise<void>;
  onResolveEpisode: (ep: CatalogueEpisode) => Promise<ResolvedPlaySources | null>;
}) {
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const thumbWidth = width >= 1024 ? 240 : width >= 600 ? 200 : 132;
  const mediaId = `${series.id}-s${seasonNumber}e${episode.number}`;
  const code = `S${String(seasonNumber).padStart(2, '0')} E${String(episode.number).padStart(2, '0')}`;
  const [playingBusy, setPlayingBusy] = useState(false);
  // The play button appears only once the server confirmed a real source.
  const [sourceState, setSourceState] = useState<'checking' | 'ready' | 'unavailable'>('checking');
  const playable = sourceState === 'ready';

  useEffect(() => {
    let alive = true;
    onResolveEpisode(episode)
      .then((resolved) => {
        if (alive) setSourceState(resolved ? 'ready' : 'unavailable');
      })
      .catch(() => {
        if (alive) setSourceState('unavailable');
      });
    return () => {
      alive = false;
    };
  }, [episode, onResolveEpisode]);

  const handlePress = async () => {
    if (playingBusy) return;
    setPlayingBusy(true);
    try {
      await onPlay();
    } catch {
      // Handled gracefully.
    } finally {
      setPlayingBusy(false);
    }
  };

  return (
    <View style={styles.episode}>
      <FocusPressable
        accessibilityRole="button"
        accessibilityLabel={`${t('playerPlay')} ${code}${episode.title ? ` · ${episode.title}` : ''}`}
        accessibilityState={{ disabled: sourceState === 'unavailable', busy: playingBusy }}
        disabled={playingBusy || sourceState === 'unavailable'}
        onPress={() => void handlePress()}
        style={({ pressed }) => [styles.thumb, { width: thumbWidth }, pressed && styles.pressed]}>
        {({ pressed, hovered }) => (
          <>
            <PosterArt
              id={`${mediaId}-still`}
              title={episode.title}
              palette={series.palette}
              motif={series.motif}
              landscape
              imageUrl={episode.stillUrl ?? series.backdropUrl ?? series.posterUrl}
              fallbackImageUrl={episode.rawStillUrl ?? series.rawBackdropUrl ?? series.rawPosterUrl}
            />
            {playable ? (
              <View pointerEvents="none" style={styles.playOverlay}>
                <GlassSurface
                  variant="control"
                  style={{
                    ...styles.playButton,
                    ...(hovered ? styles.playButtonHover : null),
                    ...(pressed ? styles.playButtonPressed : null),
                  }}>
                  {playingBusy ? (
                    <ActivityIndicator size="small" color={colors.textPrimary} />
                  ) : (
                    <PlayIcon size={20} color={colors.textPrimary} />
                  )}
                </GlassSurface>
              </View>
            ) : null}
          </>
        )}
      </FocusPressable>

      <View style={styles.episodeBody}>
        <Text style={styles.episodeCode}>{code}</Text>
        <Text numberOfLines={1} style={styles.episodeTitle}>
          {episode.title}
        </Text>
        <Text style={styles.episodeMeta}>
          {[
            episode.runtimeMinutes ? t('minutes', { count: episode.runtimeMinutes }) : null,
            episode.airDate,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        {episode.overview ? (
          <Text numberOfLines={2} style={styles.episodeDescription}>
            {episode.overview}
          </Text>
        ) : null}
      </View>

      <EpisodeDownloadControl
        mediaId={mediaId}
        title={series.title}
        subtitle={`${code} · ${episode.title}`}
        series={series}
        seasonNumber={seasonNumber}
        episode={episode}
        onResolve={() => onResolveEpisode(episode)}
      />
    </View>
  );
}

function EpisodeDownloadControl({
  mediaId,
  title,
  subtitle,
  series,
  seasonNumber,
  episode,
  onResolve,
}: {
  mediaId: string;
  title: string;
  subtitle: string;
  series: MediaItem;
  seasonNumber: number;
  episode: CatalogueEpisode;
  onResolve: () => Promise<ResolvedPlaySources | null>;
}) {
  const { t } = useLanguage();
  const record = useDownload(mediaId);
  const [resolving, setResolving] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  // Everything the Downloads card and offline playback need, captured now:
  // after a restart the catalogue may not be reachable.
  const metadata = {
    mediaType: 'tv' as const,
    year: series.year,
    posterUrl: series.posterUrl,
    rawPosterUrl: series.rawPosterUrl,
    palette: series.palette,
    motif: series.motif,
    seriesId: series.id,
    seriesTitle: series.title,
    seasonNumber,
    episodeNumber: episode.number,
    episodeTitle: episode.title,
    stillUrl: episode.stillUrl ?? series.backdropUrl,
    rawStillUrl: episode.rawStillUrl ?? series.rawBackdropUrl,
    runtimeMinutes: episode.runtimeMinutes,
    extension: episode.containerExtension,
  };

  if (record) {
    return (
      <DownloadButton
        request={{
          id: mediaId,
          title,
          subtitle,
          sourceUri: record.sourceUri,
          headers: record.headers,
          metadata: record.metadata ?? metadata,
        }}
      />
    );
  }

  const startLazyDownload = async () => {
    if (resolving) return;
    setResolving(true);
    try {
      const resolved = await onResolve();
      if (!resolved?.downloadSource) {
        setUnavailable(true);
        return;
      }
      await startDownload({
        id: mediaId,
        title,
        subtitle,
        sourceUri: resolved.downloadSource.uri,
        headers: resolved.downloadSource.headers,
        metadata,
      });
    } catch {
      setUnavailable(true);
    } finally {
      setResolving(false);
    }
  };

  if (unavailable) {
    return <DownloadButton request={null} />;
  }

  return (
    <FocusPressable
      accessibilityRole="button"
      accessibilityLabel={t('downloadEpisode')}
      disabled={resolving}
      onPress={() => void startLazyDownload()}
      style={({ pressed }) => [styles.lazyDownloadBtn, pressed && styles.pressed]}>
      {resolving ? (
        <ActivityIndicator size="small" color={colors.textPrimary} />
      ) : (
        <>
          <ProfileIcon name="download" color={colors.textPrimary} size={18} />
          <Text style={styles.lazyDownloadText}>{t('download')}</Text>
        </>
      )}
    </FocusPressable>
  );
}

const styles = StyleSheet.create({
  empty: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 88,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptyText: {
    fontSize: typography.body,
    lineHeight: 23,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  seasonRow: {
    gap: spacing.md,
    paddingEnd: spacing.lg,
    marginBottom: spacing.lg,
  },
  seasonChip: {
    borderRadius: radii.capsule,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  seasonChipSelected: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  seasonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  seasonTextSelected: {
    color: colors.accentText,
  },
  seasonCount: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  episode: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  thumb: {
    aspectRatio: 16 / 9,
    borderRadius: radii.md,
    overflow: 'hidden',
    backgroundColor: colors.surfaceElevated,
  },
  playOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: radii.capsule,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: 'rgba(255, 255, 255, 0.22)',
    backgroundColor: 'rgba(12, 12, 12, 0.55)',
  },
  playButtonHover: {
    borderColor: 'rgba(255, 255, 255, 0.38)',
    transform: [{ scale: 1.06 }],
  },
  playButtonPressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.85,
  },
  episodeCode: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accentText,
  },
  episodeBody: {
    flex: 1,
  },
  episodeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  episodeMeta: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  episodeDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  lazyDownloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radii.capsule,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  lazyDownloadText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  pressed: {
    opacity: glass.pressedOpacity,
  },
});
