import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCatalogue } from '@/data/catalogue';
import type { Genre } from '@/data/libraryMock';
import type { MediaType } from '@/data/homeMock';
import { CloseIcon } from '@/components/icons';
import { useLanguage } from '@/i18n/LanguageProvider';
import { FocusPressable } from '@/components/FocusPressable';
import { useResponsive } from '@/theme/responsive';
import { colors, radii, spacing, typography } from '@/theme/tokens';

import { PosterArt } from '@/components/home/PosterArt';
import { GlassSurface } from '@/components/navigation/GlassSurface';
import { ContentTypeSelector, type ContentTypeFilter } from './ContentTypeSelector';

export function LibraryScreen() {
  const { t, isRTL, genreName } = useLanguage();
  const { genres: liveGenres } = useCatalogue();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { availableWidth, contentMaxWidth, genreColumns, bottomClearance } = useResponsive();
  const [query, setQuery] = useState('');
  const [contentType, setContentType] = useState<ContentTypeFilter>('all');

  const columns = genreColumns;
  const contentWidth = Math.min(availableWidth, contentMaxWidth);
  const cardWidth = (contentWidth - spacing.lg * 2 - spacing.md * (columns - 1)) / columns;

  const genres = useMemo(() => {
    const byType = liveGenres.filter((genre) => {
      if (contentType === 'movie') return (genre.vodCategoryIds?.length ?? 0) > 0;
      if (contentType === 'tv') return (genre.seriesCategoryIds?.length ?? 0) > 0;
      return true;
    });
    const term = query.trim().toLowerCase();
    if (!term) return byType;
    return byType.filter(
      (genre) =>
        genre.name.toLowerCase().includes(term) ||
        genreName(genre.name).toLowerCase().includes(term),
    );
  }, [liveGenres, contentType, query, genreName]);

  const openGenre = (genre: Genre) => {
    router.push({
      pathname: '/genre/[slug]',
      params: { slug: genre.slug, type: contentType },
    });
  };

  return (
    <FlatList
      key={columns}
      data={genres}
      numColumns={columns}
      keyExtractor={(genre) => genre.slug}
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { maxWidth: contentMaxWidth },
        {
          paddingTop: insets.top + spacing.lg,
          paddingBottom: bottomClearance + insets.bottom,
        },
      ]}
      columnWrapperStyle={columns > 1 ? styles.columnRow : undefined}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>{t('libraryTitle')}</Text>
          <GlassSurface variant="control" style={styles.searchBox}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('searchGenres')}
              placeholderTextColor={colors.textTertiary}
              accessibilityLabel={t('searchGenres')}
              returnKeyType="search"
              style={[styles.searchInput, { textAlign: isRTL ? 'right' : 'left' }]}
            />
            {query.length > 0 && (
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('clearGenreSearch')}
                onPress={() => setQuery('')}
                hitSlop={8}
                style={styles.clearButton}>
                <CloseIcon color={colors.textSecondary} size={18} />
              </FocusPressable>
            )}
          </GlassSurface>
          <ContentTypeSelector value={contentType} onChange={setContentType} />
        </View>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{t('noGenresMatch', { query })}</Text>
          <Text style={styles.emptyText}>{t('noGenresHint')}</Text>
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('clearSearch')}
            onPress={() => setQuery('')}
            style={({ pressed }) => [styles.emptyButton, pressed && styles.pressed]}>
            <Text style={styles.emptyButtonText}>{t('clearSearchButton')}</Text>
          </FocusPressable>
        </View>
      }
      renderItem={({ item }) => (
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={t('browseGenre', { genre: genreName(item.name) })}
          onPress={() => openGenre(item)}
          style={({ pressed }) => [{ width: cardWidth }, pressed && styles.pressed]}>
          <View style={styles.card}>
            <View style={styles.art}>
              <PosterArt
                id={item.slug}
                title={item.name}
                palette={item.palette}
                motif={item.motif}
                landscape
                imageUrl={item.posterUrl}
                fallbackImageUrl={item.rawPosterUrl}
              />
            </View>
            <View style={styles.cardBody}>
              <Text numberOfLines={1} style={styles.genreName}>
                {genreName(item.name)}
              </Text>
              <Text numberOfLines={1} style={styles.genreMeta}>
                {contentType === 'all'
                  ? t('moviesAndTv')
                  : contentType === 'movie'
                    ? t('movies')
                    : t('tvShows')}
              </Text>
            </View>
          </View>
        </FocusPressable>
      )}
    />
  );
}

export type { MediaType };

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    alignSelf: 'center',
    width: '100%',
    gap: spacing.md,
  },
  columnRow: {
    gap: spacing.md,
  },
  header: {
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.body,
    color: colors.textSecondary,
    marginTop: -spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.capsule,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  searchIcon: {
    fontSize: 20,
    color: colors.textTertiary,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.body,
    color: colors.textPrimary,
    outlineStyle: 'none',
  } as never,
  clearButton: {
    width: 28,
    height: 28,
    borderRadius: radii.capsule,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  art: {
    aspectRatio: 16 / 10,
  },
  cardBody: {
    padding: spacing.md,
    gap: 2,
  },
  genreName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  genreMeta: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xxl,
  },
  emptyTitle: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emptyButton: {
    minHeight: 44,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.capsule,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  emptyButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.accentText,
  },
  pressed: {
    opacity: 0.65,
  },
});
