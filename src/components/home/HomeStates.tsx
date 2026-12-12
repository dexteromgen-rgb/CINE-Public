import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export function HomeEmptyState({ message }: { message: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
}

/**
 * Cinematic first-paint skeleton. It mirrors the featured card and poster
 * row proportions so the real catalogue lands without layout jumps, and
 * the slow opacity breath is the only motion. Cached content replaces it
 * immediately on later launches.
 */
export function HomeLoadingState() {
  const { t } = useLanguage();
  const [pulse] = useState(() => new Animated.Value(0.42));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.78, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.42, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[styles.loading, { opacity: pulse }]}
      accessibilityLabel={t('loading')}>
      <View style={styles.hero} />
      {[0, 1].map((row) => (
        <View key={row} style={styles.row}>
          <View style={styles.rowHeader} />
          <View style={styles.cards}>
            {[0, 1, 2, 3].map((card) => (
              <View key={card} style={styles.card} />
            ))}
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  empty: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  emptyText: {
    fontSize: typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  loading: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xxl,
  },
  hero: {
    width: '100%',
    aspectRatio: 21 / 9,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  row: {
    gap: spacing.md,
  },
  rowHeader: {
    width: '34%',
    height: 18,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
  },
  cards: {
    flexDirection: 'row',
    gap: spacing.md,
    overflow: 'hidden',
  },
  card: {
    width: 132,
    aspectRatio: 2 / 3,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
});
