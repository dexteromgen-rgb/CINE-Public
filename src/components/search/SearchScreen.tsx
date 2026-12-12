import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCatalogue } from '@/data/catalogue';
import type { MediaItem } from '@/data/homeMock';
import { CloseIcon, StarIcon } from '@/components/icons';
import { useLanguage } from '@/i18n/LanguageProvider';
import { FocusPressable } from '@/components/FocusPressable';
import { useResponsive } from '@/theme/responsive';
import { colors, radii, spacing, typography } from '@/theme/tokens';

import { PosterArt } from '@/components/home/PosterArt';
import { GlassSurface } from '@/components/navigation/GlassSurface';
import { TabIcon } from '@/components/navigation/TabIcon';

export function SearchScreen() {
  const { t, isRTL } = useLanguage();
  const { searchTitles, loading } = useCatalogue();
  const insets = useSafeAreaInsets();
  const { availableWidth, contentMaxWidth, posterColumns, bottomClearance } = useResponsive();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [query, setQuery] = useState('');
  const [recents, setRecents] = useState<string[]>([]);

  const columns = posterColumns;
  const contentWidth = Math.min(availableWidth, contentMaxWidth);
  const posterWidth = (contentWidth - spacing.lg * 2 - spacing.md * (columns - 1)) / columns;

  const term = query.trim();
  const results = useMemo(() => searchTitles(query), [query, searchTitles]);
  const searching = term.length > 0;

  const remember = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    setRecents((current) => [clean, ...current.filter((entry) => entry !== clean)].slice(0, 8));
  };

  const clear = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  return (
    <FlatList
      key={columns}
      data={searching ? results : []}
      numColumns={columns}
      keyExtractor={(item) => item.id}
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { maxWidth: contentMaxWidth },
        {
          paddingTop: insets.top + spacing.lg,
          paddingBottom: bottomClearance + insets.bottom,
        },
      ]}
      columnWrapperStyle={styles.columnRow}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>{t('searchTitle')}</Text>
          <GlassSurface variant="control" style={styles.searchBox}>
            <TabIcon route="search" color={colors.textTertiary} focused={false} />
            <TextInput
              ref={inputRef}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => remember(query)}
              placeholder={t('searchPlaceholder')}
              placeholderTextColor={colors.textTertiary}
              accessibilityLabel={t('searchPlaceholder')}
              returnKeyType="search"
              autoCorrect={false}
              style={[styles.searchInput, { textAlign: isRTL ? 'right' : 'left' }]}
            />
            {query.length > 0 && (
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('clearSearch')}
                onPress={clear}
                hitSlop={8}
                style={styles.clearButton}>
                <CloseIcon color={colors.textSecondary} size={18} />
              </FocusPressable>
            )}
          </GlassSurface>
          {searching && results.length > 0 && (
            <Text style={styles.resultCount}>
              {results.length === 1 ? t('resultOne') : t('resultsCount', { count: results.length })}
            </Text>
          )}
        </View>
      }
      ListEmptyComponent={
        searching ? (
          loading ? (
            <View style={styles.state}>
              <ActivityIndicator size="small" color={colors.textSecondary} />
            </View>
          ) : (
            <View style={styles.state}>
              <Text style={styles.stateTitle}>{t('noResultsFor', { term })}</Text>
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('clearSearch')}
                onPress={clear}
                style={({ pressed }) => [styles.stateButton, pressed && styles.pressed]}>
                <Text style={styles.stateButtonText}>{t('clearSearchButton')}</Text>
              </FocusPressable>
            </View>
          )
        ) : (
          <View style={styles.state}>
            {recents.length > 0 ? (
              <>
                <View style={styles.recentsHeader}>
                  <Text style={styles.stateTitle}>{t('recentSearches')}</Text>
                  <FocusPressable
                    accessibilityRole="button"
                    accessibilityLabel={t('clearRecents')}
                    onPress={() => setRecents([])}
                    hitSlop={8}>
                    <Text style={styles.clearRecents}>{t('clear')}</Text>
                  </FocusPressable>
                </View>
                <View style={styles.chipRow}>
                  {recents.map((entry) => (
                    <FocusPressable
                      key={entry}
                      accessibilityRole="button"
                      accessibilityLabel={t('searchAgain', { entry })}
                      onPress={() => setQuery(entry)}
                      style={({ pressed }) => [styles.chip, pressed && styles.pressed]}>
                      <Text style={styles.chipText}>{entry}</Text>
                    </FocusPressable>
                  ))}
                </View>
              </>
            ) : null}
          </View>
        )
      }
      renderItem={({ item }) => <SearchResultCard item={item} width={posterWidth} />}
    />
  );
}

function SearchResultCard({ item, width }: { item: MediaItem; width: number }) {
  const { t } = useLanguage();
  return (
    <FocusPressable
      style={{ width }}
      accessibilityRole="button"
      onPress={() => router.push(`/${item.type === 'movie' ? 'movie' : 'tv'}/${item.id}`)}
      accessibilityLabel={`${item.title}, ${item.type === 'movie' ? t('movie') : t('tvShow')}, ${item.year}`}>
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
      <Text numberOfLines={1} style={styles.cardTitle}>
        {item.title}
      </Text>
      <Text style={styles.cardMeta}>
        {item.year} · {item.type === 'movie' ? t('movie') : t('tvShow')}
      </Text>
      {item.rating > 0 ? (
        <View style={styles.cardRating}>
          <StarIcon color={colors.accentText} size={13} filled />
          <Text style={styles.cardRatingText}>{item.rating.toFixed(1)}</Text>
        </View>
      ) : null}
    </FocusPressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    alignSelf: 'center',
    width: '100%',
    gap: spacing.lg,
  },
  columnRow: {
    gap: spacing.md,
  },
  header: {
    gap: spacing.md,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.capsule,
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
  resultCount: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  state: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  stateTitle: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  stateText: {
    fontSize: typography.body,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  stateButton: {
    minHeight: 44,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.capsule,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  stateButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.accentText,
  },
  recentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
  },
  clearRecents: {
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.accentText,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    alignSelf: 'stretch',
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.capsule,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  poster: {
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  cardTitle: {
    marginTop: spacing.sm,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  cardMeta: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cardRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  cardRatingText: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.65,
  },
});
