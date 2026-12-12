import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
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
import { useCatalogue } from '@/data/catalogue';
import { startDownload } from '@/downloads/manager';
import { useLanguage } from '@/i18n/LanguageProvider';
import { openPlayer } from '@/player/types';
import { useResponsive } from '@/theme/responsive';
import { spacing } from '@/theme/tokens';

type CachedPlayEntry = { key: string; promise: Promise<ResolvedPlaySources | null> };

function resolveMoviePlayCached(
  cacheRef: { current: CachedPlayEntry | null },
  rawId: string | undefined,
  ext: string,
): Promise<ResolvedPlaySources | null> {
  if (!rawId) return Promise.resolve(null);
  const key = `${rawId}:${ext}`;
  if (!cacheRef.current || cacheRef.current.key !== key) {
    const promise = resolvePlaySources('movie', rawId, ext).catch((err) => {
      if (cacheRef.current?.key === key) {
        cacheRef.current = null;
      }
      throw err;
    });
    cacheRef.current = { key, promise };
  }
  return cacheRef.current.promise;
}

/** Cinematic movie details connected to the live catalogue. */
export function MovieDetailsScreen({ id }: { id: string }) {
  const { t, genreName } = useLanguage();
  const { findTitleById, similarTitles, loading, recordRecentView } = useCatalogue();
  const insets = useSafeAreaInsets();
  const { detailsMaxWidth } = useResponsive({ inTabs: false });

  const item = findTitleById(id);
  const rawId = item?.rawId;
  const ext = item?.containerExtension ?? 'mp4';
  const recordedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!item || recordedRef.current === item.id) return;
    recordedRef.current = item.id;
    void recordRecentView(item);
  }, [item, recordRecentView]);

  const resolvedRef = useRef<CachedPlayEntry | null>(null);
  const [watchingBusy, setWatchingBusy] = useState(false);
  const [downloadBusy, setDownloadBusy] = useState(false);
  const [noticeState, setNoticeState] = useState<{ id: string; text: string } | null>(null);
  const notice = noticeState?.id === id ? noticeState.text : null;

  useEffect(() => {
    if (rawId) {
      void resolveMoviePlayCached(resolvedRef, rawId, ext).catch(() => undefined);
    }
  }, [ext, rawId]);

  if (!item && loading) {
    return <DetailsLoadingState />;
  }
  if (!item || item.type !== 'movie') {
    return <NotFound label={t('movieNotFound')} />;
  }

  const handleWatch = async () => {
    setNoticeState(null);
    setWatchingBusy(true);
    try {
      const resolved = await resolveMoviePlayCached(resolvedRef, rawId, ext);
      if (!resolved) {
        setNoticeState({ id, text: t('watchUnavailable') });
        return;
      }
      openPlayer({
        mediaId: item.id,
        title: item.title,
        kind: 'movie',
        year: item.year,
        mediaType: 'movie',
        posterPalette: item.palette,
        posterMotif: item.motif,
        posterUrl: item.posterUrl,
        artwork: { posterUrl: item.posterUrl, rawPosterUrl: item.rawPosterUrl },
        source: resolved.watchSource,
        fallbackUris: resolved.fallbackUris,
        starnetRef: rawId
          ? {
              kind: 'movie',
              rawId,
              ext,
              rawImg: item.rawPosterUrl,
            }
          : undefined,
      });
    } catch (err) {
      setNoticeState({
        id,
        text: err instanceof Error ? err.message : t('watchUnavailable'),
      });
    } finally {
      setWatchingBusy(false);
    }
  };

  const handleDownload = async () => {
    setNoticeState(null);
    setDownloadBusy(true);
    try {
      const resolved = await resolveMoviePlayCached(resolvedRef, rawId, ext);
      if (!resolved?.downloadSource) {
        setNoticeState({ id, text: t('downloadUnavailable') });
        return;
      }
      await startDownload({
        id: item.id,
        title: item.title,
        subtitle: `${item.year} · ${t('movie')}`,
        sourceUri: resolved.downloadSource.uri,
        headers: resolved.downloadSource.headers,
        metadata: {
          mediaType: 'movie',
          year: item.year,
          posterUrl: item.posterUrl,
          rawPosterUrl: item.rawPosterUrl,
          palette: item.palette,
          motif: item.motif,
          extension: ext,
        },
      });
    } catch (err) {
      setNoticeState({
        id,
        text: err instanceof Error ? err.message : t('downloadUnavailable'),
      });
    } finally {
      setDownloadBusy(false);
    }
  };

  const metaParts = [String(item.year), t('movie')];
  const similar = similarTitles(item);

  return (
    <ScrollView
      style={detailsStyles.screen}
      contentContainerStyle={[
        detailsStyles.content,
        { paddingBottom: insets.bottom + spacing.xl },
      ]}
      showsVerticalScrollIndicator={false}>
      <DetailsHero item={item} metaLine={metaParts.join(' · ')} rating={item.rating} />
      <View style={[detailsStyles.inner, { maxWidth: detailsMaxWidth }]}>
        <GenreChips genres={[genreName(item.genre)]} />
        {item.overview ? <Overview text={item.overview} /> : null}
        <ActionButtons
          item={item}
          onWatch={() => void handleWatch()}
          watchingBusy={watchingBusy}
          onStartDownload={() => void handleDownload()}
          downloadBusy={downloadBusy}
          downloadId={item.id}
          noticeMessage={notice}
        />
        <SimilarRow title={t('similarMovies')} items={similar} />
      </View>
    </ScrollView>
  );
}
