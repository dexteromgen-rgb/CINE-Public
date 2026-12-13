import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';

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
  type DownloadRecord,
  type DownloadRequest,
} from '@/downloads/manager';
import { playDownload } from '@/downloads/playback';
import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, glass, radii, spacing } from '@/theme/tokens';

/**
 * Individual download action with real state: available, queued,
 * downloading (live percent), paused, completed, failed. The button's
 * outer shape, size and position never change — every state animates only
 * the icon and the progress arc inside it, driven by the real download
 * manager (never simulated progress). Reduced-motion preferences collapse
 * the looping/one-shot animations to instant state changes.
 */

const ARC_RADIUS = 11;
const ARC_STROKE = 2.5;
const ARC_CIRCUMFERENCE = 2 * Math.PI * ARC_RADIUS;

type DownloadStatus = DownloadRecord['status'] | 'idle';

function useReduceMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled
      ?.()
      .then((value) => {
        if (alive) setReduced(value);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return reduced;
}

function useAnimatedValue(initial: number): Animated.Value {
  const [value] = useState(() => new Animated.Value(initial));
  return value;
}

function DownloadGlyph({ status, percent }: { status: DownloadStatus; percent: number | null }) {
  const arrowOffset = useAnimatedValue(0);
  const spin = useAnimatedValue(0);
  const scale = useAnimatedValue(1);
  const reduced = useReduceMotion();

  const animating = status === 'downloading' || status === 'queued';
  const showArc = animating || status === 'paused';
  const progress = percent !== null ? Math.max(0.02, Math.min(1, percent / 100)) : null;

  // Starting feedback: a short downward arrow dip with a gentle scale.
  useEffect(() => {
    if (status !== 'queued' || reduced) return;
    arrowOffset.setValue(0);
    Animated.sequence([
      Animated.timing(arrowOffset, { toValue: 3, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(arrowOffset, { toValue: 0, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  }, [arrowOffset, reduced, status]);

  // Continuous arc rotation only for the indeterminate case (no real
  // percent available yet). Real progress renders a static partial arc
  // that grows with the actual byte count — no invented percentage.
  useEffect(() => {
    if (animating && progress === null && !reduced) {
      const loop = Animated.loop(
        Animated.timing(spin, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: true }),
      );
      loop.start();
      return () => loop.stop();
    }
    spin.setValue(0);
    return undefined;
  }, [animating, progress, reduced, spin]);

  // Subtle press-scale completion feedback.
  useEffect(() => {
    if (status !== 'completed' || reduced) return;
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.15, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  }, [reduced, scale, status]);

  const spinRotation = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const icon =
    status === 'completed'
      ? 'check'
      : status === 'failed'
        ? 'history'
        : 'download';

  return (
    <View style={styles.glyphBox}>
      {showArc ? (
        <Animated.View style={{ transform: [{ rotate: spinRotation }], position: 'absolute' }}>
          <Svg width={28} height={28} viewBox="0 0 28 28">
            <Circle
              cx={14}
              cy={14}
              r={ARC_RADIUS}
              stroke={colors.border}
              strokeWidth={ARC_STROKE}
              fill="none"
            />
            <Circle
              cx={14}
              cy={14}
              r={ARC_RADIUS}
              stroke={colors.accent}
              strokeWidth={ARC_STROKE}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${(progress ?? 0.25) * ARC_CIRCUMFERENCE} ${ARC_CIRCUMFERENCE}`}
              transform="rotate(-90 14 14)"
            />
          </Svg>
        </Animated.View>
      ) : null}
      <Animated.View
        style={[
          styles.glyph,
          icon !== 'check' && { transform: [{ translateY: arrowOffset }, { scale }] },
        ]}>
        <ProfileIcon name={icon} color={colors.textPrimary} size={16} />
      </Animated.View>
    </View>
  );
}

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

  const busy = record?.status === 'downloading' || record?.status === 'queued';
  const mainAction = !record
    ? () => startDownload(request)
    : busy
      ? () => pauseDownload(request.id)
      : record.status === 'paused'
        ? () => resumeDownload(request.id)
        : record.status === 'failed'
          ? () => retryDownload(request.id)
          : record.status === 'completed'
            ? async () => {
                // Verified local playback: the manager checks the file first.
                const result = await playDownload(record);
                if (!result.ok && record.localUri) onPlayDownloaded?.(record.localUri);
              }
            : () => {
                // Start once: repeated taps while queued/downloading are
                // handled above; a second start on a fresh record is the
                // real user intent, the manager dedupes by request id.
                startDownload(request);
              };

  const mainLabel = !record
    ? t('downloadEpisode')
    : busy
      ? t('downloadPause')
      : record.status === 'paused'
        ? t('downloadResume')
        : record.status === 'failed'
          ? t('downloadRetry')
          : record.status === 'completed'
            ? t('downloadPlay')
            : t('downloadEpisode');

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
        <DownloadGlyph
          status={record?.status ?? 'idle'}
          percent={percent}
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'flex-end',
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
  glyphBox: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancel: {
    width: 28,
    height: 28,
    borderRadius: radii.capsule,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: glass.pressedOpacity,
  },
});
