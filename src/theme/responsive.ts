import { Platform, useWindowDimensions } from 'react-native';

import { useSidebarCollapsed } from './sidebar';

/**
 * Device-adaptive layout system (tablet & TV phase, 2026-12-12).
 *
 * Width classes: phone < 600, tablet 600–1023, large >= 1024. The
 * navigation rail replaces the floating capsule at >= 768 (tablet
 * portrait and up, landscape phones included) and always on TV.
 *
 * TV is detected by capability (Platform.isTV), never by width alone.
 * Note: stock React Native reports isTV on Android TV / tvOS hardware,
 * but a shippable Android TV build still needs the react-native-tvos
 * fork and native Leanback configuration — see CINE_MASTER_PLAN.md.
 * Everything here is layout/focus readiness, not a TV compatibility claim.
 */

export const BREAKPOINTS = {
  tablet: 600,
  rail: 768,
  large: 1024,
  xl: 1440,
} as const;

/** Vertical glass navigation rail shown instead of the bottom capsule. */
export const RAIL_WIDTH = 76;
/** Expanded desktop sidebar (>=1200px, collapsible to the rail). */
export const SIDEBAR_WIDTH = 224;
export const SIDEBAR_BREAKPOINT = 1200;
export const RAIL_MARGIN = 12;
/** Horizontal space tab scenes must leave for the rail. */
export const RAIL_OFFSET = RAIL_WIDTH + RAIL_MARGIN * 2;

export type DeviceClass = 'phone' | 'tablet' | 'large';

export function deviceClassForWidth(width: number): DeviceClass {
  if (width >= BREAKPOINTS.large) return 'large';
  if (width >= BREAKPOINTS.tablet) return 'tablet';
  return 'phone';
}

/** Capability detection, not width: true only on TV hardware/forks. */
export const isTVDevice: boolean = (() => {
  try {
    return Platform.isTV === true;
  } catch {
    return false;
  }
})();

export type Responsive = {
  width: number;
  height: number;
  deviceClass: DeviceClass;
  isPhone: boolean;
  isTablet: boolean;
  isLarge: boolean;
  isTV: boolean;
  /** Rail replaces the floating capsule; tab scenes offset by railOffset. */
  railVisible: boolean;
  /** Expanded desktop sidebar with labels (>=1200px, not collapsed). */
  sidebarExpanded: boolean;
  railOffset: number;
  /** Window width minus the rail, i.e. the width scenes actually get. */
  availableWidth: number;
  /** Cap for centred content columns (Home, grids). */
  contentMaxWidth: number;
  /** Carousel poster width for the current class (TV reads from distance). */
  posterWidth: number;
  /** Landscape collection card width. */
  collectionWidth: number;
  /** Columns for poster grids (Search, genre results). */
  posterColumns: number;
  /** Columns for the Library genre grid. */
  genreColumns: number;
  /** Section heading size; larger on large screens and TV. */
  sectionTitleSize: number;
  /** Details content column cap. */
  detailsMaxWidth: number;
  /** Details hero poster width (height is 1.5x). */
  heroPosterWidth: number;
  /** Details hero title size. */
  heroTitleSize: number;
  /** Bottom padding tab scenes need: capsule clearance, or plain spacing with the rail. */
  bottomClearance: number;
};

export function useResponsive(options?: { inTabs?: boolean }): Responsive {
  const { width, height } = useWindowDimensions();
  const sidebarCollapsed = useSidebarCollapsed();
  const deviceClass = deviceClassForWidth(width);
  const railVisible = isTVDevice || width >= BREAKPOINTS.rail;
  // The rail lives in the tab navigator; stack screens (details, genre,
  // player) get the full width, so they opt out of the offset.
  const sidebarExpanded = railVisible && !isTVDevice && width >= SIDEBAR_BREAKPOINT && !sidebarCollapsed;
  const railOffset =
    railVisible && options?.inTabs !== false
      ? RAIL_WIDTH + RAIL_MARGIN * 2 // expanded sidebar floats over content on hover
      : 0;
  const availableWidth = Math.max(width - railOffset, 0);

  const posterWidth = isTVDevice
    ? 200
    : availableWidth >= BREAKPOINTS.large
      ? 176
      : availableWidth >= BREAKPOINTS.tablet
        ? 156
        : 128;

  const posterColumns =
    availableWidth >= 1280 ? 7 : availableWidth >= 900 ? 6 : availableWidth >= 600 ? 4 : 3;
  const genreColumns =
    availableWidth >= 1280 ? 5 : availableWidth >= 900 ? 4 : availableWidth >= 600 ? 3 : 2;

  return {
    width,
    height,
    deviceClass,
    isPhone: deviceClass === 'phone',
    isTablet: deviceClass === 'tablet',
    isLarge: deviceClass === 'large',
    isTV: isTVDevice,
    railVisible,
    sidebarExpanded,
    railOffset,
    availableWidth,
    contentMaxWidth: width >= BREAKPOINTS.xl ? 1280 : 1100,
    posterWidth,
    collectionWidth: isTVDevice ? 440 : availableWidth >= 1024 ? 400 : availableWidth >= 600 ? 360 : Math.min(availableWidth - 32, 320),
    posterColumns,
    genreColumns,
    sectionTitleSize: isTVDevice ? 26 : deviceClass === 'large' ? 22 : 20,
    detailsMaxWidth: deviceClass === 'large' || isTVDevice ? 1100 : deviceClass === 'tablet' ? 960 : 860,
    heroPosterWidth: isTVDevice ? 160 : deviceClass === 'large' ? 144 : deviceClass === 'tablet' ? 128 : 104,
    heroTitleSize: isTVDevice ? 44 : deviceClass === 'large' ? 40 : deviceClass === 'tablet' ? 36 : 30,
    bottomClearance: railVisible ? 32 : 112,
  };
}
