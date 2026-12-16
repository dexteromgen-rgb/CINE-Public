import House from 'lucide-react-native/icons/house';
import Download from 'lucide-react-native/icons/download';
import UserRound from 'lucide-react-native/icons/user-round';
import Svg, { Path, Rect } from 'react-native-svg';

export type TabRouteName = 'index' | 'search' | 'library' | 'downloads' | 'profile';

type Props = {
  route: TabRouteName;
  color: string;
  focused: boolean;
};

export const TAB_ICON_SIZE = 26;
/** Filled glyphs carry their own geometry; the ring stays stroked thicker. */
const SEARCH_RING_STROKE = 3.4;

/**
 * Solid filled navigation glyphs. House and UserRound are Lucide geometry
 * rendered with a solid body; Search stays a thick ring because filling it
 * collapses into a disc; Library is a custom solid stacked-books drawing
 * because Lucide's filled library glyph is unreadable at this size.
 */
export function TabIcon({ route, color }: Props) {
  if (route === 'index') {
    return <House color={color} size={TAB_ICON_SIZE} fill={color} strokeWidth={0} />;
  }
  if (route === 'profile') {
    return <UserRound color={color} size={TAB_ICON_SIZE} fill={color} strokeWidth={0} />;
  }
  if (route === 'downloads') {
    return <DownloadGlyph color={color} size={TAB_ICON_SIZE} />;
  }
  if (route === 'search') {
    return (
      <SearchRing color={color} size={TAB_ICON_SIZE} strokeWidth={SEARCH_RING_STROKE} />
    );
  }
  return <LibraryBooksIcon color={color} size={TAB_ICON_SIZE} />;
}

/** Search as a thick ring: a filled search icon is just a disc. */
function DownloadGlyph({ color, size }: { color: string; size: number }) {
  // A filled download glyph collapses the arrow into the tray, so it stays
  // a thick stroke like the search ring.
  return <Download color={color} size={size} strokeWidth={2.6} />;
}
function SearchRing({
  color,
  size,
  strokeWidth,
}: {
  color: string;
  size: number;
  strokeWidth: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M10.5 3a7.5 7.5 0 105.2 12.9l4.1 4.1"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

/** Solid stacked-books library glyph, matching Lucide's stroke weight. */
function LibraryBooksIcon({ color, size }: { color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="3" y="3" width="3.2" height="18" rx="1" fill={color} />
      <Rect x="8.2" y="3" width="3.2" height="18" rx="1" fill={color} />
      <Path
        d="M14.6 3.9a1 1 0 0 1 1.23-.7l2.9.78a1 1 0 0 1 .7 1.22l-3.55 13.2a1 1 0 0 1-1.22.7l-2.9-.78a1 1 0 0 1-.7-1.22z"
        fill={color}
      />
    </Svg>
  );
}
