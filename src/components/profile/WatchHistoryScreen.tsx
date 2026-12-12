import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { buildPosterUrls, resolvePlaySources } from '@/api/starnet';
import { findRecentView } from '@/cache/recent';
import { useDismissOnBack } from '@/components/dismiss/usePanelDismiss';
import { formatDate } from '@/downloads/format';
import { DownloadIcon } from '@/components/downloads/DownloadIcons';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { FocusPressable } from '@/components/FocusPressable';
import { PosterArt } from '@/components/home/PosterArt';
import { ProfileIcon } from '@/components/profile/ProfileIcons';
import { useLanguage } from '@/i18n/LanguageProvider';
import {
  clearAllHistory,
  clearProgress,
  listHistory,
  type PlaybackProgress,
} from '@/player/progress';
import { openPlayer, type PlayerArtwork, type PlayerContentType } from '@/player/types';
import { colors, glass, radii, spacing, typography } from '@/theme/tokens';

/**
 * Watch history from real playback records only (src/player/progress.ts).
 *
 * Posters (2026-12-12): each record stores the stable image path, the player
 * saves it with the progress entry, and the card resolves the URL at render
 * time instead of trusting a URL captured when playback started. Episodes use
 * their own still first and fall back to the series poster; movies use the
 * poster. Every image goes through the shared poster cache in
 * `src/images/posterCache.ts`, so history draws instantly after a restart and
 * keeps working offline. Dismissal is outside tap, Back or Escape; there is no
 * X on the cards, only a small actions menu.
 */
export function WatchHistoryScreen() {
  const { t, isRTL } = useLanguage();
  const insets = useSafeAreaInsets();
  const [entries, setEntries] = useState<PlaybackProgress[] | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useDismissOnBack(confirmClear, () => setConfirmClear(false));

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void listHistory().then((list) => {
        if (alive) setEntries(list);
      });
      return () => {
        alive = false;
      };
    }, []),
  );

  const remove = (entry: PlaybackProgress) => {
    setEntries((list) => (list ?? []).filter((e) => e.mediaId !== entry.mediaId));
    void clearProgress(entry.mediaId);
  };

  const clearAll = () => {
    setConfirmClear(false);
    setEntries([]);
    void clearAllHistory();
  };

  const resume = async (entry: PlaybackProgress) => {
    const artwork: PlayerArtwork = {
      posterUrl: entry.posterUrl,
      rawPosterUrl: entry.rawPosterUrl,
      stillUrl: entry.stillUrl,
      rawStillUrl: entry.rawStillUrl,
      seriesTitle: entry.seriesTitle,
      seasonNumber: entry.seasonNumber,
      episodeNumber: entry.episodeNumber,
      episodeTitle: entry.episodeTitle,
      episodeId: entry.episodeId,
    };

    if (entry.starnetRef) {
      try {
        const resolved = await resolvePlaySources(
          entry.starnetRef.kind,
          entry.starnetRef.rawId,
          entry.starnetRef.ext,
        );
        if (resolved) {
          openPlayer({
            mediaId: entry.mediaId,
            title: entry.title ?? '',
            subtitle: entry.subtitle,
            kind: entry.kind ?? 'movie',
            year: entry.year,
            mediaType: entry.mediaType,
            posterPalette: entry.posterPalette,
            posterMotif: entry.posterMotif as 0 | 1 | 2 | 3 | undefined,
            posterUrl: entry.posterUrl,
            artwork,
            source: resolved.watchSource,
            fallbackUris: resolved.fallbackUris,
            starnetRef: entry.starnetRef,
          });
          return;
        }
      } catch {
        // Fall back to the cached source URI below when offline.
      }
    }
    if (!entry.sourceUri) return;
    openPlayer({
      mediaId: entry.mediaId,
      title: entry.title ?? '',
      subtitle: entry.subtitle,
      kind: entry.kind ?? 'movie',
      year: entry.year,
      mediaType: entry.mediaType,
      posterPalette: entry.posterPalette,
      posterMotif: entry.posterMotif as 0 | 1 | 2 | 3 | undefined,
      posterUrl: entry.posterUrl,
      artwork,
      source: {
        uri: entry.sourceUri,
        contentType: (entry.contentType as PlayerContentType) ?? 'auto',
      },
      starnetRef: entry.starnetRef,
    });
  };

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
        <View style={styles.headerRow}>
          <Text style={styles.title}>{t('watchHistory')}</Text>
          {entries && entries.length > 0 ? (
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('clearHistory')}
              onPress={() => setConfirmClear(true)}
              hitSlop={8}
              style={({ pressed }) => [pressed && styles.pressed]}>
              <Text style={styles.clearText}>{t('clearHistory')}</Text>
            </FocusPressable>
          ) : null}
        </View>

        {entries !== null && entries.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <ProfileIcon name="history" color={colors.textSecondary} size={30} />
            </View>
            <Text style={styles.emptyTitle}>{t('historyEmptyTitle')}</Text>
            <Text style={styles.emptyText}>{t('historyEmptyText')}</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {(entries ?? []).map((entry) => (
              <HistoryRow
                key={entry.mediaId}
                entry={entry}
                onResume={() => void resume(entry)}
                onRemove={() => remove(entry)}
              />
            ))}
          </View>
        )}
      </View>

      <Modal
        visible={confirmClear}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmClear(false)}>
        <View style={styles.modalRoot}>
          <Pressable
            accessible={false}
            onPress={() => setConfirmClear(false)}
            style={styles.modalBackdrop}
          />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('clearHistoryTitle')}</Text>
            <Text style={styles.modalText}>{t('clearHistoryText')}</Text>
            <View style={styles.modalActions}>
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('cancel')}
                onPress={() => setConfirmClear(false)}
                style={({ pressed }) => [styles.modalButton, pressed && styles.pressed]}>
                <Text style={styles.modalButtonText}>{t('cancel')}</Text>
              </FocusPressable>
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('clearHistory')}
                onPress={clearAll}
                style={({ pressed }) => [
                  styles.modalButton,
                  styles.modalButtonDanger,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.modalButtonDangerText}>{t('clearHistory')}</Text>
              </FocusPressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

/** `ser-12-s2e3` -> `ser-12`, so an episode can borrow its series artwork. */
function seriesIdFromMediaId(mediaId: string): string | null {
  const match = /^(ser-\d+)-s\d+e\d+$/i.exec(mediaId);
  return match ? match[1] : null;
}

/**
 * Builds the image sources for one entry.
 *
 * Order: the episode still (proxy, then direct), then the series poster, then
 * the poster path stored on the record, and finally the catalogue's most
 * recent view of the same title. That last step recovers artwork for history
 * written before records carried an image path.
 */
function imageForEntry(entry: PlaybackProgress) {
  const isEpisode = entry.mediaType === 'tv' || entry.kind === 'episode';
  const recent = findRecentView(seriesIdFromMediaId(entry.mediaId) ?? entry.mediaId);
  const recentPoster = recent?.rawPosterUrl ? buildPosterUrls(recent.rawPosterUrl) : null;

  const still = entry.rawStillUrl ? buildPosterUrls(entry.rawStillUrl) : null;
  const poster = entry.rawPosterUrl ? buildPosterUrls(entry.rawPosterUrl) : null;

  const stillPrimary = still?.posterUrl ?? entry.stillUrl;
  const posterPrimary =
    poster?.posterUrl ?? entry.posterUrl ?? recent?.posterUrl ?? recentPoster?.posterUrl;
  const stillFallback = still?.rawPosterUrl ?? entry.rawStillUrl;
  const posterFallback = poster?.rawPosterUrl ?? entry.rawPosterUrl ?? recent?.rawPosterUrl;

  return {
    isEpisode,
    primary: isEpisode ? (stillPrimary ?? posterPrimary) : posterPrimary,
    fallback: isEpisode ? (stillFallback ?? posterFallback) : posterFallback,
  };
}

function HistoryRow({
  entry,
  onResume,
  onRemove,
}: {
  entry: PlaybackProgress;
  onResume: () => void;
  onRemove: () => void;
}) {
  const { t, isRTL } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  useDismissOnBack(menuOpen, () => setMenuOpen(false));

  const image = imageForEntry(entry);
  const title = image.isEpisode
    ? (entry.seriesTitle ?? entry.title ?? '')
    : (entry.title ?? entry.seriesTitle ?? '');
  const episodeCode =
    image.isEpisode && entry.seasonNumber !== undefined && entry.episodeNumber !== undefined
      ? `S${String(entry.seasonNumber).padStart(2, '0')} E${String(entry.episodeNumber).padStart(2, '0')}`
      : null;
  const episodeLine = image.isEpisode
    ? [episodeCode, entry.episodeTitle ?? entry.subtitle].filter(Boolean).join(' · ')
    : null;

  const ratio =
    entry.duration > 0 ? Math.min(1, Math.max(0, entry.position / entry.duration)) : null;
  const minutesLeft =
    entry.duration > 0 && !entry.completed
      ? Math.max(0, Math.ceil((entry.duration - entry.position) / 60))
      : null;
  // Compact numeric date: short in both languages, so the meta line never
  // clips behind the play button.
  const date = formatDate(entry.updatedAt);
  const meta = [
    entry.year ? String(entry.year) : null,
    entry.mediaType ? t(entry.mediaType === 'tv' ? 'tvShow' : 'movie') : null,
    date,
  ]
    .filter(Boolean)
    .join(' · ');
  const canResume = Boolean(entry.sourceUri || entry.starnetRef);
  const align = isRTL ? 'right' : 'left';

  return (
    <View style={styles.row}>
      <FocusPressable
        accessibilityRole="button"
        accessibilityLabel={t('resumeLabel', { title })}
        disabled={!canResume}
        onPress={onResume}
        style={({ pressed }) => [styles.rowMain, pressed && styles.pressed]}>
        <View style={[styles.poster, image.isEpisode && styles.still]}>
          <PosterArt
            id={`${entry.mediaId}-history`}
            title={entry.episodeTitle ?? title}
            palette={entry.posterPalette ?? ['#2A2A2A', '#4A4A4A']}
            motif={(entry.posterMotif ?? 0) as 0 | 1 | 2 | 3}
            landscape={image.isEpisode}
            imageUrl={image.primary}
            fallbackImageUrl={image.fallback}
          />
        </View>
        <View style={styles.rowBody}>
          <Text numberOfLines={1} style={[styles.rowTitle, { textAlign: align }]}>
            {title}
          </Text>
          {episodeLine ? (
            <Text numberOfLines={1} style={[styles.rowSubtitle, { textAlign: align }]}>
              {episodeLine}
            </Text>
          ) : null}
          <Text numberOfLines={1} style={[styles.rowMeta, { textAlign: align }]}>
            {meta}
          </Text>
          {entry.completed ? (
            <Text style={styles.rowStatus}>{t('completedLabel')}</Text>
          ) : minutesLeft !== null ? (
            <Text style={styles.rowStatus}>{t('minutesLeft', { count: minutesLeft })}</Text>
          ) : null}
          {ratio !== null ? (
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.round(ratio * 100)}%` }]} />
            </View>
          ) : null}
        </View>
      </FocusPressable>

      <View style={styles.actions}>
        {canResume ? (
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('resumeLabel', { title })}
            onPress={onResume}
            style={({ pressed, hovered }) => [
              styles.playButton,
              hovered && styles.playButtonHover,
              pressed && styles.pressed,
            ]}>
            <DownloadIcon name="play" color={colors.onAccent} size={18} />
          </FocusPressable>
        ) : null}
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={t('historyActions', { title })}
          onPress={() => setMenuOpen(true)}
          style={({ pressed }) => [styles.more, pressed && styles.pressed]}>
          <DownloadIcon name="more" color={colors.textSecondary} size={18} />
        </FocusPressable>
      </View>

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}>
        <View style={styles.menuRoot}>
          <Pressable
            accessible={false}
            onPress={() => setMenuOpen(false)}
            style={styles.modalBackdrop}
          />
          <View style={styles.menu}>
            {canResume ? (
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('resumeLabel', { title })}
                onPress={() => {
                  setMenuOpen(false);
                  onResume();
                }}
                style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
                <Text style={styles.menuText}>{t('resumeShort')}</Text>
                <DownloadIcon name="play" color={colors.textTertiary} size={16} />
              </FocusPressable>
            ) : null}
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('removeFromHistory', { title })}
              onPress={() => {
                setMenuOpen(false);
                onRemove();
              }}
              style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
              <Text style={[styles.menuText, styles.menuDanger]}>
                {t('removeFromHistoryShort')}
              </Text>
              <DownloadIcon name="trash" color={colors.textTertiary} size={16} />
            </FocusPressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.lg, alignItems: 'center' },
  column: { width: '100%', maxWidth: 760 },
  back: { alignSelf: 'flex-start', paddingVertical: spacing.sm },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  backText: { fontSize: 16, fontWeight: '600', color: colors.accent },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  title: { fontSize: typography.title, fontWeight: '700', color: colors.textPrimary },
  clearText: { fontSize: 15, fontWeight: '600', color: colors.accentText },
  list: { gap: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  poster: {
    width: 56,
    height: 84,
    borderRadius: radii.sm ?? 8,
    overflow: 'hidden',
    backgroundColor: colors.surfaceElevated,
  },
  still: { width: 96, height: 54 },
  rowBody: { flex: 1, gap: 3, minWidth: 0 },
  rowTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  rowSubtitle: { fontSize: 14, color: colors.textSecondary },
  rowMeta: { fontSize: 13, color: colors.textTertiary },
  rowStatus: { fontSize: 13, fontWeight: '600', color: colors.accentText },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.surfaceElevated,
    marginTop: spacing.xs,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 2, backgroundColor: colors.accent },
  actions: { alignItems: 'center', gap: spacing.sm },
  playButton: {
    width: 38,
    height: 38,
    borderRadius: radii.capsule,
    backgroundColor: colors.accentText,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButtonHover: { backgroundColor: colors.textPrimary },
  more: {
    width: 34,
    height: 34,
    borderRadius: radii.capsule,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.xl },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, textAlign: 'center' },
  emptyText: { fontSize: 15, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.sm },
  modalRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.xl,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  modalText: { fontSize: 15, color: colors.textSecondary, marginTop: spacing.sm },
  modalActions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl },
  modalButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.capsule,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonText: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  modalButtonDanger: { backgroundColor: colors.accent, borderColor: colors.accent },
  modalButtonDangerText: { fontSize: 15, fontWeight: '700', color: colors.onAccent },
  menuRoot: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  menu: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: spacing.lg,
  },
  menuText: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  menuDanger: { color: colors.textSecondary },
  pressed: { opacity: glass.pressedOpacity },
});
