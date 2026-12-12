import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FocusPressable } from '@/components/FocusPressable';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { MediaPoster } from '@/components/home/MediaCarousel';
import {
  sortTitles,
  type CollectionSort,
  type CollectionSpec,
} from '@/data/collections';
import { useCatalogue } from '@/data/catalogue';
import type { MediaItem } from '@/data/homeMock';
import { useLanguage } from '@/i18n/LanguageProvider';
import type { TranslationKey } from '@/i18n/translations';
import { useResponsive } from '@/theme/responsive';
import { colors, radii, spacing, typography } from '@/theme/tokens';

/**
 * Shared View All page (2026-12-12). One component serves every collection in
 * `src/data/collections.ts`; only the spec changes (title, media type, base
 * order). It reads the complete list from the catalogue provider and pages it
 * on the client, because the StarNet API returns the whole list in one call
 * and offers no server side paging.
 */

/** Items revealed per client side page. */
const PAGE_SIZE = 36;

const SORT_OPTIONS: { value: CollectionSort; labelKey: TranslationKey }[] = [
  { value: 'popularity', labelKey: 'sortPopularity' },
  { value: 'rating', labelKey: 'sortRating' },
  { value: 'release', labelKey: 'sortRelease' },
];

export function CollectionScreen({ spec }: { spec: CollectionSpec }) {
  const { t, isRTL } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getCollectionTitles, loading, catalogueError, reloadCatalogue } = useCatalogue();
  const { availableWidth, contentMaxWidth, posterColumns } = useResponsive({ inTabs: false });

  const [sort, setSort] = useState<CollectionSort>(spec.defaultSort);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const all = useMemo<MediaItem[]>(() => {
    const items = getCollectionTitles(spec.key);
    return sortTitles(items, sort);
  }, [getCollectionTitles, spec.key, sort]);

  const changeSort = useCallback((next: CollectionSort) => {
    setSort(next);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const visible = useMemo(() => all.slice(0, visibleCount), [all, visibleCount]);
  const hasMore = visibleCount < all.length;

  const loadMore = useCallback(() => {
    if (!hasMore) return;
    setVisibleCount((count) => Math.min(count + PAGE_SIZE, all.length));
  }, [hasMore, all.length]);

  const columns = posterColumns;
  const contentWidth = Math.min(availableWidth, contentMaxWidth);
  const posterWidth = (contentWidth - spacing.lg * 2 - spacing.md * (columns - 1)) / columns;

  const title = t(spec.titleKey);
  const showError = Boolean(catalogueError) && all.length === 0;
  const showLoading = loading && all.length === 0;

  return (
    <View style={styles.screen}>
      <FlatList
        key={columns}
        data={showLoading || showError ? [] : visible}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.content,
          { maxWidth: contentMaxWidth },
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        columnWrapperStyle={styles.columnRow}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        ListHeaderComponent={
          <View style={styles.header}>
            <FocusPressable
              accessibilityRole="button"
              accessibilityLabel={t('goBack')}
              onPress={() => {
                if (router.canGoBack()) router.back();
                else router.replace('/');
              }}
              hitSlop={8}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
              <View style={styles.backRow}>
                {isRTL ? (
                  <ChevronRightIcon color={colors.accentText} size={18} />
                ) : (
                  <ChevronLeftIcon color={colors.accentText} size={18} />
                )}
                <Text style={styles.backText}>{t('back')}</Text>
              </View>
            </FocusPressable>
            <Text style={styles.title}>{title}</Text>
            {all.length > 0 ? (
              <Text style={styles.count}>{t('titlesCount', { count: all.length })}</Text>
            ) : null}
            <View style={styles.sortRow}>
              {SORT_OPTIONS.filter((option) => spec.sortable.includes(option.value)).map(
                (option) => {
                  const selected = sort === option.value;
                  return (
                    <FocusPressable
                      key={option.value}
                      accessibilityRole="button"
                      accessibilityLabel={t(option.labelKey)}
                      accessibilityState={{ selected }}
                      onPress={() => changeSort(option.value)}
                      style={[styles.sortChip, selected && styles.sortChipSelected]}>
                      <Text style={[styles.sortText, selected && styles.sortTextSelected]}>
                        {t(option.labelKey)}
                      </Text>
                    </FocusPressable>
                  );
                },
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          showLoading ? (
            <View style={styles.state}>
              <ActivityIndicator color={colors.textSecondary} />
            </View>
          ) : showError ? (
            <View style={styles.state}>
              <Text style={styles.stateText}>{catalogueError}</Text>
              <FocusPressable
                accessibilityRole="button"
                accessibilityLabel={t('reloadCatalogue')}
                onPress={() => void reloadCatalogue()}
                style={({ pressed }) => [styles.stateButton, pressed && styles.pressed]}>
                <Text style={styles.stateButtonText}>{t('reloadCatalogue')}</Text>
              </FocusPressable>
            </View>
          ) : (
            <View style={styles.state}>
              <Text style={styles.stateText}>{t('nothingHere')}</Text>
            </View>
          )
        }
        ListFooterComponent={
          all.length > 0 ? (
            <View style={styles.footer}>
              {hasMore ? (
                <ActivityIndicator color={colors.textSecondary} />
              ) : all.length > PAGE_SIZE ? (
                <Text style={styles.footerText}>{t('endOfCollection')}</Text>
              ) : null}
            </View>
          ) : undefined
        }
        renderItem={({ item }) => <MediaPoster item={item} width={posterWidth} />}
      />
    </View>
  );
}

export function CollectionNotFound() {
  const { t, isRTL } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, styles.state, { paddingTop: insets.top + spacing.xxl }]}>
      <Text style={styles.stateTitle}>{t('collectionNotFound')}</Text>
      <FocusPressable
        accessibilityRole="button"
        accessibilityLabel={t('goBack')}
        onPress={() => router.replace('/')}
        style={({ pressed }) => [styles.stateButton, pressed && styles.pressed]}>
        <View style={styles.backRow}>
          {isRTL ? (
            <ChevronRightIcon color={colors.onAccent} size={18} />
          ) : (
            <ChevronLeftIcon color={colors.onAccent} size={18} />
          )}
          <Text style={styles.stateButtonText}>{t('tabHome')}</Text>
        </View>
      </FocusPressable>
    </View>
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
    gap: spacing.sm,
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
  count: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    marginTop: -spacing.xs,
  },
  sortRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  sortChip: {
    minHeight: 36,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.capsule,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  sortChipSelected: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.subtleHighlight,
  },
  sortText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  sortTextSelected: {
    color: colors.textPrimary,
  },
  state: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  stateTitle: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  stateText: {
    fontSize: typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  stateButton: {
    minHeight: 44,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.capsule,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  footer: {
    alignItems: 'center',
    paddingTop: spacing.lg,
    minHeight: 32,
  },
  footerText: {
    fontSize: typography.caption,
    color: colors.textTertiary,
  },
  pressed: {
    opacity: 0.6,
  },
});
