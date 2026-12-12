import type { ComponentType } from 'react';

import {
  CheckIcon,
  ChevronRightIcon,
  DownloadIcon,
  HistoryIcon,
  LanguagesIcon,
  MoonIcon,
  SettingsIcon,
  type IconProps,
} from '@/components/icons';

export type ProfileIconName =
  | 'history'
  | 'download'
  | 'language'
  | 'appearance'
  | 'settings'
  | 'chevron'
  | 'check';

const GLYPHS: Record<ProfileIconName, ComponentType<IconProps>> = {
  history: HistoryIcon,
  download: DownloadIcon,
  language: LanguagesIcon,
  appearance: MoonIcon,
  settings: SettingsIcon,
  chevron: ChevronRightIcon,
  check: CheckIcon,
};

/** Profile glyphs from the app-wide Lucide family. */
export function ProfileIcon({ name, color, size = 22 }: {
  name: ProfileIconName;
  color: string;
  size?: number;
}) {
  const Glyph = GLYPHS[name];
  return <Glyph color={color} size={size} />;
}
