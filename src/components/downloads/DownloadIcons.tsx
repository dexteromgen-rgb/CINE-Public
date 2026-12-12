import type { ComponentType } from 'react';

import {
  ChevronRightIcon,
  CloseIcon,
  MoreIcon,
  RetryIcon,
  TrashIcon,
  type IconProps,
} from '@/components/icons';
import { PauseIcon, PlayIcon } from '@/components/icons/PlayIcon';

export type DownloadIconName =
  | 'play'
  | 'pause'
  | 'more'
  | 'trash'
  | 'retry'
  | 'close'
  | 'chevron';

type Props = {
  name: DownloadIconName;
  color: string;
  size?: number;
};

const GLYPHS: Record<Exclude<DownloadIconName, 'play' | 'pause'>, ComponentType<IconProps>> = {
  more: MoreIcon,
  trash: TrashIcon,
  retry: RetryIcon,
  close: CloseIcon,
  chevron: ChevronRightIcon,
};

/** Download controls use the same Lucide family as the rest of CINE. */
export function DownloadIcon({ name, color, size = 20 }: Props) {
  if (name === 'play') return <PlayIcon filled color={color} size={size} />;
  if (name === 'pause') return <PauseIcon filled color={color} size={size} />;
  const Glyph = GLYPHS[name];
  return <Glyph color={color} size={size} />;
}
