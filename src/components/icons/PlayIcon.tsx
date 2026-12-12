import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';

type Props = {
  color: string;
  size?: number;
  strokeWidth?: number;
  /** Solid body for light buttons where a filled glyph reads better. */
  filled?: boolean;
};

/**
 * The single play glyph in CINE. Lucide geometry, imported per icon so the
 * bundle carries one path instead of the whole icon set. Never draw a
 * triangle by hand or with a text character; use these two components.
 */
export function PlayIcon({ color, size = 20, strokeWidth = 2, filled = false }: Props) {
  return (
    <Play color={color} size={size} strokeWidth={strokeWidth} fill={filled ? color : 'none'} />
  );
}

export function PauseIcon({ color, size = 20, strokeWidth = 2, filled = false }: Props) {
  return (
    <Pause color={color} size={size} strokeWidth={strokeWidth} fill={filled ? color : 'none'} />
  );
}
