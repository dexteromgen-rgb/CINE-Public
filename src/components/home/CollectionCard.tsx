import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { FocusPressable } from '@/components/FocusPressable';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import type { Collection } from '@/data/homeMock';
import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, radii, spacing, typography } from '@/theme/tokens';

import { HomeEmptyState } from './HomeStates';
import { PosterArt } from './PosterArt';

export function CollectionsCarousel({
  items,
  cardWidth,
}: {
  items: Collection[];
  cardWidth: number;
}) {
  const { t } = useLanguage();
  if (items.length === 0) {
    return <HomeEmptyState message={t('noCollections')} />;
  }
  return (
    <FlatList
      horizontal
      data={items}
      keyExtractor={(item) => item.id}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      renderItem={({ item }) => <CollectionCard item={item} width={cardWidth} />}
    />
  );
}

function CollectionCard({ item, width }: { item: Collection; width: number }) {
  const { t, isRTL } = useLanguage();
  const slug = item.slug;
  return (
    <FocusPressable
      hoverLift={Boolean(slug)}
      accessibilityRole={slug ? 'button' : undefined}
      accessibilityLabel={item.name}
      disabled={!slug}
      onPress={
        slug
          ? () => router.push({ pathname: '/genre/[slug]', params: { slug } })
          : undefined
      }
      style={[styles.card, { width }]}>
      <View style={styles.art}>
        <PosterArt
          id={item.id}
          title={item.name}
          palette={item.palette}
          motif={item.motif}
          landscape
          imageUrl={item.posterUrl}
          fallbackImageUrl={item.rawPosterUrl}
        />
      </View>
      <View style={styles.body}>
        <Text numberOfLines={1} style={styles.name}>
          {item.name}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta}>
            {t('titlesCount', { count: item.titleCount })} · {t('exploreCollection')}
          </Text>
          {isRTL ? (
            <ChevronLeftIcon color={colors.textSecondary} size={14} />
          ) : (
            <ChevronRightIcon color={colors.textSecondary} size={14} />
          )}
        </View>
      </View>
    </FocusPressable>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  card: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  art: {
    aspectRatio: 16 / 9,
  },
  body: {
    padding: spacing.lg,
    gap: 4,
  },
  name: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  description: {
    fontSize: typography.caption,
    lineHeight: 18,
    color: colors.textSecondary,
    minHeight: 36,
  },
  meta: {
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.accentText,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
});
