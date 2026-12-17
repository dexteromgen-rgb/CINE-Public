import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { FeaturedItem } from '@/data/homeMock';
import { useLanguage } from '@/i18n/LanguageProvider';
import { FocusPressable } from '@/components/FocusPressable';
import { useResponsive } from '@/theme/responsive';
import { colors, spacing, typography } from '@/theme/tokens';

import { PosterArt } from './PosterArt';

/**
 * Full-bleed dynamic hero: the latest catalog additions (movies and TV
 * shows merged and ordered by their real addition timestamps) in a smooth
 * snapping horizontal carousel. Artwork loads directly from its remote
 * URL — no local downloads — with lazy rendering so only nearby slides
 * mount. No card frame, rounded corners, margins or borders: the artwork
 * spans the full width and a transparent-to-black gradient keeps the
 * white typography readable. A Details action appears because details
 * routes exist; a Watch action is deliberately absent because watch
 * sources resolve asynchronously on the details screen, not here.
 */

const HERO_ITEMS_LIMIT = 12;

export function HeroBanner({ items }: { items: FeaturedItem[] }) {
  const { isTV } = useResponsive();
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<FlatList<FeaturedItem>>(null);

  const onMomentumEnd = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / Math.max(1, event.nativeEvent.layoutMeasurement.width));
    if (Number.isFinite(index)) {
      setActiveIndex(Math.max(0, Math.min(items.length - 1, index)));
    }
  }, [items.length]);

  if (items.length === 0) return null;
  const shown = items.slice(0, HERO_ITEMS_LIMIT);
  // Flat cinematic banner: ~21:9 instead of the old 16:9 square-ish block.
  const height = Math.min(Math.round(width * (9 / 21)), 380);

  return (
    <View style={[styles.wrap, isTV && styles.tvWrap]}>
      <FlatList
        ref={listRef}
        data={shown}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToAlignment="start"
        keyExtractor={(item) => item.id}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        initialNumToRender={1}
        maxToRenderPerBatch={1}
        windowSize={3}
        removeClippedSubviews
        onMomentumScrollEnd={onMomentumEnd}
        onScrollEndDrag={onMomentumEnd}
        renderItem={({ item, index }) => (
          <HeroSlide item={item} width={width} height={height} active={index === activeIndex} />
        )}
        style={{ width }}
      />
      {shown.length > 1 ? (
        <View style={styles.pagination} pointerEvents="none">
          {shown.map((item, index) => (
            <View
              key={item.id}
              style={[styles.dot, index === activeIndex ? styles.dotActive : styles.dotIdle]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function HeroSlide({
  item,
  width,
  height,
  active,
}: {
  item: FeaturedItem;
  width: number;
  height: number;
  active: boolean;
}) {
  const { t } = useLanguage();
  // Remount-free artwork: the fade transition stays subtle; the gradient
  // and text sit above the image, never in a card container.
  return (
    <View style={{ width, height }}>
      <PosterArt
        id={item.id}
        title={item.title}
        palette={item.palette}
        motif={item.motif}
        landscape
        imageUrl={item.backdropUrl}
        fallbackImageUrl={item.rawBackdropUrl ?? item.rawPosterUrl}
      />
      {/* Transparent-to-dark gradient overlay (SVG, same monochrome system). */}
      <Svg
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={`hero-${item.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000000" stopOpacity="0.25" />
            <Stop offset="0.45" stopColor="#000000" stopOpacity="0.05" />
            <Stop offset="1" stopColor="#000000" stopOpacity="0.88" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill={`url(#hero-${item.id})`} />
      </Svg>
      <View style={styles.slideBody}>
        <Text style={[styles.typeLabel, !active && styles.slideIdle]} numberOfLines={1}>
          {item.type === 'movie' ? t('movie') : t('tvShow')}
        </Text>
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>
        {item.year ? <Text style={styles.meta}>{item.year}</Text> : null}
        {item.description ? (
          <Text style={styles.overview} numberOfLines={3}>
            {item.description}
          </Text>
        ) : null}
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={t('viewDetailsFor', { title: item.title })}
          onPress={() => router.push(`/${item.type === 'movie' ? 'movie' : 'tv'}/${item.id}`)}
          style={({ pressed }) => [styles.detailsButton, pressed && styles.pressed]}>
          <Text style={styles.detailsText}>{t('viewDetails')}</Text>
        </FocusPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    backgroundColor: colors.background,
  },
  tvWrap: {
    // TV keeps the same full-bleed hero; focus navigation reaches the
    // details button inside each slide.
  },
  pagination: {
    position: 'absolute',
    bottom: spacing.md + 4,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    backgroundColor: colors.textPrimary,
  },
  dotIdle: {
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  slideBody: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.lg,
    right: spacing.lg,
    gap: 4,
  },
  typeLabel: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.textSecondary,
    letterSpacing: 0.5,
  },
  slideIdle: {
    opacity: 0.8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  meta: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  overview: {
    fontSize: typography.body,
    lineHeight: 20,
    color: colors.textSecondary,
    marginTop: 2,
  },
  detailsButton: {
    alignSelf: 'flex-start',
    minHeight: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: 999,
    backgroundColor: colors.accentText,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  detailsText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.onAccent,
  },
  pressed: {
    opacity: 0.65,
  },
});
