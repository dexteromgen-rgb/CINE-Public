import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FocusPressable } from '@/components/FocusPressable';
import { useCatalogue } from '@/data/catalogue';
import type { MediaType } from '@/data/homeMock';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useResponsive } from '@/theme/responsive';
import { colors, radii, spacing, typography } from '@/theme/tokens';

import { CollectionsCarousel } from './CollectionCard';
import { FeaturedContent } from './FeaturedContent';
import { HomeHeader } from './HomeHeader';
import { HomeLoadingState } from './HomeStates';
import { MediaCarousel } from './MediaCarousel';
import { SectionHeader } from './SectionHeader';

export function HomeScreen() {
  const { t } = useLanguage();
  const {
    loading,
    catalogueError,
    reloadCatalogue,
    featured,
    latestMovies,
    latestTvShows,
    trendingMovies,
    trendingTvShows,
    topRatedMovies,
    topRatedTvShows,
    collections,
    recentViews,
  } = useCatalogue();
  const insets = useSafeAreaInsets();
  const { posterWidth, collectionWidth, contentMaxWidth, bottomClearance } = useResponsive();
  const [topRatedType, setTopRatedType] = useState<MediaType>('movie');

  const isEmpty = latestMovies.length === 0 && latestTvShows.length === 0;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.lg,
          paddingBottom: bottomClearance + insets.bottom,
        },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={[styles.column, { maxWidth: contentMaxWidth }]}>
        <HomeHeader />

        {loading && isEmpty ? (
          <HomeLoadingState />
        ) : catalogueError && isEmpty ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{catalogueError}</Text>
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('reloadCatalogue')}
              onPress={() => void reloadCatalogue()}
              style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
              <Text style={styles.retryText}>{t('reloadCatalogue')}</Text>
            </FocusPressable>
          </View>
        ) : (
          <>
            {featured ? (
              <View style={styles.section}>
                <FeaturedContent item={featured} />
              </View>
            ) : null}

            {recentViews.length > 0 ? (
              <View style={styles.section}>
                <SectionHeader title={t('recentlyViewed')} />
                <MediaCarousel items={recentViews} posterWidth={posterWidth} />
              </View>
            ) : null}

            <View style={styles.section}>
              <SectionHeader title={t('latestMovies')} onSeeAll={() => router.push('/collection/latest-movies')} />
              <MediaCarousel items={latestMovies} posterWidth={posterWidth} />
            </View>

            <View style={styles.section}>
              <SectionHeader title={t('latestTv')} onSeeAll={() => router.push('/collection/latest-tv')} />
              <MediaCarousel items={latestTvShows} posterWidth={posterWidth} />
            </View>

            <View style={styles.section}>
              <SectionHeader title={t('trendingMovies')} onSeeAll={() => router.push('/collection/trending-movies')} />
              <MediaCarousel items={trendingMovies} posterWidth={posterWidth} />
            </View>

            <View style={styles.section}>
              <SectionHeader title={t('trendingTv')} onSeeAll={() => router.push('/collection/trending-tv')} />
              <MediaCarousel items={trendingTvShows} posterWidth={posterWidth} />
            </View>

            {collections.length > 0 ? (
              <View style={styles.section}>
                <SectionHeader title={t('collections')} onSeeAll={() => router.push('/library')} />
                <CollectionsCarousel items={collections} cardWidth={collectionWidth} />
              </View>
            ) : null}

            <View style={styles.section}>
              <View style={styles.topRatedHeader}>
                <SectionHeader
                  title={t('topRated')}
                  onSeeAll={() =>
                    router.push(
                      topRatedType === 'movie' ? '/collection/top-rated-movies' : '/collection/top-rated-tv',
                    )
                  }
                />
              </View>
              <View style={styles.selector}>
                {(['movie', 'tv'] as MediaType[]).map((type) => {
                  const selected = topRatedType === type;
                  return (
                    <FocusPressable
                      key={type}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setTopRatedType(type)}
                      style={[styles.selectorItem, selected && styles.selectorItemSelected]}>
                      <Text style={[styles.selectorText, selected && styles.selectorTextSelected]}>
                        {type === 'movie' ? t('movies') : t('tvShows')}
                      </Text>
                    </FocusPressable>
                  );
                })}
              </View>
              <MediaCarousel
                items={topRatedType === 'movie' ? topRatedMovies : topRatedTvShows}
                posterWidth={posterWidth}
              />
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    alignItems: 'center',
  },
  column: {
    width: '100%',
    gap: spacing.xxl,
  },
  section: {},
  topRatedHeader: {
    marginBottom: -spacing.sm,
  },
  selector: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    marginStart: spacing.lg,
    marginBottom: spacing.md,
    padding: 4,
    borderRadius: radii.capsule,
    backgroundColor: colors.surface,
  },
  selectorItem: {
    minHeight: 36,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.capsule,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorItemSelected: {
    backgroundColor: colors.surfaceElevated,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  selectorText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  selectorTextSelected: {
    color: colors.textPrimary,
  },
  errorBox: {
    marginHorizontal: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    gap: spacing.md,
  },
  errorText: {
    fontSize: typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 44,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.capsule,
    backgroundColor: colors.accentText,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.onAccent,
  },
  pressed: {
    opacity: 0.65,
  },
});
