import type { ComponentType } from 'react';

import {
  HomeIcon,
  LibraryIcon,
  SearchIcon,
  UserIcon,
  type IconProps,
} from '@/components/icons';
import { navigation } from '@/theme/tokens';

export type TabRouteName = 'index' | 'search' | 'library' | 'profile';

type Props = {
  route: TabRouteName;
  color: string;
  focused: boolean;
};

const GLYPHS: Record<TabRouteName, ComponentType<IconProps>> = {
  index: HomeIcon,
  search: SearchIcon,
  library: LibraryIcon,
  profile: UserIcon,
};

/** Navigation icons from the shared Lucide family, identical on every platform. */
export function TabIcon({ route, color, focused }: Props) {
  const Glyph = GLYPHS[route];
  return (
    <Glyph
      color={color}
      size={navigation.iconSize}
      strokeWidth={focused ? 2.1 : 1.9}
    />
  );
}
