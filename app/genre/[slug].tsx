import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GenreResultsScreen } from '@/components/library/GenreResultsScreen';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import type { ContentTypeFilter } from '@/components/library/ContentTypeSelector';
import { useCatalogue } from '@/data/catalogue';
import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, spacing, typography } from '@/theme/tokens';

export default function GenreRoute() {
  const { slug, type } = useLocalSearchParams<{ slug: string; type?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, isRTL } = useLanguage();
  const { getGenreBySlug, loading } = useCatalogue();
  const genre = getGenreBySlug(slug ?? '');

  if (!genre && loading) {
    return <View style={styles.empty} />;
  }

  if (!genre) {
    return (
      <View style={[styles.empty, { paddingTop: insets.top + spacing.xxl }]}>
        <Text style={styles.emptyTitle}>{t('genreNotFound')}</Text>
        <Text style={styles.emptyText}>{t('genreNotFoundText')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('backToLibrary')}
          onPress={() => router.back()}
          style={styles.backButton}>
          <View style={styles.backRow}>
            {isRTL ? (
              <ChevronRightIcon color={colors.textSecondary} size={16} />
            ) : (
              <ChevronLeftIcon color={colors.textSecondary} size={16} />
            )}
            <Text style={styles.backText}>{t('libraryBack')}</Text>
          </View>
        </Pressable>
      </View>
    );
  }

  const initialType: ContentTypeFilter = type === 'movie' || type === 'tv' ? type : 'all';
  return <GenreResultsScreen genre={genre} initialType={initialType} />;
}

const styles = StyleSheet.create({
  empty: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  emptyTitle: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptyText: {
    fontSize: typography.body,
    color: colors.textSecondary,
  },
  backButton: {
    minHeight: 44,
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
});
