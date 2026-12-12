import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import type { MediaItem, UpcomingItem } from '@/data/homeMock';
import { StarIcon } from '@/components/icons';
import { useLanguage } from '@/i18n/LanguageProvider';
import { FocusPressable } from '@/components/FocusPressable';
import { colors, radii, spacing, typography } from '@/theme/tokens';

import { HomeEmptyState } from './HomeStates';
import { PosterArt } from './PosterArt';

type Props = {
  items: MediaItem[];
  posterWidth: number;
};

export function MediaCarousel({ items, posterWidth }: Props) {
  const { t } = useLanguage();
  if (items.length === 0) {
    return <HomeEmptyState message={t('nothingHere')} />;
  }
  return (
    <FlatList
      horizontal
      data={items}
      keyExtractor={(item) => item.id}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      renderItem={({ item }) => <MediaPoster item={item} width={posterWidth} />}
    />
  );
}

export function MediaPoster({ item, width }: { item: MediaItem; width: number }) {
  const { t } = useLanguage();
  return (
    <FocusPressable
      hoverLift
      style={{ width }}
      accessibilityRole="button"
      accessibilityLabel={t('ratedLabel', { title: item.title, year: item.year, rating: item.rating })}
      onPress={() => router.push(`/${item.type === 'movie' ? 'movie' : 'tv'}/${item.id}`)}>
      <View style={[styles.poster, { height: width * 1.5 }]}>
        <PosterArt
          id={item.id}
          title={item.title}
          palette={item.palette}
          motif={item.motif}
          imageUrl={item.posterUrl}
          fallbackImageUrl={item.rawPosterUrl}
        />
      </View>
      <Text numberOfLines={1} style={styles.title}>
        {item.title}
      </Text>
      <View style={styles.meta}>
        <Text style={styles.metaText}>{item.year}</Text>
        {item.rating > 0 ? (
          <>
            <StarIcon color={colors.accentText} size={13} filled />
            <Text style={styles.metaText}>{item.rating.toFixed(1)}</Text>
          </>
        ) : null}
      </View>
    </FocusPressable>
  );
}

export function UpcomingCarousel({
  items,
  posterWidth,
}: {
  items: UpcomingItem[];
  posterWidth: number;
}) {
  const { t } = useLanguage();
  if (items.length === 0) {
    return <HomeEmptyState message={t('noUpcoming')} />;
  }
  return (
    <FlatList
      horizontal
      data={items}
      keyExtractor={(item) => item.id}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      renderItem={({ item }) => (
        <View style={{ width: posterWidth }}>
          <View style={[styles.poster, { height: posterWidth * 1.5 }]}>
            <PosterArt id={item.id} title={item.title} palette={item.palette} motif={item.motif} />
          </View>
          <Text numberOfLines={1} style={styles.title}>
            {item.title}
          </Text>
          <Text style={styles.metaText}>
            {t('dateTba')} · {item.type === 'movie' ? t('movie') : t('tvShow')}
          </Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  poster: {
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  title: {
    marginTop: spacing.sm,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  metaText: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  star: {
    fontSize: 11,
    color: colors.accentText,
  },
});
