import Captions from 'lucide-react-native/icons/captions';
import Check from 'lucide-react-native/icons/check';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Download from 'lucide-react-native/icons/download';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import FastForward from 'lucide-react-native/icons/fast-forward';
import Gauge from 'lucide-react-native/icons/gauge';
import History from 'lucide-react-native/icons/history';
import Home from 'lucide-react-native/icons/home';
import Languages from 'lucide-react-native/icons/languages';
import Library from 'lucide-react-native/icons/library';
import Maximize from 'lucide-react-native/icons/maximize';
import Minimize from 'lucide-react-native/icons/minimize';
import MonitorPlay from 'lucide-react-native/icons/monitor-play';
import Play from 'lucide-react-native/icons/play';
import Moon from 'lucide-react-native/icons/moon';
import MoreHorizontal from 'lucide-react-native/icons/more-horizontal';
import Plus from 'lucide-react-native/icons/plus';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Rewind from 'lucide-react-native/icons/rewind';
import Search from 'lucide-react-native/icons/search';
import Settings2 from 'lucide-react-native/icons/settings-2';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import Star from 'lucide-react-native/icons/star';
import Trash2 from 'lucide-react-native/icons/trash-2';
import User from 'lucide-react-native/icons/user';
import Volume2 from 'lucide-react-native/icons/volume-2';
import X from 'lucide-react-native/icons/x';
import type { ComponentType } from 'react';

/** One size scale for every icon in CINE. */
export const iconSizes = {
  small: 16,
  standard: 20,
  navigation: 22,
  prominent: 26,
} as const;

export type IconProps = {
  color: string;
  size?: number;
  strokeWidth?: number;
  /** Solid body where a filled glyph reads better (e.g. a small star). */
  filled?: boolean;
};

type LucideGlyph = ComponentType<{
  color?: string;
  size?: number;
  strokeWidth?: number;
  fill?: string;
}>;

function cineGlyph(Glyph: LucideGlyph) {
  return function CineIcon({
    color,
    size = iconSizes.standard,
    strokeWidth = 1.9,
    filled = false,
  }: IconProps) {
    return (
      <Glyph
        color={color}
        size={size}
        strokeWidth={strokeWidth}
        fill={filled ? color : 'none'}
      />
    );
  };
}

/**
 * The single icon family used across CINE. Every glyph is Lucide geometry,
 * imported per icon so the bundle keeps one path per icon rather than the
 * whole catalogue. Screens should use these wrappers instead of drawing SVG
 * paths, Unicode characters or emoji by hand.
 */
export const HomeIcon = cineGlyph(Home);
export const SearchIcon = cineGlyph(Search);
export const LibraryIcon = cineGlyph(Library);
export const UserIcon = cineGlyph(User);
export const HistoryIcon = cineGlyph(History);
export const DownloadIcon = cineGlyph(Download);
export const EyeIcon = cineGlyph(Eye);
export const EyeOffIcon = cineGlyph(EyeOff);
export const LanguagesIcon = cineGlyph(Languages);
export const MoonIcon = cineGlyph(Moon);
export const SettingsIcon = cineGlyph(Settings2);
export const ChevronRightIcon = cineGlyph(ChevronRight);
export const ChevronLeftIcon = cineGlyph(ChevronLeft);
export const CheckIcon = cineGlyph(Check);
export const CloseIcon = cineGlyph(X);
export const StarIcon = cineGlyph(Star);
export const MoreIcon = cineGlyph(MoreHorizontal);
export const TrashIcon = cineGlyph(Trash2);
export const RetryIcon = cineGlyph(RefreshCw);
export const RewindIcon = cineGlyph(Rewind);
export const ForwardIcon = cineGlyph(FastForward);
export const SlidersIcon = cineGlyph(SlidersHorizontal);
export const CaptionsIcon = cineGlyph(Captions);
export const SpeedIcon = cineGlyph(Gauge);
export const AudioIcon = cineGlyph(Volume2);
export const QualityIcon = cineGlyph(MonitorPlay);
export const PlayIcon = cineGlyph(Play);
export const FullscreenIcon = cineGlyph(Maximize);
export const ExitFullscreenIcon = cineGlyph(Minimize);
export const PlusIcon = cineGlyph(Plus);
