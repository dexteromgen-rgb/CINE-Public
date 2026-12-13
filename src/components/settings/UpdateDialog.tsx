import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Linking,
  Modal,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FocusPressable } from '@/components/FocusPressable';
import { GlassSurface } from '@/components/navigation/GlassSurface';
import { useLanguage } from '@/i18n/LanguageProvider';
import {
  canDownloadApk,
  handOffToInstaller,
  pauseApkDownload,
  resumeApkDownload,
  startApkDownload,
  type ApkDownloadState,
} from '@/updates/install';
import { formatDate, type UpdateCheckResult } from '@/updates/updates';
import { colors, glass, radii, spacing, typography } from '@/theme/tokens';

/**
 * Premium automatic update popup. Shown once per available version from
 * the real update manifest — never when up to date, never with fake
 * progress. "Update Now" runs the real platform flow: verified APK
 * download with honest progress on Android, official store hand-off on
 * iOS, installer download on desktop. "Later" dismisses this version.
 */

const APP_ICON = require('../../../assets/app-icon-192.png') as number;

function formatBytes(bytes: number | null | undefined): string | null {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return null;
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
}

export function UpdateDialog({
  available,
  onDismiss,
}: {
  available: UpdateCheckResult;
  onDismiss: () => void;
}) {
  const { t, language } = useLanguage();
  const installed = available.installed;
  const latest = available.latest;
  const release = available.release;
  const [apk, setApk] = useState<ApkDownloadState>({ kind: 'idle' });

  // Subtle entrance: fade + small upward drift, honouring nothing else —
  // the dialog never blocks exit routes with animations.
  const entrance = useMemo(() => new Animated.Value(0), []);
  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [entrance]);

  const startDownload = useCallback(async () => {
    if (!release) return;
    const state = await startApkDownload(release, (fraction) => {
      setApk({ kind: 'downloading', progress: fraction });
    });
    setApk(state);
  }, [release]);

  const updateNow = useCallback(() => {
    if (installed.platform === 'ios') {
      if (release?.appStoreUrl) void Linking.openURL(release.appStoreUrl);
      return;
    }
    if (installed.platform === 'android' || installed.platform === 'android-tv') {
      if (canDownloadApk(release)) {
        if (apk.kind === 'downloading') {
          pauseApkDownload();
          setApk({ kind: 'paused', progress: apk.progress });
        } else if (apk.kind === 'paused') {
          setApk({ kind: 'downloading', progress: apk.progress });
          void resumeApkDownload((fraction) => {
            setApk({ kind: 'downloading', progress: fraction });
          }).then((state) => {
            if (state) setApk(state);
          });
        } else if (apk.kind === 'complete') {
          void handOffToInstaller(apk.uri);
        } else {
          void startDownload();
        }
      }
      return;
    }
    const desktopFile = release?.file ?? Object.values(release?.files ?? {})[0] ?? null;
    if (desktopFile) void Linking.openURL(desktopFile);
  }, [apk, installed.platform, release, startDownload]);

  const notes = latest?.notes;
  const size = formatBytes(release?.sizeBytes ?? latest?.sizeBytes ?? null);
  const date = latest?.releaseDate ? formatDate(latest.releaseDate, language) : null;
  const progress =
    apk.kind === 'downloading' || apk.kind === 'paused' ? apk.progress : null;
  const actionLabel =
    apk.kind === 'paused'
      ? t('updatesResume')
      : apk.kind === 'downloading'
        ? t('updatesPause')
        : apk.kind === 'complete'
          ? t('updatesInstallNow')
          : t('updatesUpdateNow');

  const noteGroups: [string, string[] | undefined][] = [
    [t('updatesNotesFeatures'), notes?.features],
    [t('updatesNotesImprovements'), notes?.improvements],
    [t('updatesNotesFixes'), notes?.fixes],
    [t('updatesNotesNotices'), notes?.notices],
  ];

  return (
    <Modal transparent animationType="none" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.dialogWrap,
            {
              opacity: entrance,
              transform: [
                {
                  translateY: entrance.interpolate({
                    inputRange: [0, 1],
                    outputRange: [14, 0],
                  }),
                },
              ],
            },
          ]}>
          <GlassSurface variant="premium" style={styles.dialog}>
            <View style={styles.header}>
              <Image source={APP_ICON} style={styles.icon} />
              <View style={styles.headerText}>
                <Text style={styles.appName}>CINE</Text>
                <Text style={styles.dialogTitle}>{t('updatesPopupTitle')}</Text>
                <Text style={styles.versionLine}>
                  {t('updatesAvailableTitle', { version: latest?.version ?? '' })}
                </Text>
                {date ? (
                  <Text style={styles.metaLine}>
                    {t('updatesReleaseDate', { date })}
                  </Text>
                ) : null}
                {size ? (
                  <Text style={styles.metaLine}>{t('updatesSize', { size })}</Text>
                ) : null}
              </View>
            </View>

            {noteGroups.some(([, items]) => items?.length) ? (
              <View style={styles.notes}>
                <Text style={styles.notesHeading}>{t('updatesWhatsNew')}</Text>
                {noteGroups.map(([heading, items]) =>
                  items?.length ? (
                    <View key={heading} style={styles.notesGroup}>
                      <Text style={styles.notesGroupHeading}>{heading}</Text>
                      {items.map((item, index) => (
                        <Text key={`${heading}${index}`} style={styles.notesItem}>
                          • {item}
                        </Text>
                      ))}
                    </View>
                  ) : null,
                )}
              </View>
            ) : null}

            {progress != null ? (
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { flex: Math.max(progress, 0.02) }]} />
                <View style={{ flex: Math.max(1 - progress, 0.02) }} />
              </View>
            ) : null}
            {apk.kind === 'complete' ? (
              <Text style={styles.statusNote}>{t('updatesApkReady')}</Text>
            ) : null}
            {apk.kind === 'error' ? (
              <Text style={styles.statusNote}>
                {apk.message === 'invalid'
                  ? t('updatesApkInvalid')
                  : t('updatesApkInterrupted')}
              </Text>
            ) : null}

            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('updatesUpdateNow')}
              onPress={updateNow}
              style={({ pressed }) => [
                styles.updateButton,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.updateButtonText}>{actionLabel}</Text>
            </FocusPressable>
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('updatesLater')}
              onPress={onDismiss}
              style={({ pressed }) => [styles.laterButton, pressed && styles.pressed]}>
              <Text style={styles.laterText}>{t('updatesLater')}</Text>
            </FocusPressable>
          </GlassSurface>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  dialogWrap: {
    width: '100%',
    maxWidth: 380,
  },
  dialog: {
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 56,
    height: 56,
    borderRadius: radii.md,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  appName: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 3,
    color: colors.textTertiary,
  },
  dialogTitle: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  versionLine: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent,
  },
  metaLine: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  notes: {
    gap: spacing.xs,
  },
  notesHeading: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: colors.textTertiary,
    marginBottom: 4,
  },
  notesGroup: {
    marginTop: 4,
  },
  notesGroupHeading: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 2,
  },
  notesItem: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  progressTrack: {
    flexDirection: 'row',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: colors.surfaceElevated,
  },
  progressFill: {
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
  statusNote: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  updateButton: {
    minHeight: 48,
    borderRadius: radii.capsule,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.onAccent,
  },
  laterButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laterText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  pressed: {
    opacity: glass.pressedOpacity,
  },
});
