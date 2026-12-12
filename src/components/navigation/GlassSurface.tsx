import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { type ReactNode } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { FocusPressable } from '@/components/FocusPressable';
import { colors, glass, radii } from '@/theme/tokens';

/** bar = floating, control = interactive, sheet = overlay, subtle = quiet. */
export type GlassVariant = 'bar' | 'control' | 'sheet' | 'subtle' | 'standard' | 'premium';

const LEVEL = {
  bar: glass.levels.floating,
  control: glass.materials.standard,
  sheet: glass.materials.premium,
  subtle: glass.materials.subtle,
  standard: glass.materials.standard,
  premium: glass.materials.premium,
} as const;

type GlassLevel = (typeof LEVEL)[GlassVariant];

type Props = {
  style?: ViewStyle;
  variant?: GlassVariant;
  children: ReactNode;
};

/**
 * The one CINE glass material, in levels by role, chosen per platform:
 * - iOS 26+: native Liquid Glass through expo-glass-effect, left alone
 *   without imitation layers on top.
 * - Web: CSS backdrop-filter over a translucent surface.
 * - Android and older iOS: a translucent fallback over expo-blur's tint.
 *   Android sampled blur is off on purpose: blurring a target view that
 *   contains the blur view itself makes the render tree recurse and the
 *   app crashes with a stack overflow (SIGSEGV in RenderThread).
 * Non-native surfaces get a faint top sheen and an inset top highlight so
 * the material has depth instead of reading as a flat grey box.
 */
export function GlassSurface({ style, variant = 'bar', children }: Props) {
  const level = LEVEL[variant];

  if (Platform.OS === 'ios' && isLiquidGlassAvailable()) {
    return (
      <GlassView
        glassEffectStyle="regular"
        colorScheme="dark"
        tintColor={level.tint}
        isInteractive={variant !== 'sheet' && variant !== 'premium'}
        style={[styles.base, { borderColor: level.border }, style]}>
        {children}
      </GlassView>
    );
  }

  if (Platform.OS === 'web') {
    return (
      <View
        style={[
          styles.base,
          {
            borderColor: level.border,
            backgroundColor: level.tint,
            backdropFilter: `blur(${level.webBlurPx}px) saturate(${level.webSaturatePercent}%)`,
            WebkitBackdropFilter: `blur(${level.webBlurPx}px) saturate(${level.webSaturatePercent}%)`,
            boxShadow: `inset 0 1px 0 rgba(255,255,255,${level.highlightOpacity * 0.35}), inset 0 -1px 0 rgba(0,0,0,0.35), 0 ${level.shadowOffsetY}px ${level.shadowRadius}px rgba(0,0,0,${level.shadowOpacity})`,
          } as ViewStyle,
          style,
        ]}>
        <GlassSheen level={level} />
        {children}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.base,
        {
          borderColor: level.border,
          backgroundColor: level.fallback,
          shadowColor: colors.shadow,
          shadowOffset: { width: 0, height: level.shadowOffsetY },
          shadowOpacity: level.shadowOpacity,
          shadowRadius: level.shadowRadius,
          elevation: Math.round(level.shadowOffsetY * 0.8),
        },
        style,
      ]}>
      <BlurView
        intensity={Platform.OS === 'android' ? level.blurAndroid : level.blurIos}
        tint="dark"
        style={StyleSheet.absoluteFill}
      />
      <GlassSheen level={level} />
      {children}
    </View>
  );
}

/** Faint light falling from the top edge, fading out before mid-surface. */
function GlassSheen({ level }: { level: GlassLevel }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="cineGlassSheen" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={level.sheenOpacity} />
            <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0" />
            <Stop offset="1" stopColor="#000000" stopOpacity="0.10" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#cineGlassSheen)" />
      </Svg>
      <View style={[styles.highlight, { opacity: level.highlightOpacity }]} />
    </View>
  );
}

type GlassIconButtonProps = {
  accessibilityLabel: string;
  onPress: () => void;
  children: ReactNode;
};

/** Circular floating glass control, for header shortcuts over content. */
export function GlassIconButton({ accessibilityLabel, onPress, children }: GlassIconButtonProps) {
  return (
    <FocusPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      focusScale={1.08}
      style={({ pressed }) => [styles.iconButtonWrap, pressed && styles.pressed]}>
      <GlassSurface variant="subtle" style={styles.iconButton}>
        {children}
      </GlassSurface>
    </FocusPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.glassHighlight,
    opacity: 0.55,
  },
  iconButtonWrap: {
    borderRadius: radii.capsule,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 3,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radii.capsule,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: glass.pressedOpacity,
  },
});
