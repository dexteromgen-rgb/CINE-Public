import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DownloadCard } from '@/components/downloads/DownloadCard';
import { DownloadIcon } from '@/components/downloads/DownloadIcons';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { FocusPressable } from '@/components/FocusPressable';
import { ContentTypeSelector, type ContentTypeFilter } from '@/components/library/ContentTypeSelector';
import { PosterArt } from '@/components/home/PosterArt';
import { useConnectivity } from '@/connectivity';
import { ProfileIcon } from '@/components/profile/ProfileIcons';
import { downloadsBytes, freeSpaceBytes, useDownloads, type DownloadRecord } from '@/downloads/manager';
import { formatBytes } from '@/downloads/format';
import { downloadNotificationsAllowed } from '@/downloads/notifications';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useResponsive } from '@/theme/responsive';
import { colors, glass, radii, spacing, typography } from '@/theme/tokens';

type SeriesGroup = {
  key: string;
  title: string;
  posterUrl?: string;
  rawPosterUrl?: string;
  palette: [string, string];
  motif: 0 | 1 | 2 | 3;
  records: DownloadRecord[];
  bytes: number;
  updatedAt: number;
};

function groupEpisodes(records: DownloadRecord[]): SeriesGroup[] {
  const map = new Map<string, SeriesGroup>();
  for (const record of records) {
    const meta = record.metadata;
    const key = meta.seriesId ?? meta.seriesTitle ?? record.title;
    const group = map.get(key) ?? {
      key,
      title: meta.seriesTitle ?? record.title,
      posterUrl: meta.posterUrl,
      rawPosterUrl: meta.rawPosterUrl,
      palette: meta.palette ?? (['#161616', '#2E2E2E'] as [string, string]),
      motif: meta.motif ?? 0,
      records: [],
      bytes: 0,
      updatedAt: 0,
    };
    group.records.push(record);
    group.bytes += record.fileSize ?? 0;
    group.updatedAt = Math.max(group.updatedAt, record.completedAt ?? record.updatedAt);
    map.set(key, group);
  }
  return [...map.values()]
    .map((group) => ({
      ...group,
      records: group.records.sort(
        (a, b) =>
          (a.metadata.seasonNumber ?? 0) - (b.metadata.seasonNumber ?? 0) ||
          (a.metadata.episodeNumber ?? 0) - (b.metadata.episodeNumber ?? 0),
      ),
    }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

/**
 * Downloads (redesigned 2026-12-12).
 *
 * Real records from the download manager: verified completed files with a
 * local Play action, live progress for active downloads, stored reasons for
 * failed ones. Storage numbers come from the verified file sizes and from the
 * device's free space when the platform reports it. Episodes are grouped
 * under their series and each group expands and collapses.
 */
export function DownloadsScreen() {
  const { t, isRTL } = useLanguage();
  const insets = useSafeAreaInsets();
  const downloads = useDownloads();
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const { availableWidth, contentMaxWidth } = useResponsive({ inTabs: false });
  const [type, setType] = useState<ContentTypeFilter>('all');
  // Read straight from the notifier: it is set during boot and by the first
  // download request, and a re-render picks up the result.
  const notificationsOn = Platform.OS === 'web' || downloadNotificationsAllowed();
  const [free, setFree] = useState<number | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let alive = true;
    void freeSpaceBytes().then((value) => {
      if (alive) setFree(value);
    });
    return () => {
      alive = false;
    };
  }, [downloads.length]);


  const filtered = useMemo(
    () => downloads.filter((record) => type === 'all' || record.metadata.mediaType === type),
    [downloads, type],
  );
  const movies = useMemo(
    () => filtered.filter((record) => record.metadata.mediaType === 'movie'),
    [filtered],
  );
  const groups = useMemo(
    () => groupEpisodes(filtered.filter((record) => record.metadata.mediaType === 'tv')),
    [filtered],
  );

  const used = downloadsBytes(downloads);
  const width = Math.min(availableWidth, contentMaxWidth);
  const offline = !useConnectivity();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={[styles.column, { maxWidth: width }]}>
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={t('backToProfile')}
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
          <Text style={styles.title}>{t('downloads')}</Text>
          {downloads.length > 0 ? (
            <View style={styles.statsRow}>
              <Text style={styles.statText}>{t('downloadsCount', { count: downloads.length })}</Text>
              {used > 0 ? (
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{formatBytes(used)}</Text>
                  <Text style={styles.statText}>{t('downloadsUsed')}</Text>
                </View>
              ) : null}
              {free !== null ? (
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{formatBytes(free)}</Text>
                  <Text style={styles.statText}>{t('storageFree')}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>

        {offline ? (
          <View style={styles.offlinePill}>
            <View style={styles.offlineDot} />
            <Text style={styles.offlinePillText}>{t('offlineIndicator')}</Text>
          </View>
        ) : null}

        {!notificationsOn ? (
          <View style={styles.permissionNote}>
            <Text style={styles.permissionText}>{t('notificationsOff')}</Text>
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('openNotificationSettings')}
              onPress={() => {
                void Linking.openSettings().catch(() => {});
              }}
              style={({ pressed }) => [styles.permissionAction, pressed && styles.pressed]}>
              <Text style={styles.permissionActionText}>{t('openNotificationSettings')}</Text>
            </FocusPressable>
          </View>
        ) : null}

        {downloads.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <ProfileIcon name="download" color={colors.textSecondary} size={30} />
            </View>
            {offline ? (
              <>
                <Text style={styles.emptyTitle}>{t('offlineEmptyTitle')}</Text>
                <Text style={styles.emptyText}>{t('offlineEmptyText')}</Text>
              </>
            ) : (
              <>
                <Text style={styles.emptyTitle}>{t('downloadsEmptyTitle')}</Text>
                <Text style={styles.emptyText}>{t('downloadsEmptyText')}</Text>
              </>
            )}
          </View>
        ) : (
          <>
            <View style={styles.filterRow}>
              <ContentTypeSelector value={type} onChange={setType} />
            </View>

            {filtered.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>{t('nothingHere')}</Text>
              </View>
            ) : null}

            {movies.map((record) => (
              <DownloadCard key={record.id} record={record} highlighted={record.id === focus} />
            ))}

            {groups.map((group) => {
              const isCollapsed = collapsed[group.key] ?? false;
              return (
                <View key={group.key} style={styles.group}>
                  <FocusPressable
                    accessibilityRole="button"
                    accessibilityLabel={t('downloadSeriesToggle', { title: group.title })}
                    accessibilityState={{ expanded: !isCollapsed }}
                    onPress={() =>
                      setCollapsed((prev) => ({ ...prev, [group.key]: !isCollapsed }))
                    }
                    style={({ pressed }) => [styles.groupHeader, pressed && styles.pressed]}>
                    <View style={styles.groupArt}>
                      <PosterArt
                        id={`${group.key}-group`}
                        title={group.title}
                        palette={group.palette}
                        motif={group.motif}
                        imageUrl={group.posterUrl}
                        fallbackImageUrl={group.rawPosterUrl}
                      />
                    </View>
                    <View style={styles.groupBody}>
                      <Text numberOfLines={1} style={styles.groupTitle}>
                        {group.title}
                      </Text>
                      <View style={styles.groupMetaRow}>
                        <Text style={styles.groupMeta}>
                          {t('episodesCount', { count: group.records.length })}
                        </Text>
                        {group.bytes > 0 ? (
                          <Text style={styles.groupMeta}>{formatBytes(group.bytes)}</Text>
                        ) : null}
                      </View>
                    </View>
                    <View style={[styles.chevron, isCollapsed ? null : styles.chevronOpen]}>
                      <DownloadIcon name="chevron" color={colors.textTertiary} size={16} />
                    </View>
                  </FocusPressable>

                  {!isCollapsed
                    ? group.records.map((record) => (
                        <DownloadCard
                          key={record.id}
                          record={record}
                          highlighted={record.id === focus}
                        />
                      ))
                    : null}
                </View>
              );
            })}
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { alignItems: 'center', paddingHorizontal: spacing.lg },
  column: { width: '100%' },
  back: { alignSelf: 'flex-start', paddingVertical: spacing.xs, minHeight: 32, justifyContent: 'center' },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  backText: { fontSize: 15, fontWeight: '600', color: colors.accentText },
  headerBlock: { marginTop: spacing.sm, marginBottom: spacing.lg, gap: spacing.sm },
  title: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.lg,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statValue: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.textPrimary,
    writingDirection: 'ltr',
  },
  statText: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  filterRow: {
    marginBottom: spacing.lg,
  },
  group: {
    marginBottom: spacing.md,
  },
  permissionNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.backgroundElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  permissionText: {
    flex: 1,
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  permissionAction: {
    minHeight: 32,
    paddingHorizontal: spacing.md,
    borderRadius: radii.capsule,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
    borderRadius: radii.lg,
    backgroundColor: colors.backgroundElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  groupArt: {
    width: 40,
    height: 60,
    borderRadius: radii.sm,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
  },
  groupBody: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  groupMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  groupMeta: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  chevron: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '90deg' }],
  },
  chevronOpen: {
    transform: [{ rotate: '-90deg' }],
  },
  empty: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: radii.capsule,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    borderRadius: radii.capsule,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  offlineDot: {
    width: 7,
    height: 7,
    borderRadius: radii.capsule,
    backgroundColor: colors.textSecondary,
  },
  offlinePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
  emptyText: {
    fontSize: typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  pressed: { opacity: glass.pressedOpacity },
});
