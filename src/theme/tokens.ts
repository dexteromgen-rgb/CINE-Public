/**
 * CINE design tokens.
 * Approved identity: Dark Black Monochrome. Layered neutral blacks,
 * off-white text, and a grey accent touch for interaction. No gold,
 * yellow or warm accent anywhere in the interface; poster artwork keeps
 * its own colors because it is content, not identity.
 */
export const colors = {
  background: '#050505',
  backgroundElevated: '#0A0A0A',
  surface: '#141414',
  surfaceElevated: '#1A1A1A',
  surfaceMuted: '#1A1A1A',
  textPrimary: '#F5F5F5',
  textSecondary: '#A3A3A3',
  textTertiary: '#737373',
  accent: '#B8B8B8',
  accentText: '#C9C9C9',
  accentPressed: '#9A9A9A',
  onAccent: '#0A0A0A',
  accentSoft: 'rgba(184, 184, 184, 0.14)',
  error: '#E06B6B',
  success: '#79B88A',
  border: '#262626',
  separator: '#1F1F1F',
  subtleHighlight: '#303030',
  glassTint: 'rgba(26, 26, 26, 0.55)',
  glassFallback: 'rgba(20, 20, 20, 0.84)',
  glassBorder: 'rgba(255, 255, 255, 0.14)',
  glassHighlight: 'rgba(255, 255, 255, 0.35)',
  indicator: 'rgba(255, 255, 255, 0.14)',
  shadow: '#000000',
} as const;

export const glass = {
  pressedOpacity: 0.65,
  webSaturatePercent: 140,
  /** Desktop motion for glass surfaces; all respect reduce-motion. */
  fadeDurationMs: 240,
  sidebarDurationMs: 280,
  /**
   * Material levels by role. Floating surfaces float over posters and
   * need the clearest separation; interactive controls stay lighter;
   * overlays carry text so they are the densest; subtle is for quiet
   * surfaces that should barely disturb what is behind them.
   */
  levels: {
    floating: {
      tint: 'rgba(28, 28, 28, 0.50)',
      fallback: 'rgba(24, 24, 24, 0.86)',
      border: 'rgba(255, 255, 255, 0.16)',
      blurIos: 52,
      blurAndroid: 40,
      webBlurPx: 24,
      sheenOpacity: 0.08,
      highlightOpacity: 0.6,
      shadowOpacity: 0.38,
      shadowRadius: 30,
      shadowOffsetY: 14,
      webSaturatePercent: 150,
    },
    interactive: {
      tint: 'rgba(34, 34, 34, 0.42)',
      fallback: 'rgba(28, 28, 28, 0.80)',
      border: 'rgba(255, 255, 255, 0.14)',
      blurIos: 40,
      blurAndroid: 30,
      webBlurPx: 18,
      sheenOpacity: 0.07,
      highlightOpacity: 0.55,
      shadowOpacity: 0.30,
      shadowRadius: 22,
      shadowOffsetY: 10,
      webSaturatePercent: 145,
    },
    overlay: {
      tint: 'rgba(21, 21, 21, 0.88)',
      fallback: 'rgba(21, 21, 21, 0.96)',
      border: 'rgba(255, 255, 255, 0.12)',
      blurIos: 56,
      blurAndroid: 44,
      webBlurPx: 28,
      sheenOpacity: 0.09,
      highlightOpacity: 0.65,
      shadowOpacity: 0.48,
      shadowRadius: 38,
      shadowOffsetY: 18,
      webSaturatePercent: 155,
    },
    subtle: {
      tint: 'rgba(28, 28, 28, 0.30)',
      fallback: 'rgba(24, 24, 24, 0.70)',
      border: 'rgba(255, 255, 255, 0.10)',
      blurIos: 32,
      blurAndroid: 24,
      webBlurPx: 14,
      sheenOpacity: 0.05,
      highlightOpacity: 0.45,
      shadowOpacity: 0.22,
      shadowRadius: 16,
      shadowOffsetY: 6,
      webSaturatePercent: 135,
    },
  },
  /**
   * The three named desktop materials. Subtle for secondary controls,
   * standard for sidebar/search/toolbars, premium for player settings,
   * dialogs and menus. They alias the role levels above so phone,
   * tablet and TV keep the exact same rendering.
   */
  materials: {
    subtle: {
      tint: 'rgba(28, 28, 28, 0.30)',
      fallback: 'rgba(24, 24, 24, 0.70)',
      border: 'rgba(255, 255, 255, 0.10)',
      blurIos: 32,
      blurAndroid: 24,
      webBlurPx: 14,
      sheenOpacity: 0.05,
      highlightOpacity: 0.45,
      shadowOpacity: 0.22,
      shadowRadius: 16,
      shadowOffsetY: 6,
      webSaturatePercent: 135,
    },
    standard: {
      tint: 'rgba(30, 30, 30, 0.46)',
      fallback: 'rgba(26, 26, 26, 0.84)',
      border: 'rgba(255, 255, 255, 0.15)',
      blurIos: 46,
      blurAndroid: 34,
      webBlurPx: 22,
      sheenOpacity: 0.08,
      highlightOpacity: 0.6,
      shadowOpacity: 0.34,
      shadowRadius: 26,
      shadowOffsetY: 12,
      webSaturatePercent: 150,
    },
    premium: {
      tint: 'rgba(20, 20, 20, 0.82)',
      fallback: 'rgba(20, 20, 20, 0.96)',
      border: 'rgba(255, 255, 255, 0.14)',
      blurIos: 60,
      blurAndroid: 46,
      webBlurPx: 32,
      sheenOpacity: 0.10,
      highlightOpacity: 0.7,
      shadowOpacity: 0.52,
      shadowRadius: 42,
      shadowOffsetY: 20,
      webSaturatePercent: 160,
    },
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 24,
  capsule: 999,
} as const;

export const typography = {
  title: 32,
  heading: 20,
  body: 16,
  caption: 13,
  tabLabel: 11,
} as const;

export const navigation = {
  barHeight: 68,
  barMaxWidth: 460,
  barHorizontalMargin: 16,
  barBottomGap: 12,
  barInnerPadding: 6,
  indicatorHeight: 56,
  iconSize: 24,
  /** Bottom padding screens need so content clears the floating bar. */
  contentBottomClearance: 112,
} as const;

export const motion = {
  indicatorSpring: { damping: 22, stiffness: 260, mass: 0.9 },
  pressSpring: { damping: 18, stiffness: 320, mass: 0.7 },
  keyboardDuration: 220,
} as const;

export const shadow = {
  floatingBar: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 28,
    elevation: 12,
  },
} as const;
