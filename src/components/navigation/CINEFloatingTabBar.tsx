import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { FocusPressable } from '@/components/FocusPressable';
import { tabSelectionHaptic } from '@/feedback/haptics';
import { useLanguage } from '@/i18n/LanguageProvider';
import type { TranslationKey } from '@/i18n/translations';
import { RAIL_MARGIN, RAIL_WIDTH, SIDEBAR_BREAKPOINT, SIDEBAR_WIDTH, useResponsive } from '@/theme/responsive';
import { setSidebarCollapsed } from '@/theme/sidebar';
import { colors, glass, motion, navigation, radii, shadow, spacing, typography } from '@/theme/tokens';

import { GlassSurface } from './GlassSurface';
import { TabIcon, type TabRouteName } from './TabIcon';

const LABEL_KEYS: Record<TabRouteName, TranslationKey> = {
  index: 'tabHome',
  search: 'tabSearch',
  library: 'tabLibrary',
  profile: 'tabProfile',
};

function isTabRoute(name: string): name is TabRouteName {
  return name in LABEL_KEYS;
}

/**
 * Floating Liquid Glass capsule tab bar. Navigation state comes from Expo
 * Router; this component only renders it and reports presses back.
 */
export function CINEFloatingTabBar(props: BottomTabBarProps) {
  const { railVisible } = useResponsive();
  // Tablet / large / TV: compact vertical glass rail at the reading-start
  // side instead of the phone bottom capsule. Same tabs, same events.
  if (railVisible) return <CINENavigationRail {...props} />;
  return <CINEFloatingCapsule {...props} />;
}

function useTabItems(
  { state, descriptors, emitter, navigateToTab }: BottomTabBarProps,
  hapticsEnabled = true,
) {
  const { t } = useLanguage();
  return state.routes.map((route, index) => {
    const focused = state.index === index;
    const { options } = descriptors[route.key];
    const label = isTabRoute(route.name)
      ? t(LABEL_KEYS[route.name])
      : (options.title ?? route.name);
    return {
      key: route.key,
      routeName: route.name,
      label: String(label),
      focused,
      onPress: () => {
        const event = emitter.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        });
        if (!focused && !event.defaultPrevented) {
          if (hapticsEnabled) tabSelectionHaptic();
          navigateToTab(route.key);
        }
      },
      onLongPress: () => emitter.emit({ type: 'tabLongPress', target: route.key }),
    };
  });
}

function CINENavigationRail(props: BottomTabBarProps) {
  const { isRTL } = useLanguage();
  const { width, sidebarExpanded } = useResponsive();
  const canExpand = width >= SIDEBAR_BREAKPOINT;
  // Haptics for the compact touch rail only; the expanded desktop sidebar is
  // a pointer surface, so its clicks stay silent.
  const items = useTabItems(props, !canExpand);
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);
  const railWidth = useSharedValue(sidebarExpanded ? SIDEBAR_WIDTH : RAIL_WIDTH);
  useEffect(() => {
    const target = sidebarExpanded ? SIDEBAR_WIDTH : RAIL_WIDTH;
    railWidth.value = reduceMotion
      ? target
      : withTiming(target, { duration: glass.sidebarDurationMs });
  }, [railWidth, sidebarExpanded, reduceMotion]);
  const railAnimatedStyle = useAnimatedStyle(() => ({ width: railWidth.value }));
  return (
    <View
      pointerEvents="box-none"
      style={[styles.railContainer, isRTL ? styles.railContainerRtl : styles.railContainerLtr]}>
      <Animated.View
        style={railAnimatedStyle}
        onPointerEnter={canExpand ? () => setSidebarCollapsed(false) : undefined}
        onPointerLeave={canExpand ? () => setSidebarCollapsed(true) : undefined}>
      <GlassSurface variant="standard" style={styles.railAnimated}>
        <Text style={styles.railBrand}>CINE</Text>
        {items.map((item) => {
          const color = item.focused ? colors.textPrimary : colors.textSecondary;
          return (
            <FocusPressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: item.focused }}
              onPress={item.onPress}
              onLongPress={item.onLongPress}
              focusScale={1.05}
              style={({ pressed, hovered }) => [
                styles.railItem,
                sidebarExpanded && styles.sidebarItem,
                hovered && !item.focused && styles.railItemHover,
                item.focused && styles.railItemActive,
                pressed && styles.railItemPressed,
              ]}>
              {isTabRoute(item.routeName) && (
                <TabIcon route={item.routeName} color={color} focused={item.focused} />
              )}
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={[
                  styles.label,
                  sidebarExpanded && styles.sidebarLabel,
                  { color, fontWeight: item.focused ? '600' : '500' },
                ]}>
                {item.label}
              </Text>
            </FocusPressable>
          );
        })}
      </GlassSurface>
      </Animated.View>
    </View>
  );
}

function CINEFloatingCapsule({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { t, isRTL } = useLanguage();
  const [barWidth, setBarWidth] = useState(0);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);

  const tabCount = state.routes.length;
  const innerWidth = Math.max(barWidth - navigation.barInnerPadding * 2, 0);
  const tabWidth = tabCount > 0 ? innerWidth / tabCount : 0;

  const indicatorX = useSharedValue(0);
  const hideProgress = useSharedValue(0);

  useEffect(() => {
    // In RTL the row flips, so the first tab sits at the right edge and
    // the indicator offset mirrors with it.
    const slot = isRTL ? tabCount - 1 - state.index : state.index;
    indicatorX.value = reduceMotion
      ? slot * tabWidth
      : withSpring(slot * tabWidth, motion.indicatorSpring);
  }, [indicatorX, state.index, tabWidth, tabCount, isRTL, reduceMotion]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    hideProgress.value = reduceMotion
      ? keyboardVisible
        ? 1
        : 0
      : withTiming(keyboardVisible ? 1 : 0, { duration: motion.keyboardDuration });
  }, [hideProgress, keyboardVisible, reduceMotion]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  const containerStyle = useAnimatedStyle(() => ({
    opacity: 1 - hideProgress.value,
    transform: [{ translateY: hideProgress.value * (navigation.barHeight + 32) }],
  }));

  const onBarLayout = (event: LayoutChangeEvent) => {
    setBarWidth(event.nativeEvent.layout.width);
  };

  return (
    <Animated.View
      pointerEvents={keyboardVisible ? 'none' : 'box-none'}
      style={[
        styles.container,
        { bottom: Math.max(insets.bottom, 0) + navigation.barBottomGap },
        containerStyle,
      ]}>
      <GlassSurface style={styles.capsule}>
        <View style={styles.inner} onLayout={onBarLayout}>
          {tabWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[styles.indicator, { width: tabWidth }, indicatorStyle]}
            />
          )}
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const { options } = descriptors[route.key];
            const label = isTabRoute(route.name)
              ? t(LABEL_KEYS[route.name])
              : (options.title ?? route.name);

            const onPress = () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                tabSelectionHaptic();
                navigateToTab(route.key);
              }
            };

            const onLongPress = () => {
              emitter.emit({ type: 'tabLongPress', target: route.key });
            };

            return (
              <TabButton
                key={route.key}
                routeName={route.name}
                label={String(label)}
                focused={focused}
                onPress={onPress}
                onLongPress={onLongPress}
                reduceMotion={reduceMotion}
              />
            );
          })}
        </View>
      </GlassSurface>
    </Animated.View>
  );
}

type TabButtonProps = {
  routeName: string;
  label: string;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  reduceMotion: boolean;
};

function TabButton({ routeName, label, focused, onPress, onLongPress, reduceMotion }: TabButtonProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const color = focused ? colors.textPrimary : colors.textSecondary;

  return (
    <FocusPressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        if (!reduceMotion) scale.set(withSpring(0.94, motion.pressSpring));
      }}
      onPressOut={() => {
        if (!reduceMotion) scale.set(withSpring(1, motion.pressSpring));
      }}
      style={styles.tab}>
      <Animated.View style={[styles.tabContent, animatedStyle]}>
        {isTabRoute(routeName) && <TabIcon route={routeName} color={color} focused={focused} />}
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={[styles.label, { color, fontWeight: focused ? '600' : '500' }]}>
          {label}
        </Text>
      </Animated.View>
    </FocusPressable>
  );
}

const styles = StyleSheet.create({
  railContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  railContainerLtr: {
    left: RAIL_MARGIN,
  },
  railContainerRtl: {
    right: RAIL_MARGIN,
  },
  rail: {
    width: RAIL_WIDTH,
    borderRadius: radii.lg,
    padding: navigation.barInnerPadding,
    gap: spacing.xs,
    alignItems: 'stretch',
    ...shadow.floatingBar,
  },
  railBrand: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 2,
    color: colors.textPrimary,
    textAlign: 'center',
    paddingVertical: spacing.sm,
  },
  railItem: {
    minHeight: 64,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: spacing.xs,
  },
  railItemActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.17)',
  },
  railItemPressed: {
    opacity: 0.65,
  },
  railItemHover: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  railAnimated: {
    width: '100%',
    borderRadius: radii.lg,
    padding: navigation.barInnerPadding,
    gap: spacing.xs,
    alignItems: 'stretch',
    overflow: 'hidden',
    ...shadow.floatingBar,
  },
  sidebar: {
    width: SIDEBAR_WIDTH,
  },
  sidebarItem: {
    flexDirection: 'row',
    minHeight: 52,
    justifyContent: 'flex-start',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  sidebarLabel: {
    fontSize: 15,
    lineHeight: 20,
  },
  collapseItem: {
    minHeight: 44,
    marginTop: spacing.sm,
  },
  collapseChevron: {
    fontSize: 20,
    color: colors.textSecondary,
  },
  container: {
    position: 'absolute',
    left: navigation.barHorizontalMargin,
    right: navigation.barHorizontalMargin,
    alignItems: 'center',
  },
  capsule: {
    width: '100%',
    maxWidth: navigation.barMaxWidth,
    height: navigation.barHeight,
    borderRadius: radii.capsule,
    ...shadow.floatingBar,
  },
  inner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: navigation.barInnerPadding,
  },
  indicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: navigation.barInnerPadding,
    borderRadius: radii.capsule,
    // Solid filled tab restyle: one lighter pill highlight sits behind the
    // icon and label of the active tab.
    backgroundColor: 'rgba(255, 255, 255, 0.17)',
  },
  tab: {
    flex: 1,
    minHeight: 48,
  },
  tabContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    fontSize: typography.tabLabel,
    lineHeight: 14,
  },
});
