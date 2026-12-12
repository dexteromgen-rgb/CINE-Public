import { StyleSheet, Text, View } from 'react-native';

import { FocusPressable } from '@/components/FocusPressable';
import { DownloadIcon } from '@/components/downloads/DownloadIcons';
import { ProfileIcon } from '@/components/profile/ProfileIcons';
import {
  cancelDownload,
  pauseDownload,
  removeDownload,
  resumeDownload,
  retryDownload,
  startDownload,
  useDownload,
  type DownloadRequest,
} from '@/downloads/manager';
import { playDownload } from '@/downloads/playback';
import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, glass, radii, spacing } from '@/theme/tokens';

/**
 * Individual download action with real state: available, queued,
 * downloading (live percent), paused, completed, failed. Disabled with
 * an explanation when no download source exists.
 */
export function DownloadButton({
  request,
  onPlayDownloaded,
}: {
  request: DownloadRequest | null;
  onPlayDownloaded?: (localUri: string) => void;
}) {
  const { t } = useLanguage();
  const record = useDownload(request?.id ?? '');

  if (!request) {
    return (
      <View
        accessibilityState={{ disabled: true }}
        accessibilityLabel={t('downloadUnavailableEpisode')}
        style={[styles.button, styles.disabled]}>
        <ProfileIcon name="download" color={colors.textTertiary} size={18} />
        <Text style={[styles.label, styles.disabledLabel]}>{t('download')}</Text>
      </View>
    );
  }

  const percent =
    record?.totalBytes && record.totalBytes > 0
      ? Math.min(100, Math.round((record.receivedBytes / record.totalBytes) * 100))
      : null;

  const statusLabel = !record
    ? t('download')
    : record.status === 'queued'
      ? t('downloadQueued')
      : record.status === 'downloading'
        ? percent !== null
          ? `${percent}%`
          : t('downloading')
        : record.status === 'paused'
          ? percent !== null
            ? `${t('downloadPaused')} · ${percent}%`
            : t('downloadPaused')
          : record.status === 'completed'
            ? t('downloadCompleted')
            : t('downloadFailed');

  const mainAction = !record
    ? () => startDownload(request)
    : record.status === 'downloading' || record.status === 'queued'
      ? () => pauseDownload(request.id)
      : record.status === 'paused'
        ? () => resumeDownload(request.id)
        : record.status === 'failed'
          ? () => retryDownload(request.id)
          : async () => {
              // Verified local playback: the manager checks the file first.
              const result = await playDownload(record);
              if (!result.ok && record.localUri) onPlayDownloaded?.(record.localUri);
            };

  const mainLabel = !record
    ? t('downloadEpisode')
    : record.status === 'downloading' || record.status === 'queued'
      ? t('downloadPause')
      : record.status === 'paused'
        ? t('downloadResume')
        : record.status === 'failed'
          ? t('downloadRetry')
          : t('downloadPlay');

  return (
    <View style={styles.wrap}>
      <FocusPressable
        accessibilityRole="button"
        accessibilityLabel={mainLabel}
        onPress={mainAction}
        style={({ pressed, hovered }) => [
          styles.button,
          hovered && styles.hovered,
          pressed && styles.pressed,
        ]}>
        <ProfileIcon
          name={record?.status === 'completed' ? 'check' : 'download'}
          color={colors.textPrimary}
          size={18}
        />
        <Text style={styles.label}>{statusLabel}</Text>
      </FocusPressable>
      {record && record.status !== 'completed' ? (
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={t('downloadCancel')}
          onPress={() => cancelDownload(request.id)}
          hitSlop={6}
          style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
          <DownloadIcon name="trash" color={colors.textTertiary} size={16} />
        </FocusPressable>
      ) : null}
      {record?.status === 'completed' ? (
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={t('downloadRemove')}
          onPress={() => removeDownload(request.id)}
          hitSlop={6}
          style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
          <DownloadIcon name="trash" color={colors.textTertiary} size={16} />
        </FocusPressable>
      ) : null}
      {record && (record.status === 'downloading' || record.status === 'paused') ? (
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${percent ?? 0}%` }]} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  button: {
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
  hovered: {
    borderColor: colors.textTertiary,
  },
  disabled: {
    opacity: 0.55,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  disabledLabel: {
    color: colors.textTertiary,
  },
  cancel: {
    width: 28,
    height: 28,
    borderRadius: radii.capsule,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  progressTrack: {
    width: 96,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
  },
  pressed: {
    opacity: glass.pressedOpacity,
  },
});
