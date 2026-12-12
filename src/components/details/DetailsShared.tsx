import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { MediaPoster } from '@/components/home/MediaCarousel';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  StarIcon,
} from '@/components/icons';
import { PlayIcon } from '@/components/icons/PlayIcon';
import { GlassIconButton } from '@/components/navigation/GlassSurface';
import { PosterArt } from '@/components/home/PosterArt';
import { ProfileIcon } from '@/components/profile/ProfileIcons';
import type { MediaItem } from '@/data/homeMock';
import {
  pauseDownload,
  resumeDownload,
  retryDownload,
  useDownload,
} from '@/downloads/manager';
import { useLanguage } from '@/i18n/LanguageProvider';
import { playDownload } from '@/downloads/playback';
import { FocusPressable } from '@/components/FocusPressable';
import { useResponsive } from '@/theme/responsive';
import { colors, glass, radii, spacing, typography } from '@/theme/tokens';

export function DetailsShell({ children }: { children: ReactNode }) {
  return <View style={styles.column}>{children}</View>;
}

export function BackButton() {
  const { t, isRTL } = useLanguage();
  return (
    <FocusPressable
      accessibilityRole="button"
      accessibilityLabel={t('goBack')}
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
  );
}

/**
 * Full-bleed cinematic hero: backdrop occupying the upper half of the
 * screen, fading into the black background, glass back button in the
 * top corner, and the poster beside the title at the hero's base.
 * Direction-aware: poster and title start from the reading side.
 */
export function DetailsHero({
  item,
  metaLine,
  rating,
}: {
  item: MediaItem;
  metaLine: string;
  rating?: number;
}) {
  const { t, isRTL } = useLanguage();
  const insets = useSafeAreaInsets();
  const { height, detailsMaxWidth, heroPosterWidth, heroTitleSize, isTV } =
    useResponsive({ inTabs: false });
  const heroHeight = Math.min(isTV ? 720 : 620, Math.max(360, height * (isTV ? 0.62 : 0.46)));
  return (
    <View style={[styles.hero, { height: heroHeight }]}>
      <PosterArt
        id={`${item.id}-backdrop`}
        title={item.title}
        palette={item.palette}
        motif={item.motif}
        landscape
        imageUrl={item.backdropUrl ?? item.posterUrl}
        fallbackImageUrl={item.rawBackdropUrl ?? item.rawPosterUrl}
      />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="cineHeroFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#050505" stopOpacity="0.35" />
              <Stop offset="0.45" stopColor="#050505" stopOpacity="0" />
              <Stop offset="0.78" stopColor="#050505" stopOpacity="0.55" />
              <Stop offset="1" stopColor="#050505" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#cineHeroFade)" />
        </Svg>
      </View>
      <View style={[styles.heroBack, { top: insets.top + spacing.md }, isRTL ? styles.heroBackRtl : styles.heroBackLtr]}>
        <GlassIconButton accessibilityLabel={t('goBack')} onPress={() => router.back()}>
          {isRTL ? (
            <ChevronRightIcon color={colors.textPrimary} size={24} />
          ) : (
            <ChevronLeftIcon color={colors.textPrimary} size={24} />
          )}
        </GlassIconButton>
      </View>
      <View style={styles.heroCompositionWrap}>
        <View style={[styles.heroComposition, { maxWidth: detailsMaxWidth }]}>
          <View
            style={[
              styles.heroPoster,
              { width: heroPosterWidth, height: heroPosterWidth * 1.5 },
            ]}>
            <PosterArt
              id={item.id}
              title={item.title}
              palette={item.palette}
              motif={item.motif}
              imageUrl={item.posterUrl}
              fallbackImageUrl={item.rawPosterUrl}
            />
          </View>
          <View style={styles.heroTitleBlock}>
            <Text style={[styles.heroTitle, { fontSize: heroTitleSize, textAlign: isRTL ? 'right' : 'left' }]}>{item.title}</Text>
            <View style={[styles.heroMetaRow, { justifyContent: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Text style={styles.heroMeta}>{metaLine}</Text>
              {rating && rating > 0 ? (
                <View style={styles.heroRating}>
                  <StarIcon color={colors.textSecondary} size={13} filled />
                  <Text style={styles.heroRatingText}>{rating.toFixed(1)}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

/** Genre labels on dark grey surfaces, as in the reference composition. */
export function GenreChips({ genres }: { genres: string[] }) {
  return (
    <View style={styles.chipRow}>
      {genres.map((genre) => (
        <View key={genre} style={styles.chip}>
          <Text style={styles.chipText}>{genre}</Text>
        </View>
      ))}
    </View>
  );
}

export function InfoRows({ rows }: { rows: [label: string, value: string | undefined][] }) {
  const visible = rows.filter(([, value]) => value);
  if (visible.length === 0) return null;
  return (
    <View style={styles.infoGroup}>
      {visible.map(([label, value], index) => (
        <View key={label} style={[styles.infoRow, index > 0 && styles.infoDivider]}>
          <Text style={styles.infoLabel}>{label}</Text>
          <Text style={styles.infoValue}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

export function ActionButtons({
  item,
  onWatch,
  watchingBusy = false,
  onStartDownload,
  downloadBusy = false,
  downloadId,
  noticeMessage,
}: {
  item: MediaItem;
  onWatch?: () => void;
  watchingBusy?: boolean;
  onStartDownload?: () => void;
  downloadBusy?: boolean;
  downloadId?: string;
  noticeMessage?: string | null;
}) {
  const { t } = useLanguage();
  const [localNotice, setLocalNotice] = useState<string | null>(null);
  const record = useDownload(downloadId ?? '');

  const percent =
    record?.totalBytes && record.totalBytes > 0
      ? Math.min(100, Math.round((record.receivedBytes / record.totalBytes) * 100))
      : null;

  const downloadLabel = !record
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

  const handleDownloadPress = () => {
    setLocalNotice(null);
    if (record) {
      if (record.status === 'downloading' || record.status === 'queued') {
        void pauseDownload(record.id);
        return;
      }
      if (record.status === 'paused') {
        void resumeDownload(record.id);
        return;
      }
      if (record.status === 'failed') {
        // Retry clears the stale file and its error before starting again.
        void retryDownload(record.id);
        return;
      }
      if (record.status === 'completed') {
        // Opens the verified local file; a missing file marks the record failed.
        void playDownload(record).then((result) => {
          if (!result.ok) setLocalNotice(t('downloadFileMissing'));
        });
        return;
      }
    }
    if (onStartDownload) {
      onStartDownload();
    } else {
      setLocalNotice(t('downloadUnavailable'));
    }
  };

  const activeNotice = noticeMessage ?? localNotice;

  return (
    <View>
      <View style={styles.actions}>
        <FocusPressable
          tvPreferredFocus
          accessibilityRole="button"
          accessibilityLabel={t('watchLabel', { title: item.title })}
          disabled={watchingBusy}
          onPress={() => {
            setLocalNotice(null);
            if (onWatch) onWatch();
            else setLocalNotice(t('watchUnavailable'));
          }}
          style={({ pressed }) => [styles.watchButton, pressed && styles.pressed]}>
          {watchingBusy ? (
            <ActivityIndicator size="small" color={colors.onAccent} />
          ) : (
            <>
              <PlayIcon size={20} color={colors.onAccent} filled strokeWidth={1.5} />
              <Text style={styles.watchText}>{t('watch')}</Text>
            </>
          )}
        </FocusPressable>
        {onStartDownload || record ? (
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('downloadLabel', { title: item.title })}
            disabled={downloadBusy}
            onPress={handleDownloadPress}
            style={({ pressed }) => [styles.downloadButton, pressed && styles.pressed]}>
            {downloadBusy ? (
              <ActivityIndicator size="small" color={colors.textPrimary} />
            ) : (
              <>
                <ProfileIcon
                  name={record?.status === 'completed' ? 'check' : 'download'}
                  color={colors.textPrimary}
                  size={20}
                />
                <Text style={styles.downloadText}>{downloadLabel}</Text>
              </>
            )}
          </FocusPressable>
        ) : null}
      </View>
      {activeNotice ? (
        <Text accessibilityLiveRegion="polite" style={styles.notice}>
          {activeNotice}
        </Text>
      ) : null}
    </View>
  );
}

export function Overview({ text }: { text: string }) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const long = text.length > 220;
  return (
    <View>
      <Text style={styles.sectionTitle}>{t('overview')}</Text>
      <Text numberOfLines={expanded || !long ? undefined : 4} style={styles.overview}>
        {text}
      </Text>
      {long ? (
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={expanded ? t('showLess') : t('readMore')}
          onPress={() => setExpanded((value) => !value)}
          style={({ pressed }) => [styles.readMore, pressed && styles.pressed]}>
          <Text style={styles.readMoreText}>{expanded ? t('showLess') : t('readMore')}</Text>
        </FocusPressable>
      ) : null}
    </View>
  );
}

export function SimilarRow({ title, items }: { title: string; items: MediaItem[] }) {
  const { posterWidth } = useResponsive({ inTabs: false });
  if (items.length === 0) return null;
  return (
    <View>
      <Text style={styles.sectionTitle}>{title}</Text>
      <FlatList
        horizontal
        data={items}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.similarRow}
        renderItem={({ item }) => <MediaPoster item={item} width={Math.round(posterWidth * 0.9)} />}
      />
    </View>
  );
}

export function NotFound({ label }: { label: string }) {
  // label arrives already translated by the caller.
  return (
    <View style={styles.notFound}>
      <Text style={styles.notFoundTitle}>{label}</Text>
      <BackButton />
    </View>
  );
}

/**
 * Details placeholder used only when neither the catalogue nor browsing
 * history knows the id yet. It mirrors the hero proportions so the real
 * artwork does not jump when it arrives.
 */
export function DetailsLoadingState() {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[detailsStyles.screen, styles.skeletonScreen]}
      accessibilityLabel={t('loading')}>
      <View style={[styles.skeletonHero, { height: insets.top + 320 }]} />
      <View style={styles.skeletonInner}>
        <View style={[styles.skeletonLine, styles.skeletonPoster]} />
        <View style={[styles.skeletonLine, { width: '62%', height: 26 }]} />
        <View style={[styles.skeletonLine, { width: '38%' }]} />
        <View style={[styles.skeletonLine, { width: '90%' }]} />
        <View style={[styles.skeletonLine, { width: '76%' }]} />
      </View>
    </View>
  );
}

export const detailsStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: 860,
    paddingHorizontal: spacing.lg,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.lg,
  },
  meta: {
    fontSize: typography.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.textTertiary,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
});

const styles = StyleSheet.create({
  column: {
    width: '100%',
    maxWidth: 860,
  },
  back: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.sm,
  },
  backText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.accentText,
  },
  hero: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  heroBack: {
    position: 'absolute',
    zIndex: 2,
  },
  heroBackLtr: {
    left: spacing.lg,
  },
  heroBackRtl: {
    right: spacing.lg,
  },
  heroCompositionWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.lg,
    alignItems: 'center',
  },
  heroComposition: {
    width: '100%',
    maxWidth: 860,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.lg,
  },
  heroPoster: {
    width: 104,
    height: 156,
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.glassBorder,
  },
  heroTitleBlock: {
    flex: 1,
    paddingBottom: spacing.xs,
  },
  heroTitle: {
    fontSize: 30,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  heroMeta: {
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  heroRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.sm,
  },
  heroRatingText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  chip: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: radii.capsule,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoGroup: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
    marginTop: spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  infoDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.separator,
  },
  infoLabel: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'end',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
    maxWidth: 640,
  },
  watchButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 54,
    borderRadius: radii.capsule,
    backgroundColor: colors.accent,
  },
  watchText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.onAccent,
  },
  downloadButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 54,
    borderRadius: radii.capsule,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  downloadText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  notice: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.textTertiary,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  overview: {
    fontSize: typography.body,
    lineHeight: 25,
    color: colors.textSecondary,
  },
  readMore: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.sm,
  },
  readMoreText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.accentText,
  },
  similarRow: {
    gap: spacing.md,
    paddingEnd: spacing.lg,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
  },
  notFoundTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  skeletonScreen: {
    alignItems: 'center',
  },
  skeletonHero: {
    width: '100%',
    maxWidth: 1100,
    backgroundColor: colors.backgroundElevated,
  },
  skeletonInner: {
    width: '100%',
    maxWidth: 860,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  skeletonPoster: {
    width: 104,
    height: 156,
    borderRadius: radii.md,
  },
  skeletonLine: {
    height: 14,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: glass.pressedOpacity,
  },
});
