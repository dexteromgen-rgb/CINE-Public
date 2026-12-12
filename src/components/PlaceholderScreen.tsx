import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, navigation, radii, spacing, typography } from '@/theme/tokens';

/**
 * Phase 01 test surface only. Abstract colour blocks let the glass bar be
 * judged over real scrolling content; no catalogue data lives here.
 */
const BLOCK_COLORS = ['#E8B4A0', '#A8C3A0', '#9FB6CC', '#D9C58F', '#C4A8C9', '#A0C9C4'];

type Props = {
  title: string;
  subtitle: string;
  children?: ReactNode;
};

export function PlaceholderScreen({ title, subtitle, children }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.xl,
          paddingBottom: navigation.contentBottomClearance + insets.bottom,
        },
      ]}
      keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      {children}
      <View style={styles.grid}>
        {BLOCK_COLORS.map((color, index) => (
          <View key={color} style={[styles.block, { backgroundColor: color }]}>
            <Text style={styles.blockLabel}>Placeholder {index + 1}</Text>
          </View>
        ))}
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
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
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
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  block: {
    width: '47%',
    aspectRatio: 2 / 3,
    borderRadius: radii.md,
    justifyContent: 'flex-end',
    padding: spacing.md,
  },
  blockLabel: {
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
    opacity: 0.65,
  },
});
