import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fetchVodInfo, getApiBase, resolvePlaySources, type ResolvedPlaySources } from '@/api/starnet';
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
import { colors, spacing } from '@/theme/tokens';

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

  // Download quality: remembered choice, opened in a sheet before a download
  // starts. "original" uses the server's own file; the numbered options go
  // through the server's transcode route and are verified to be a real
  // progressive stream before the download starts — if the server cannot
  // serve that quality, the app says so instead of pretending.
  const [qualityOpen, setQualityOpen] = useState(false);
  const [quality, setQuality] = useState<'original' | 1080 | 720 | 480>('original');
  // Which action the open quality sheet belongs to: download or watch.
  const [qualityForWatch, setQualityForWatch] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('cine.downloadQuality')
      .then((stored) => {
        if (stored === 'original' || stored === '1080' || stored === '720' || stored === '480') {
          setQuality(stored === 'original' ? 'original' : (Number(stored) as 1080 | 720 | 480));
        }
      })
      .catch(() => {});
  }, []);

  // Optional per-movie enrichment from the server's single-movie info call.
  // Some catalogue rows ship without a plot; when the server provides one on
  // demand it is merged in, otherwise the screen keeps hiding empty fields.
  const [enriched, setEnriched] = useState<{
    overview?: string;
    rating?: number;
    year?: number;
    backdropUrl?: string;
  } | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      setEnriched(null);
      if (!rawId) return;
      try {
        const info = await fetchVodInfo(rawId, ext);
        if (!alive || !info || typeof info !== 'object') return;
        const nested = (info.info ?? null) as Record<string, unknown> | null;
        const pick = (key: string): unknown =>
          (nested && nested[key] !== undefined ? nested[key] : (info as Record<string, unknown>)[key]);
        const plot = typeof pick('plot') === 'string' ? (pick('plot') as string).trim() : '';
        const ratingRaw = pick('rating');
        const rating = Number(ratingRaw);
        const yearRaw = pick('year');
        const year = parseInt(String(yearRaw ?? ''), 10);
        const backdrop = typeof pick('cover_big') === 'string' ? (pick('cover_big') as string) : undefined;
        if (plot || rating > 0 || year > 1900 || backdrop) {
          setEnriched({
            overview: plot || undefined,
            rating: rating > 0 ? rating : undefined,
            year: year > 1900 ? year : undefined,
            backdropUrl: backdrop,
          });
        }
      } catch {
        // Enrichment is optional; the catalogue row fields remain the source.
      }
    })();
    return () => {
      alive = false;
    };
  }, [ext, rawId]);

  const displayItem = enriched && item ? { ...item, ...enriched } : item;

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
  const resolvedDisplay = displayItem ?? item;

  const handleWatch = async () => {
    setNoticeState(null);
    setWatchingBusy(true);
    try {
      const resolved = await resolveMoviePlayCached(resolvedRef, rawId, ext);
      if (!resolved || !resolved.watchSource) {
        setNoticeState({ id, text: t('watchUnavailable') });
        return;
      }
      // Open the quality sheet; playback starts on selection.
      setQualityForWatch(true);
      setQualityOpen(true);
    } catch (err) {
      setNoticeState({
        id,
        text: err instanceof Error ? err.message : t('watchUnavailable'),
      });
    } finally {
      setWatchingBusy(false);
    }
  };

  const playResolved = (resolved: ResolvedPlaySources) => {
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
  };

  // A chosen playback resolution goes through the server's transcode route
  // (same candidate the download path uses). A HEAD probe must answer with a
  // progressive video content type, not an HLS playlist; otherwise the user
  // is told honestly and nothing plays.
  const startWatchAtQuality = async (
    resolved: ResolvedPlaySources,
    chosen: 'original' | 1080 | 720 | 480,
  ) => {
    if (chosen === 'original' || !resolved.watchSource) {
      if (!resolved.watchSource) {
        setNoticeState({ id, text: t('watchUnavailable') });
        return;
      }
      playResolved(resolved);
      return;
    }
    const remuxUri = resolved.watchSource.uri;
    const candidateUri = `${remuxUri}${remuxUri.includes('?') ? '&' : '?'}h=${chosen}&aac=1`;
    const headers = candidateUri.startsWith(getApiBase())
      ? resolved.watchSource.headers
      : undefined;
    try {
      const probe = await fetch(candidateUri, { method: 'HEAD', headers });
      const type = probe.headers.get('content-type') ?? '';
      if (!probe.ok || /mpegurl/i.test(type)) {
        setNoticeState({ id, text: t('watchQualityUnavailable') });
        return;
      }
    } catch {
      setNoticeState({ id, text: t('watchQualityUnavailable') });
      return;
    }
    playResolved({
      ...resolved,
      watchSource: { uri: candidateUri, contentType: 'auto', headers },
    });
  };

  const startDownloadAtQuality = async (
    resolved: ResolvedPlaySources,
    chosen: 'original' | 1080 | 720 | 480,
  ) => {
    // Original quality: the server's own progressive file, exactly as before.
    if (chosen === 'original' || !resolved.downloadSource) {
      if (!resolved.downloadSource) {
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
      return;
    }
    // A chosen resolution goes through the server's transcode route with the
    // height parameter. The candidate is verified first: a HEAD probe must
    // answer with a progressive video content type, not an HLS playlist. If
    // the server cannot serve that quality, the user is told honestly and
    // nothing downloads.
    const remuxUri = resolved.watchSource?.uri ?? '';
    if (!remuxUri) {
      setNoticeState({ id, text: t('downloadQualityUnavailable') });
      return;
    }
    const candidateUri = `${remuxUri}${remuxUri.includes('?') ? '&' : '?'}h=${chosen}&aac=1`;
    try {
      const probe = await fetch(candidateUri, {
        method: 'HEAD',
        headers: resolved.downloadSource.headers,
      });
      const type = probe.headers.get('content-type') ?? '';
      if (!probe.ok || /mpegurl/i.test(type)) {
        setNoticeState({ id, text: t('downloadQualityUnavailable') });
        return;
      }
    } catch {
      setNoticeState({ id, text: t('downloadQualityUnavailable') });
      return;
    }
    await startDownload({
      id: `${item.id}-h${chosen}`,
      title: item.title,
      subtitle: `${item.year} · ${t('movie')} · ${chosen}p`,
      sourceUri: candidateUri,
      headers: resolved.downloadSource.headers,
      metadata: {
        mediaType: 'movie',
        year: item.year,
        posterUrl: item.posterUrl,
        rawPosterUrl: item.rawPosterUrl,
        palette: item.palette,
        motif: item.motif,
        extension: 'mp4',
      },
    });
  };

  const handleDownload = async () => {
    setNoticeState(null);
    try {
      const resolved = await resolveMoviePlayCached(resolvedRef, rawId, ext);
      if (!resolved?.downloadSource) {
        setNoticeState({ id, text: t('downloadUnavailable') });
        return;
      }
      // Open the quality sheet; the actual start happens on selection.
      setQualityOpen(true);
    } catch (err) {
      setNoticeState({
        id,
        text: err instanceof Error ? err.message : t('downloadUnavailable'),
      });
    }
  };

  const handleQualitySelected = async (chosen: 'original' | 1080 | 720 | 480) => {
    const forWatch = qualityForWatch;
    setQualityOpen(false);
    setQuality(chosen);
    AsyncStorage.setItem('cine.downloadQuality', String(chosen)).catch(() => {});
    if (forWatch) {
      setWatchingBusy(true);
    } else {
      setDownloadBusy(true);
    }
    try {
      const resolved = await resolveMoviePlayCached(resolvedRef, rawId, ext);
      if (!resolved) {
        setNoticeState({ id, text: forWatch ? t('watchUnavailable') : t('downloadUnavailable') });
        return;
      }
      if (forWatch) {
        await startWatchAtQuality(resolved, chosen);
      } else {
        await startDownloadAtQuality(resolved, chosen);
      }
    } catch (err) {
      setNoticeState({
        id,
        text: err instanceof Error
          ? err.message
          : forWatch
            ? t('watchUnavailable')
            : t('downloadUnavailable'),
      });
    } finally {
      if (forWatch) {
        setWatchingBusy(false);
      } else {
        setDownloadBusy(false);
      }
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
      <DetailsHero item={resolvedDisplay} metaLine={metaParts.join(' · ')} rating={resolvedDisplay.rating} />
      <View style={[detailsStyles.inner, { maxWidth: detailsMaxWidth }]}>
        <GenreChips genres={[genreName(item.genre)]} />
        {resolvedDisplay.overview ? <Overview text={resolvedDisplay.overview} /> : null}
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

      <Modal
        visible={qualityOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setQualityOpen(false)}>
        <Pressable accessible={false} style={styles.sheetBackdrop} onPress={() => setQualityOpen(false)} />
        <View style={styles.sheetWrap} pointerEvents="box-none">
          <View accessible={false} style={styles.sheet}>
            <Text style={styles.sheetTitle}>
              {qualityForWatch ? t('watchQualityTitle') : t('downloadQualityTitle')}
            </Text>
            {(['original', 1080, 720, 480] as const).map((option) => (
              <Pressable
                key={String(option)}
                accessibilityRole="radio"
                accessibilityState={{ checked: quality === option }}
                onPress={() => void handleQualitySelected(option)}
                style={styles.sheetOption}>
                <Text style={styles.sheetOptionText}>
                  {option === 'original' ? t('downloadQualityOriginal') : `${option}p`}
                </Text>
                {quality === option ? <Text style={styles.sheetCheck}>✓</Text> : null}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sheetBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
  },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    margin: 12,
    marginBottom: 24,
    borderRadius: 18,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingVertical: 8,
  },
  sheetTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  sheetOption: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sheetOptionText: { fontSize: 15, color: colors.textPrimary },
  sheetCheck: { color: colors.textPrimary, fontWeight: '700' },
});
