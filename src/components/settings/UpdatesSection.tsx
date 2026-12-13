import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Platform, StyleSheet, Text, View } from 'react-native';

import { FocusPressable } from '@/components/FocusPressable';
import { useLanguage } from '@/i18n/LanguageProvider';
import {
  canDownloadApk,
  handOffToInstaller,
  pauseApkDownload,
  resumeApkDownload,
  startApkDownload,
  type ApkDownloadState,
} from '@/updates/install';
import {
  checkForUpdates,
  formatDate,
  getLastCheck,
  getInstalledInfo,
  UPDATES_MANIFEST_URL,
  type UpdateCheckResult,
} from '@/updates/updates';
import { colors, glass, radii, spacing, typography } from '@/theme/tokens';

/**
 * Updates panel for Settings. Every state shown here comes from a real
 * response of the official update source (Cloudflare worker) or an honest
 * error; there is no simulated availability and no fake update screen.
 */

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export function UpdatesSection() {
  const { t, language } = useLanguage();
  const installed = useMemo(() => getInstalledInfo(), []);
  const [result, setResult] = useState<UpdateCheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [lastCheck, setLastCheck] = useState<number | null>(null);
  const [apk, setApk] = useState<ApkDownloadState>({ kind: 'idle' });

  useEffect(() => {
    let alive = true;
    void getLastCheck().then((value) => {
      if (alive) setLastCheck(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleCheck = useCallback(async () => {
    setChecking(true);
    setApk({ kind: 'idle' });
    try {
      const next = await checkForUpdates();
      setResult(next);
      setLastCheck(next.checkedAt);
    } finally {
      setChecking(false);
    }
  }, []);

  const latest = result?.latest;
  const release = result?.release;
  const updateAvailable = result?.status === 'available';

  const startDownload = useCallback(async () => {
    if (!release) return;
    const state = await startApkDownload(release, (fraction) => {
      setApk({ kind: 'downloading', progress: fraction });
    });
    setApk(state);
  }, [release]);

  const toggleDownload = useCallback(() => {
    if (apk.kind === 'downloading') {
      pauseApkDownload();
      setApk({ kind: 'paused', progress: apk.progress });
      return;
    }
    if (apk.kind === 'paused') {
      setApk({ kind: 'downloading', progress: apk.progress });
      void resumeApkDownload((fraction) => {
        setApk({ kind: 'downloading', progress: fraction });
      }).then((state) => {
        if (state) setApk(state);
      });
      return;
    }
    if (apk.kind === 'idle' || apk.kind === 'error') void startDownload();
  }, [apk, startDownload]);

  const updateAction = useCallback(() => {
    if (!updateAvailable || !release) return;
    const platform = installed.platform;
    if (platform === 'ios') {
      // Official store hand-off only; no silent or side-loaded install.
      if (release.appStoreUrl) void Linking.openURL(release.appStoreUrl);
      return;
    }
    if (platform === 'android' || platform === 'android-tv') {
      if (canDownloadApk(release)) {
        toggleDownload();
      }
      return;
    }
    // Desktop (Tauri): no updater plugin is configured, so the real action
    // is opening the published installer when the manifest provides one.
    const desktopFile =
      release.file ?? Object.values(release.files ?? {})[0] ?? null;
    if (desktopFile) void Linking.openURL(desktopFile);
  }, [installed.platform, release, toggleDownload, updateAvailable]);

  const formatBytes = (bytes: number): string => {
    if (!Number.isFinite(bytes) || bytes <= 0) return '—';
    const units = ['B', 'KB', 'MB', 'GB'];
    let value = bytes;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
      value /= 1024;
      unit += 1;
    }
    return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
  };

  const formatWhen = (timestamp: number): string => {
    try {
      return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(timestamp);
    } catch {
      return new Date(timestamp).toLocaleString();
    }
  };

  const statusText = () => {
    if (checking) return t('updatesChecking');
    if (!result) return t('updatesStatusUnknown');
    if (result.status === 'up_to_date') return t('updatesStatusUpToDate');
    if (result.status === 'available') return t('updatesStatusAvailable');
    if (result.error === 'unreachable') return t('updatesErrorUnreachable');
    return t('updatesErrorInvalid');
  };

  const notes = latest?.notes;
  const releaseDate = latest?.releaseDate ? formatDate(latest.releaseDate, language) : null;
  const updateSize = release?.sizeBytes ?? latest?.sizeBytes ?? null;

  const apkProgress =
    apk.kind === 'downloading' ? apk.progress : apk.kind === 'paused' ? apk.progress : 0;

  return (
    <>
      <Text style={[styles.sectionTitle, styles.sectionSpacing]}>
        {t('updatesTitle')}
      </Text>
      <View style={styles.group}>
        <InfoRow label={t('updatesInstalledVersion')} value={installed.version} />
        <View style={styles.rowDivider} />
        <InfoRow
          label={t('updatesLatestVersion')}
          value={latest?.version ?? '—'}
        />
        <View style={styles.rowDivider} />
        <InfoRow
          label={t('updatesBuildNumber')}
          value={
            installed.buildNumber != null
              ? String(installed.buildNumber)
              : '—'
          }
        />
        <View style={styles.rowDivider} />
        <InfoRow
          label={t('updatesLastCheck')}
          value={lastCheck ? formatWhen(lastCheck) : t('updatesNeverChecked')}
        />
        <View style={styles.rowDivider} />
        <InfoRow label={t('updatesStatus')} value={statusText()} />
      </View>

      <FocusPressable
        accessibilityRole="button"
        accessibilityLabel={t('updatesCheck')}
        disabled={checking}
        onPress={() => void handleCheck()}
        style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
        {checking ? (
          <ActivityIndicator size="small" color={colors.textPrimary} />
        ) : (
          <Text style={styles.actionButtonText}>{t('updatesCheck')}</Text>
        )}
      </FocusPressable>

      {result?.status === 'error' ? (
        <Text style={styles.note}>
          {result.error === 'invalid'
            ? t('updatesErrorInvalidText')
            : t('updatesErrorUnreachableText')}
        </Text>
      ) : null}

      {updateAvailable && latest ? (
        <View style={[styles.group, styles.availableCard]}>
          <Text style={styles.availableTitle}>
            {t('updatesAvailableTitle', { version: latest.version })}
          </Text>
          {releaseDate ? (
            <Text style={styles.availableLine}>
              {t('updatesReleaseDate', { date: releaseDate })}
            </Text>
          ) : null}
          {updateSize ? (
            <Text style={styles.availableLine}>
              {t('updatesSize', { size: formatBytes(updateSize) })}
            </Text>
          ) : null}
          {notes?.features?.length ? (
            <View style={styles.notesBlock}>
              <Text style={styles.notesHeading}>{t('updatesNotesFeatures')}</Text>
              {notes.features.map((item, index) => (
                <Text key={`f${index}`} style={styles.notesItem}>• {item}</Text>
              ))}
            </View>
          ) : null}
          {notes?.improvements?.length ? (
            <View style={styles.notesBlock}>
              <Text style={styles.notesHeading}>{t('updatesNotesImprovements')}</Text>
              {notes.improvements.map((item, index) => (
                <Text key={`i${index}`} style={styles.notesItem}>• {item}</Text>
              ))}
            </View>
          ) : null}
          {notes?.fixes?.length ? (
            <View style={styles.notesBlock}>
              <Text style={styles.notesHeading}>{t('updatesNotesFixes')}</Text>
              {notes.fixes.map((item, index) => (
                <Text key={`b${index}`} style={styles.notesItem}>• {item}</Text>
              ))}
            </View>
          ) : null}
          {notes?.notices?.length ? (
            <View style={styles.notesBlock}>
              <Text style={styles.notesHeading}>{t('updatesNotesNotices')}</Text>
              {notes.notices.map((item, index) => (
                <Text key={`n${index}`} style={styles.notesItem}>• {item}</Text>
              ))}
            </View>
          ) : null}
          {installed.platform === 'ios' && !release?.appStoreUrl ? (
            <Text style={styles.note}>{t('updatesIosStorePending')}</Text>
          ) : null}
          {installed.platform === 'android' &&
          installed.buildNumber == null &&
          !release?.file ? (
            <Text style={styles.note}>{t('updatesAndroidNoFile')}</Text>
          ) : null}
          {installed.platform === 'desktop' && !release?.file && !Object.keys(release?.files ?? {}).length ? (
            <Text style={styles.note}>{t('updatesDesktopManual')}</Text>
          ) : null}

          {canDownloadApk(release) && (apk.kind === 'downloading' || apk.kind === 'paused') ? (
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { flex: Math.max(apkProgress, 0.02) }]} />
              <View style={{ flex: Math.max(1 - apkProgress, 0.02) }} />
            </View>
          ) : null}

          {canDownloadApk(release) && apk.kind === 'complete' ? (
            <Text style={styles.note}>{t('updatesApkReady')}</Text>
          ) : null}
          {apk.kind === 'error' ? (
            <Text style={styles.note}>
              {apk.message === 'invalid'
                ? t('updatesApkInvalid')
                : t('updatesApkInterrupted')}
            </Text>
          ) : null}

          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('updatesUpdateNow')}
            onPress={() => void updateAction()}
            style={({ pressed }) => [
              styles.actionButton,
              styles.primaryAction,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.primaryActionText}>
              {apk.kind === 'paused'
                ? t('updatesResume')
                : apk.kind === 'downloading'
                  ? t('updatesPause')
                  : t('updatesUpdateNow')}
            </Text>
          </FocusPressable>
          {canDownloadApk(release) && apk.kind === 'complete' ? (
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('updatesInstallNow')}
              onPress={() => handOffToInstaller(apk.uri)}
              style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
              <Text style={styles.actionButtonText}>{t('updatesInstallNow')}</Text>
            </FocusPressable>
          ) : null}
        </View>
      ) : null}

      {result?.status === 'up_to_date' ? (
        <Text style={styles.note}>{t('updatesUpToDateNote')}</Text>
      ) : null}

      <Text style={styles.sourceNote}>
        {t('updatesSource', { url: UPDATES_MANIFEST_URL.replace('https://', '') })}
        {Platform.OS === 'web' ? '' : ''}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.textTertiary,
    marginBottom: spacing.md,
  },
  sectionSpacing: {
    marginTop: spacing.xl,
  },
  group: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.separator,
  },
  infoLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  infoValue: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'right',
  },
  actionButton: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.capsule,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    alignSelf: 'flex-start',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  primaryAction: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  primaryActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.onAccent,
  },
  availableCard: {
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
  },
  availableTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xs,
  },
  availableLine: {
    fontSize: 14,
    color: colors.textSecondary,
    paddingHorizontal: spacing.lg,
    marginTop: 2,
  },
  notesBlock: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  notesHeading: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.textTertiary,
    marginBottom: 4,
  },
  notesItem: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  progressTrack: {
    flexDirection: 'row',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: colors.surfaceElevated,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  progressFill: {
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
  note: {
    fontSize: typography.body,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
  sourceNote: {
    fontSize: 12,
    color: colors.textTertiary,
    marginTop: spacing.sm,
  },
  pressed: {
    opacity: glass.pressedOpacity,
  },
});
