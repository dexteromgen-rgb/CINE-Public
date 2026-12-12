import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useDismissOnBack } from '@/components/dismiss/usePanelDismiss';
import { DownloadIcon } from '@/components/downloads/DownloadIcons';
import { FocusPressable } from '@/components/FocusPressable';
import { PosterArt } from '@/components/home/PosterArt';
import {
  cancelDownload,
  pauseDownload,
  removeDownload,
  resumeDownload,
  retryDownload,
  type DownloadRecord,
} from '@/downloads/manager';
import { episodeCode, formatBytes, formatDate, formatSpeed } from '@/downloads/format';
import { playDownload } from '@/downloads/playback';
import { useLanguage } from '@/i18n/LanguageProvider';
import type { TranslationKey } from '@/i18n/translations';
import { useResponsive } from '@/theme/responsive';
import { colors, radii, spacing, typography } from '@/theme/tokens';

/**
 * One download, drawn for its real state.
 *
 * Completed: poster or episode still, title, metadata, size, date, status,
 * a Play action that opens the saved local file, and a menu with Details and
 * Delete. Active: real percentage, real byte counts, measured speed, pause or
 * resume, cancel. Failed: the stored reason, Retry and Remove.
 */
export function DownloadCard({
  record,
  highlighted = false,
}: {
  record: DownloadRecord;
  /** Marks the entry a notification tap pointed at. */
  highlighted?: boolean;
}) {
  const { t, isRTL } = useLanguage();
  const { isTablet } = useResponsive({ inTabs: false });
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Outside tap, Back and Escape dismiss both small surfaces; no X anywhere.
  useDismissOnBack(menuOpen, () => setMenuOpen(false));
  useDismissOnBack(confirmOpen, () => setConfirmOpen(false));

  const meta = record.metadata;
  const isEpisode = meta.mediaType === 'tv' && meta.seasonNumber !== undefined;
  const code = episodeCode(meta.seasonNumber, meta.episodeNumber);
  const artworkUrl = meta.stillUrl ?? meta.posterUrl;
  const align = isRTL ? 'right' : 'left';

  const percent =
    record.totalBytes && record.totalBytes > 0
      ? Math.min(100, Math.round((record.receivedBytes / record.totalBytes) * 100))
      : null;

  const handlePlay = async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    const result = await playDownload(record);
    if (!result.ok) {
      setNotice(result.error === 'fileMissing' ? t('downloadFileMissing') : t('downloadNotReady'));
    }
    setBusy(false);
  };

  const handleRetry = async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    await retryDownload(record.id);
    setBusy(false);
  };

  const errorText = record.error ? t(`downloadError_${record.error}` as TranslationKey) : t('downloadFailed');

  const posterWidth = isEpisode ? (isTablet ? 148 : 112) : isTablet ? 76 : 64;

  return (
    <View style={[styles.card, isTablet && styles.cardWide, highlighted && styles.cardFocused]}>
      <View style={styles.row}>
        <View
          style={[
            styles.art,
            isEpisode ? styles.artWide : null,
            { width: posterWidth, height: isEpisode ? posterWidth * 0.5625 : posterWidth * 1.5 },
          ]}>
          <PosterArt
            id={`${record.id}-download`}
            title={meta.episodeTitle ?? record.title}
            palette={meta.palette ?? ['#161616', '#2E2E2E']}
            motif={meta.motif ?? 0}
            landscape={isEpisode}
            imageUrl={artworkUrl}
            fallbackImageUrl={meta.rawStillUrl ?? meta.rawPosterUrl}
          />
        </View>

        <View style={styles.body}>
          <Text numberOfLines={1} style={[styles.title, { textAlign: align }]}>
            {isEpisode ? (meta.seriesTitle ?? record.title) : record.title}
          </Text>

          {isEpisode ? (
            <Text numberOfLines={1} style={[styles.episodeLine, { textAlign: align }]}>
              {[code, meta.episodeTitle ?? record.subtitle].filter(Boolean).join(' · ')}
            </Text>
          ) : null}

          <View style={[styles.metaRow, isRTL && styles.metaRowRtl]}>
            <Text style={styles.metaText}>
              {[
                meta.year ? String(meta.year) : null,
                isEpisode ? t('tvShow') : t('movie'),
                isEpisode && meta.runtimeMinutes ? t('minutes', { count: meta.runtimeMinutes }) : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>

          {record.status === 'completed' ? (
            <Text style={[styles.subMeta, { textAlign: align }]}>
              {[formatBytes(record.fileSize), formatDate(record.completedAt)]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          ) : null}

          {record.status === 'completed' ? (
            <View style={[styles.statusRow, isRTL && styles.statusRowRtl]}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>{t('downloadCompleted')}</Text>
            </View>
          ) : null}

          {record.status === 'downloading' || record.status === 'queued' || record.status === 'paused' ? (
            <View style={styles.progressBlock}>
              <View style={[styles.progressHead, isRTL && styles.progressHeadRtl]}>
                <Text style={styles.progressPercent}>
                  {percent !== null ? `${percent}%` : t('downloading')}
                </Text>
                <Text style={styles.progressBytes}>
                  {[
                    record.totalBytes
                      ? `${formatBytes(record.receivedBytes)} / ${formatBytes(record.totalBytes)}`
                      : formatBytes(record.receivedBytes),
                    record.status === 'paused' ? t('downloadPaused') : formatSpeed(record.speedBps),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${percent ?? 0}%` }]} />
              </View>
            </View>
          ) : null}

          {record.status === 'failed' ? (
            <View style={styles.failedBlock}>
              <Text style={styles.failedTitle}>{t('downloadFailed')}</Text>
              <Text numberOfLines={2} style={[styles.failedText, { textAlign: align }]}>
                {errorText}
              </Text>
            </View>
          ) : null}

          {notice ? (
            <Text accessibilityLiveRegion="polite" style={[styles.notice, { textAlign: align }]}>
              {notice}
            </Text>
          ) : null}
        </View>

        <View style={styles.actions}>
          {record.status === 'completed' ? (
            record.deliveredToBrowser ? (
              <Text style={[styles.browserNote, { textAlign: align }]}>
                {t('downloadSavedByBrowser')}
              </Text>
            ) : (
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('downloadPlaySaved', {
                  title: isEpisode ? `${code} ${meta.episodeTitle ?? record.title}` : record.title,
                })}
                onPress={() => void handlePlay()}
                style={({ pressed, hovered }) => [
                  styles.playButton,
                  hovered && styles.playButtonHover,
                  pressed && styles.pressed,
                ]}>
                {busy ? (
                  <ActivityIndicator size="small" color={colors.onAccent} />
                ) : (
                  <DownloadIcon name="play" color={colors.onAccent} size={20} />
                )}
              </FocusPressable>
            )
          ) : null}

          {record.status === 'downloading' || record.status === 'queued' ? (
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('downloadPause')}
              onPress={() => void pauseDownload(record.id)}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
              <DownloadIcon name="pause" color={colors.textPrimary} size={18} />
            </FocusPressable>
          ) : null}

          {record.status === 'paused' ? (
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('downloadResume')}
              onPress={() => void resumeDownload(record.id)}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
              <DownloadIcon name="play" color={colors.textPrimary} size={18} />
            </FocusPressable>
          ) : null}

          {record.status === 'failed' ? (
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('downloadRetry')}
              onPress={() => void handleRetry()}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
              {busy ? (
                <ActivityIndicator size="small" color={colors.textPrimary} />
              ) : (
                <DownloadIcon name="retry" color={colors.textPrimary} size={18} />
              )}
            </FocusPressable>
          ) : null}

          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('downloadMoreActions')}
            onPress={() => setMenuOpen(true)}
            style={({ pressed }) => [styles.moreButton, pressed && styles.pressed]}>
            <DownloadIcon name="more" color={colors.textSecondary} size={18} />
          </FocusPressable>
        </View>
      </View>

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable accessible={false} style={styles.backdrop} onPress={() => setMenuOpen(false)} />
        <View style={styles.menuWrap} pointerEvents="box-none">
          <View style={styles.menu}>
            {record.status === 'completed' ? (
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('downloadDetails')}
                onPress={() => {
                  setMenuOpen(false);
                  const target =
                    meta.mediaType === 'tv'
                      ? `/tv/${meta.seriesId ?? record.id}`
                      : `/movie/${record.id}`;
                  router.push(target);
                }}
                style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
                <Text style={styles.menuText}>{t('downloadDetails')}</Text>
                <DownloadIcon name="chevron" color={colors.textTertiary} size={16} />
              </FocusPressable>
            ) : null}
            {record.status === 'failed' ? (
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('downloadRetry')}
                onPress={() => {
                  setMenuOpen(false);
                  void handleRetry();
                }}
                style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
                <Text style={styles.menuText}>{t('downloadRetry')}</Text>
              </FocusPressable>
            ) : null}
            {record.status === 'downloading' || record.status === 'queued' || record.status === 'paused' ? (
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('downloadCancel')}
                onPress={() => {
                  setMenuOpen(false);
                  void cancelDownload(record.id);
                }}
                style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
                <Text style={styles.menuText}>{t('downloadCancel')}</Text>
              </FocusPressable>
            ) : null}
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('downloadDelete')}
              onPress={() => {
                setMenuOpen(false);
                setConfirmOpen(true);
              }}
              style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
              <Text style={[styles.menuText, styles.menuDanger]}>{t('downloadDelete')}</Text>
              <DownloadIcon name="trash" color={colors.textSecondary} size={16} />
            </FocusPressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={confirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmOpen(false)}>
        <Pressable accessible={false} style={styles.backdrop} onPress={() => setConfirmOpen(false)} />
        <View style={styles.dialogWrap} pointerEvents="box-none">
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>{t('downloadDeleteTitle')}</Text>
            <Text style={styles.dialogText}>{t('downloadDeleteText')}</Text>
            <View style={styles.dialogActions}>
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('cancel')}
                onPress={() => setConfirmOpen(false)}
                style={({ pressed }) => [styles.dialogButton, pressed && styles.pressed]}>
                <Text style={styles.dialogButtonText}>{t('cancel')}</Text>
              </FocusPressable>
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('downloadDelete')}
                onPress={() => {
                  setConfirmOpen(false);
                  void removeDownload(record.id);
                }}
                style={({ pressed }) => [
                  styles.dialogButton,
                  styles.dialogDanger,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.dialogButtonText}>{t('delete')}</Text>
              </FocusPressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  cardWide: {
    padding: spacing.lg,
  },
  cardFocused: {
    borderColor: colors.accent,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  art: {
    borderRadius: radii.md,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  artWide: {
    borderRadius: radii.sm,
  },
  body: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  episodeLine: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  metaRowRtl: {
    justifyContent: 'flex-end',
  },
  metaText: {
    fontSize: typography.caption,
    color: colors.textTertiary,
  },
  subMeta: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  statusRowRtl: {
    flexDirection: 'row-reverse',
    justifyContent: 'flex-end',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    color: colors.textSecondary,
  },
  progressBlock: {
    gap: 6,
    marginTop: spacing.xs,
    width: '100%',
    maxWidth: 420,
  },
  progressHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  progressHeadRtl: {
    flexDirection: 'row-reverse',
  },
  progressPercent: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  progressBytes: {
    fontSize: 11,
    color: colors.textTertiary,
    flexShrink: 1,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
  },
  failedBlock: {
    gap: 2,
    marginTop: 2,
  },
  failedTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    color: colors.textSecondary,
  },
  failedText: {
    fontSize: 12,
    color: colors.textTertiary,
  },
  notice: {
    fontSize: 12,
    color: colors.error,
    marginTop: 2,
  },
  browserNote: {
    fontSize: 11,
    color: colors.textTertiary,
    maxWidth: 110,
  },
  actions: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: radii.capsule,
    backgroundColor: colors.accentText,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButtonHover: {
    backgroundColor: colors.textPrimary,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radii.capsule,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreButton: {
    width: 36,
    height: 36,
    borderRadius: radii.capsule,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  menuWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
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
  menuText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  menuDanger: {
    color: colors.textSecondary,
  },
  dialogWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  dialogTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  dialogText: {
    fontSize: typography.body,
    color: colors.textSecondary,
  },
  dialogActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  dialogButton: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.capsule,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  dialogDanger: {
    backgroundColor: colors.accentText,
  },
  dialogButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.6,
  },
});
