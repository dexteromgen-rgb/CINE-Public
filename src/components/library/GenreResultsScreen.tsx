import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDismissOnBack, useSwipeDownDismiss } from '@/components/dismiss/usePanelDismiss';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { useCatalogue } from '@/data/catalogue';
import type { Genre } from '@/data/libraryMock';
import { useLanguage } from '@/i18n/LanguageProvider';
import type { TranslationKey } from '@/i18n/translations';
import { FocusPressable } from '@/components/FocusPressable';
import { useResponsive } from '@/theme/responsive';
import { colors, radii, spacing, typography } from '@/theme/tokens';

import { MediaPoster } from '@/components/home/MediaCarousel';
import { GlassSurface } from '@/components/navigation/GlassSurface';
import { ContentTypeSelector, type ContentTypeFilter } from './ContentTypeSelector';

type SortKey = 'popularity' | 'rating' | 'release';

type Filters = {
  sort: SortKey;
  minRating: number;
  decade: number | null;
};

const DEFAULT_FILTERS: Filters = { sort: 'popularity', minRating: 0, decade: null };

const SORT_OPTIONS: { value: SortKey; labelKey: TranslationKey }[] = [
  { value: 'popularity', labelKey: 'sortPopularity' },
  { value: 'rating', labelKey: 'sortRating' },
  { value: 'release', labelKey: 'sortRelease' },
];

type Props = {
  genre: Genre;
  initialType: ContentTypeFilter;
};

export function GenreResultsScreen({ genre, initialType }: Props) {
  const { t, isRTL, genreName } = useLanguage();
  const { getGenreTitles } = useCatalogue();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { availableWidth, contentMaxWidth, posterColumns } = useResponsive({ inTabs: false });
  const [contentType, setContentType] = useState<ContentTypeFilter>(initialType);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [draft, setDraft] = useState<Filters>(DEFAULT_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Dismissal without an X: outside tap, Back, Escape, swipe down on the handle.
  const dismissSheet = useCallback(() => setSheetOpen(false), []);
  useDismissOnBack(sheetOpen, dismissSheet);
  const { dragY, panHandlers } = useSwipeDownDismiss(dismissSheet);

  const columns = posterColumns;
  const contentWidth = Math.min(availableWidth, contentMaxWidth);
  const posterWidth = (contentWidth - spacing.lg * 2 - spacing.md * (columns - 1)) / columns;

  const activeFilterCount =
    (filters.sort !== 'popularity' ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.decade !== null ? 1 : 0);

  const titles = useMemo(() => {
    const all = getGenreTitles(genre);
    const filtered = all.filter(
      (title) =>
        (contentType === 'all' || title.type === contentType) &&
        title.rating >= filters.minRating &&
        (filters.decade === null || Math.floor(title.year / 10) * 10 === filters.decade),
    );
    return [...filtered].sort((a, b) => {
      if (filters.sort === 'rating') return b.rating - a.rating;
      if (filters.sort === 'release') return b.year - a.year;
      return b.popularity - a.popularity;
    });
  }, [genre, contentType, filters, getGenreTitles]);

  const openSheet = () => {
    setDraft(filters);
    setSheetOpen(true);
  };

  return (
    <View style={styles.screen}>
      <FlatList
        key={columns}
        data={titles}
        numColumns={columns}
        keyExtractor={(title) => title.id}
        contentContainerStyle={[
          styles.content,
          { maxWidth: contentMaxWidth },
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        columnWrapperStyle={styles.columnRow}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('backToLibrary')}
              onPress={() => router.back()}
              hitSlop={8}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
              <View style={styles.backRow}>
                {isRTL ? (
                  <ChevronRightIcon color={colors.accentText} size={18} />
                ) : (
                  <ChevronLeftIcon color={colors.accentText} size={18} />
                )}
                <Text style={styles.backText}>{t('libraryBack')}</Text>
              </View>
            </FocusPressable>
            <Text style={styles.title}>{genreName(genre.name)}</Text>
            <View style={styles.controls}>
              <ContentTypeSelector value={contentType} onChange={setContentType} />
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={
                  activeFilterCount > 0
                    ? t('filtersActive', { count: activeFilterCount })
                    : t('filtersAndSorting')
                }
                onPress={openSheet}
                style={({ pressed }) => [styles.filterButton, pressed && styles.pressed]}>
                <Text style={styles.filterText}>
                  {t('filter')}{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ''}
                </Text>
              </FocusPressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{t('noTitlesMatch')}</Text>
            <Text style={styles.emptyText}>{t('loosenFilters', { genre: genreName(genre.name) })}</Text>
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('resetFilters')}
              onPress={() => setFilters(DEFAULT_FILTERS)}
              style={({ pressed }) => [styles.emptyButton, pressed && styles.pressed]}>
              <Text style={styles.emptyButtonText}>{t('resetFilters')}</Text>
            </FocusPressable>
          </View>
        }
        renderItem={({ item }) => <MediaPoster item={item} width={posterWidth} />}
      />

      <Modal visible={sheetOpen} transparent animationType="slide" onRequestClose={() => setSheetOpen(false)}>
        <Pressable accessible={false} style={styles.sheetBackdrop} onPress={dismissSheet} />
        <GlassSurface
          variant="sheet"
          style={{
            ...styles.sheet,
            paddingBottom: insets.bottom + spacing.lg,
            transform: [{ translateY: dragY }],
          }}>
          <View {...panHandlers}>
            <View style={styles.sheetHandleWrap}>
              <View style={styles.sheetHandle} />
            </View>
          </View>
          <Text style={styles.sheetTitle}>{t('filterAndSort')}</Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.sheetLabel}>{t('sortBy')}</Text>
            <View style={styles.chipRow}>
              {SORT_OPTIONS.map((option) => (
                <FilterChip
                  key={option.value}
                  label={t(option.labelKey)}
                  selected={draft.sort === option.value}
                  onPress={() => setDraft({ ...draft, sort: option.value })}
                />
              ))}
            </View>
            <Text style={styles.sheetLabel}>{t('minimumRating')}</Text>
            <View style={styles.chipRow}>
              {[0, 7, 8].map((value) => (
                <FilterChip
                  key={value}
                  label={value === 0 ? t('any') : `${value}.0+`}
                  selected={draft.minRating === value}
                  onPress={() => setDraft({ ...draft, minRating: value })}
                />
              ))}
            </View>
            <Text style={styles.sheetLabel}>{t('decade')}</Text>
            <View style={styles.chipRow}>
              <FilterChip
                label={t('any')}
                selected={draft.decade === null}
                onPress={() => setDraft({ ...draft, decade: null })}
              />
              {[2020, 2010].map((value) => (
                <FilterChip
                  key={value}
                  label={`${value}s`}
                  selected={draft.decade === value}
                  onPress={() => setDraft({ ...draft, decade: value })}
                />
              ))}
            </View>
          </ScrollView>
          <View style={styles.sheetActions}>
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('resetFilters')}
              onPress={() => setDraft(DEFAULT_FILTERS)}
              style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}>
              <Text style={styles.resetText}>{t('reset')}</Text>
            </FocusPressable>
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('applyFilters')}
              onPress={() => {
                setFilters(draft);
                setSheetOpen(false);
              }}
              style={({ pressed }) => [styles.applyButton, pressed && styles.pressed]}>
              <Text style={styles.applyText}>{t('applyFilters')}</Text>
            </FocusPressable>
          </View>
        </GlassSurface>
      </Modal>
    </View>
  );
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <FocusPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}>
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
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
  backButton: {
    alignSelf: 'flex-start',
    minHeight: 36,
    justifyContent: 'center',
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.accentText,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.body,
    lineHeight: 22,
    color: colors.textSecondary,
    marginTop: -spacing.sm,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  filterButton: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.capsule,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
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
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
    maxHeight: '80%',
  },
  sheetHandleWrap: {
    paddingVertical: spacing.sm,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: radii.capsule,
    backgroundColor: colors.border,
  },
  sheetTitle: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sheetLabel: {
    fontSize: typography.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.capsule,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: colors.accentText,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  chipTextSelected: {
    color: colors.onAccent,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  resetButton: {
    minHeight: 48,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.capsule,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  applyButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.capsule,
    backgroundColor: colors.accentText,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.onAccent,
  },
  pressed: {
    opacity: 0.65,
  },
});
