import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useCatalogue } from '@/data/catalogue';
import type { FeaturedItem } from '@/data/homeMock';
import { StarIcon } from '@/components/icons';
import { useLanguage } from '@/i18n/LanguageProvider';
import { FocusPressable } from '@/components/FocusPressable';
import { useResponsive } from '@/theme/responsive';
import { colors, radii, spacing, typography } from '@/theme/tokens';

import { PosterArt } from './PosterArt';

export function FeaturedContent({ item }: { item: FeaturedItem }) {
  const { isInWatchlist, toggleWatchlist } = useCatalogue();
  const inWatchlist = isInWatchlist(item);
  const { t, genreName, isRTL } = useLanguage();
  const { isPhone, isTV } = useResponsive();

  return (
    <View style={styles.card}>
      <View style={[styles.art, !isPhone && styles.artWide]}>
        <PosterArt
          id={item.id}
          title={item.title}
          palette={item.palette}
          motif={item.motif}
          landscape
          imageUrl={item.backdropUrl ?? item.posterUrl}
          fallbackImageUrl={item.rawBackdropUrl ?? item.rawPosterUrl}
        />
        <View style={[styles.badge, isRTL ? styles.badgeRtl : styles.badgeLtr]}>
          <Text style={styles.badgeText}>{t('featuredBadge')}</Text>
        </View>
      </View>
      <View style={styles.body}>
        <Text style={[styles.title, (isTV || !isPhone) && styles.titleLarge]}>{item.title}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta}>
            {item.year} · {genreName(item.genre)}
          </Text>
          {item.rating > 0 ? (
            <View style={styles.rating}>
              <StarIcon color={colors.accentText} size={13} filled />
              <Text style={styles.meta}>{item.rating.toFixed(1)}</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.actions}>
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('viewDetailsFor', { title: item.title })}
            onPress={() => router.push(`/${item.type === 'movie' ? 'movie' : 'tv'}/${item.id}`)}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
            <Text style={styles.primaryText}>{t('viewDetails')}</Text>
          </FocusPressable>
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={inWatchlist ? t('removeWatchlist') : t('addWatchlist')}
            accessibilityState={{ selected: inWatchlist }}
            onPress={() => void toggleWatchlist(item)}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
            <Text style={styles.secondaryText}>{inWatchlist ? t('inWatchlist') : t('watchlist')}</Text>
          </FocusPressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.lg,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
  art: {
    aspectRatio: 16 / 9,
  },
  artWide: {
    aspectRatio: 21 / 9,
  },
  titleLarge: {
    fontSize: 30,
  },
  badge: {
    position: 'absolute',
    top: spacing.md,

    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.capsule,
    backgroundColor: 'rgba(8,8,8,0.55)',
  },
  badgeLtr: {
    left: spacing.md,
  },
  badgeRtl: {
    right: spacing.md,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
    textTransform: 'uppercase',
  },
  body: {
    padding: spacing.lg,
    gap: 6,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  meta: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  description: {
    fontSize: typography.body,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  primaryButton: {
    minHeight: 44,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.capsule,
    backgroundColor: colors.accentText,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.onAccent,
  },
  secondaryButton: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.capsule,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.accentText,
  },
  pressed: {
    opacity: 0.65,
  },
});
