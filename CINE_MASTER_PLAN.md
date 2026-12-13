# CINE Master Plan

## Project

CINE is a movie and series discovery and organisation app. It is not a
streaming platform. This file is the single source of truth for project
specifications, decisions and phase status. No other specification or
execution log file may be created.

Note on provenance: Phase 01 started on 2026-12-12 from the phase brief
alone. No earlier `CINE_MASTER_PLAN.md` and no existing CINE project were
found in the workspace, so this file was created with Phase 01 and the
project was scaffolded fresh. If an earlier master plan exists elsewhere,
merge it into this file and let it override the provisional choices below.

## Approved decisions

- Stack: Expo SDK 58, React Native 0.88, React 19.3, TypeScript, Expo Router.
- Appearance: Light Mode.
- Destinations, exactly four since 2026-12-12: Home, Search, Library,
  Profile. Explore was removed from primary navigation, see below.
- Navigation: floating capsule tab bar, `CINEFloatingTabBar`, custom tab bar
  on Expo Router Tabs. Native Tabs are not used because they do not allow
  the required capsule and moving indicator.
- Approved identity: Dark Black Monochrome (2026-12-12, superseding the
  dark-with-gold identity from earlier the same day; gold and yellow are
  removed from the interface entirely). Tokens in `src/theme/tokens.ts`:
  background #050505, secondary background #0A0A0A, elevated #101010, card
  #141414, higher surface #1A1A1A, text #F5F5F5, secondary #A3A3A3,
  muted #737373, border #262626, subtle highlight #303030, accent grey #B8B8B8 (owner order 2026-12-12, replacing a brief
  turquoise touch), accent text #C9C9C9, accent pressed #9A9A9A,
  onAccent #0A0A0A. poster artwork keeps its own colors as content.
  `userInterfaceStyle` dark, light status bar.
- Bundle identifier and Android package: `com.cine.app` (provisional).
- No TMDB, no Supabase, no authentication and no real catalogue data until a
  later phase approves them.

## Phase 01: Design System and Floating Liquid Glass Navigation

Status: implemented and verified in code and bundles on 2026-12-12.
Device verification is still pending, see known limits.

### What was built

- Central design tokens in `src/theme/tokens.ts`: colours, surfaces, text,
  accent, borders, glass tints, shadows, radii, spacing, typography,
  navigation dimensions and motion springs. Components read tokens only.
- `CINEFloatingTabBar`: floating capsule, five tabs with icon and label,
  spring-animated active indicator, press scale feedback, safe area aware
  bottom offset, maximum width 560 so it never stretches across desktop or
  tablet screens, hides with a slide and fade when the keyboard opens and
  returns when it closes, accessibility role and selected state per tab.
- Navigation through Expo Router Tabs with the custom tab bar. Tab presses
  emit the standard `tabPress` and `tabLongPress` events and navigate with
  the router helper, so screens keep their state between switches.
- Five placeholder screens for navigation testing only. They show abstract
  colour blocks, clearly labelled as placeholders, so the glass can be
  judged over scrolling content. Search carries a text field to test the
  keyboard behaviour. These are not the final screens.

### Glass implementation per platform

Material selection lives in `src/components/navigation/GlassSurface.tsx`.

- iOS 26 and later: native Liquid Glass through `expo-glass-effect`
  `GlassView`, regular style, light colour scheme, interactive, used only
  when `isLiquidGlassAvailable()` reports support.
- Older iOS: `expo-blur` `BlurView`, light tint, over a translucent surface.
- Android: `expo-blur` with `dimezisBlurViewSdk31Plus`, sampling the root
  content container registered through `BlurTargetView` and
  `BlurTargetContext`. Below Android 12, or if blur fails, the translucent
  surface, hairline border and shadow keep the bar legible on their own.
- Web: CSS `backdrop-filter: blur(22px) saturate(160%)` over a translucent
  surface, with the same surface as fallback where backdrop-filter is not
  supported. No WebView is used.

### Libraries adopted

Versions match Expo SDK 58 and were installed with npm, lockfile committed
in the project folder as `package-lock.json`.

- `expo` ~58.1.2, `expo-router` ~58.0.35: app shell and file based routing.
- `expo-glass-effect` ~58.0.6: native Liquid Glass on iOS 26.
- `expo-blur` ~58.0.6: blur material on Android and older iOS.
- `react-native-reanimated` 4.7.1 with `react-native-worklets` 0.13.0:
  indicator spring, press feedback and keyboard hide animation.
- `react-native-safe-area-context` ~5.11.1: safe area insets.
- `react-native-screens` ~4.31.0: required by Expo Router navigation.
- `react-native-svg` 15.16.0: one stroke icon set, identical on all
  platforms, instead of platform specific symbol fonts.
- `react-native-gesture-handler` was evaluated and not adopted: Pressable
  covers the tab interactions, so the extra dependency adds no value yet.
- `react-native-glass-tabs` was evaluated and not adopted: the in house bar
  on Expo Router gives full capsule control without a community dependency
  in the navigation foundation.

### Files created

- `CINE_MASTER_PLAN.md` (this file, the only specification file)
- `package.json`, `package-lock.json`, `app.json`, `tsconfig.json`,
  `expo-env.d.ts`, `eslint.config.js`, `.gitignore`
- `app/_layout.tsx`: safe area provider, blur target registration, stack.
- `app/(tabs)/_layout.tsx`: Tabs with the custom floating bar.
- `app/(tabs)/index.tsx`, `explore.tsx`, `search.tsx`, `library.tsx`,
  `profile.tsx`: placeholder test screens.
- `src/theme/tokens.ts`: design tokens.
- `src/components/navigation/CINEFloatingTabBar.tsx`
- `src/components/navigation/GlassSurface.tsx`
- `src/components/navigation/TabIcon.tsx`
- `src/components/PlaceholderScreen.tsx`

### Tests actually run

- `npm run typecheck` (tsc --noEmit, strict): passed, no errors.
- `npx expo lint`: passed, no warnings or errors.
- `npx expo export --platform web`: passed, web bundle exported.
- `npx expo export --platform android --platform ios`: passed, both
  JavaScript bundles exported.
- `npx expo config --type public`: passed, SDK 58 configuration resolves.
- `npm install`: completed, 805 packages, real `node_modules` in place.
- Web build rendered in headless Chromium at phone size (390x844) and
  screenshotted on Home and after switching to Explore: capsule floats over
  content, glass shows the colours beneath it, indicator moves to the
  active tab. Screenshots delivered to the owner on 2026-12-12.

### Known limits and unverified items

- No physical device or emulator test was run in this environment, so the
  iOS 26 native glass, Android sampled blur, keyboard hide behaviour and
  safe area behaviour on hardware are implemented but not yet observed.
- Android blur performance on low end devices is unmeasured. If it stutters,
  the fallback surface alone is the approved degradation path.
- Web keyboard behaviour: the bar hides on native keyboard events; on Web
  there is no equivalent event, so the bar stays visible, which is
  acceptable for pointer and hardware keyboard use.
- App icon and splash assets are not set yet; Expo defaults apply.
- The accent colour, bundle identifier and package name are provisional
  until the brand decisions land in this file.

### Remaining for Phase 01 sign off

- Run on a real Android phone and check blur, indicator motion and keyboard
  hide in Search.
- Run on iOS 26 if available and check the native glass material.
- Approve or replace the provisional accent and identifiers.

## Phase 02: Home Screen

Status: implemented and verified on Web on 2026-12-12. Device verification
still pending, same limits as Phase 01.

Owner rule added 2026-12-12: after every piece of work, take a screenshot
and send it to the owner.

### Implemented sections, in order

Header (CINE brand, greeting, search and profile shortcuts that navigate to
their tabs), Featured Content (landscape art, title, year, genre, rating,
description, View Details and a working local Watchlist toggle), Latest
Movies, Latest TV Shows, Trending Movies, Trending TV Shows, Collections
(large landscape cards: Harry Potter, Star Wars, The Lord of the Rings,
Best Crime Movies, 1990s Cinema, Psychological Thrillers), Top Rated with a
Movies / TV Shows selector, Genres (11 compact tinted chips), Upcoming
Releases (poster, title, Date TBA, content type). Optional sections from
the brief were not added; the structure supports them when data exists.

### Decisions

- No data source exists yet, so content is strongly typed mock data in
  `src/data/homeMock.ts`, every item flagged `isPlaceholder`, and the
  Featured card is labelled Preview data. Nothing is presented as a real
  catalogue, and no release dates were invented (Upcoming shows Date TBA).
- Poster artwork is generated minimal editorial art (`PosterArt`, SVG
  gradient plus motif plus initial) because there are no poster images yet.
  Real artwork replaces it when a data layer connects.
- See All navigates to the Explore tab, the only real listing destination.
  Poster taps, View Details, genre chips and collection cards have no
  destination yet, so they do not fake navigation; details, listing and
  collection screens belong to later phases.
- Responsive: content column capped at 1100, poster width 128 on phone,
  156 on tablet, 176 on desktop, collection cards widen on larger screens.
  Bottom clearance keeps the floating tab bar off the last section.
- No new dependencies. Carousels are horizontal FlatLists.

### Components

`src/components/home/`: HomeScreen, HomeHeader, FeaturedContent,
SectionHeader, MediaCarousel (poster and upcoming variants), CollectionCard
(with CollectionsCarousel), GenreSection, PosterArt, HomeStates (empty and
loading skeleton). Home route `app/(tabs)/index.tsx` renders HomeScreen.

### Tests actually run

- `npm run typecheck`: passed. `npx expo lint`: passed.
- Web export passed, rendered in headless Chromium at 390x844, four
  screenshots taken across the full scroll (top, trending and collections,
  top rated and genres, upcoming and page end) and delivered to the owner.
  Sections, selector, chips and tab bar clearance all render as designed.
- Android and iOS were not run on device or emulator in this environment.

### Remaining

- Details screen, See All listing, collection view and genre browsing
  destinations, in their own phases.
- Real catalogue data and poster images, replacing the mock module.
- Device check on the owner phone, plus Phase 01 sign off items.

## Phase 03: Library Genres Screen

Status: implemented and verified on Web on 2026-12-12.

Confirmed product decision: the Library tab is a genre-only discovery
area. It is not a watchlist, watched history, favorites, collections,
years or countries browser, and none of those are primary sections there.

### Implemented

- Library landing: title, genre discovery subtitle, live genre search with
  clear action and empty state, All / Movies / TV Shows selector that
  carries into the results screen, and a responsive genre grid (2 columns
  phone, 3 tablet, 4 desktop, content capped at 1100). Catalog: 18 genres
  from Action to Western, each with generated artwork and a short
  description. No title counts are shown, because no real data exists yet.
- Genre results at route `/genre/[slug]`: back to Library, genre title and
  description, All / Movies / TV Shows selector, poster grid reusing the
  Home MediaPoster (3 columns phone, 4 tablet, 5 desktop), unknown slug
  shows a not found state.
- Filter sheet with working controls on the preview data: sort by
  popularity, rating or release date, minimum rating (Any, 7.0+, 8.0+),
  decade (Any, 2020s, 2010s), Apply and Reset, active filter count on the
  Filter button, empty state with reset when nothing matches. Language,
  country and vote count filters are pending real data and are not shown
  as fake controls.
- Data: typed mock catalog in `src/data/libraryMock.ts`, flagged
  placeholder, results labelled preview titles. The genre list is a
  reference catalog, not a hardcoded limit; a real source replaces it.
- No new dependencies. Glass stays selective: the floating tab bar only.

### Tests actually run

- `npm run typecheck`: passed. `npx expo lint`: passed.
- Web export passed and was driven in headless Chromium at 390x844:
  Library landing rendered, genre search for "sci" filtered and cleared,
  Action genre opened at `/genre/action`, filter sheet opened, minimum
  rating 8.0+ applied and results narrowed with Filter showing 1 active.
  Five screenshots delivered to the owner.
- Android and iOS not run on device or emulator in this environment.

### Remaining

- Real genre catalog and titles with real counts and artwork.
- Title details destination for poster taps.
- Language, country and vote count filters when data supports them.

## Navigation update: Explore removed (2026-12-12)

Explore is removed from primary navigation. Approved tab order is now
Home, Search, Library, Profile, four destinations in the floating capsule
with no empty slot. Capsule maximum width reduced from 560 to 460 so four
tabs stay balanced on tablet and desktop.

Changed: deleted `app/(tabs)/explore.tsx` (Phase 01 placeholder), removed
its Tabs.Screen, removed the Explore label and compass icon from the tab
bar components, and removed Home section See All actions, which pointed at
Explore as the only listing destination; they return when a real listing
screen exists. The words Explore Collection on collection cards remain:
that is an action label, not the removed tab, and its destination is still
a later phase. No shared components or data were deleted.

Verified: typecheck and lint passed, Web export passed, rendered at phone
390x844 and desktop 1280x800 with screenshots delivered to the owner, and
all four tabs were clicked through in the browser landing on /, /search,
/library and /profile. Codebase search shows no remaining Explore route or
tab reference outside the collection card label.

## Phase 04: Search Screen

Status: implemented and verified on Web on 2026-12-12.

- Global search over movies and TV shows together in one mixed,
  relevance ranked list. No Movies/TV tabs, segmented control, sections or
  filters in Search; each card quietly labels Movie or TV Show. Library
  genre search stays separate.
- States: initial prompt with no fake results, typing with instant local
  results and clear button returning to initial, results grid (3 columns
  phone, 4 tablet, 5 desktop, capped at 1100) with poster, title, year,
  type and rating, no results state with a spelling suggestion and clear
  action. No loading or error state, because search is local and instant.
- Recent Searches appear only from real searches submitted in the session,
  as tappable chips with a clear action. They are not persisted yet; that
  needs a storage decision in a later phase.
- Logic in `src/data/search.ts` over the typed mock catalogue from Home and
  Library, deduplicated, relevance scored by exact, prefix, word prefix,
  substring, then genre match, rating as tiebreak. Results are labelled
  Preview catalogue. Poster taps have no details destination yet.
- Palette note: the Phase 04 brief named the gold palette; it was adopted
  app-wide in the Liquid Glass refinement that followed, see below.

### Tests actually run

- `npm run typecheck`: passed. `npx expo lint`: passed. Web export passed.
- Driven in headless Chromium at 390x844 with four screenshots delivered:
  initial state with no results, "harbor" returning 8 mixed movie and TV
  results, submit then clear showing Recent Searches with the real query,
  and a no results query. Four tabs present, no Explore.
- Keyboard and safe area behavior on hardware not tested in this
  environment; the tab bar keyboard hide from Phase 01 still applies.

## Liquid Glass refinement (2026-12-12)

System-wide glass upgrade before Profile, with the approved gold palette
adopted app-wide through tokens (see Approved decisions).

- One glass system: `glass` tokens in `src/theme/tokens.ts` (blur intensity
  per platform, web blur and saturation, sheet tint, pressed opacity) and
  `GlassSurface` variants bar, control and sheet in
  `src/components/navigation/GlassSurface.tsx`. No screen invents its own
  blur, tint or border values.
- Applied selectively, never on poster cards: floating tab bar (bar),
  Home header search and profile shortcuts as new circular
  `GlassIconButton` controls, Search and Library search fields (control),
  and the Library filter sheet (sheet, denser tint for readable controls).
- Platform strategy unchanged and official Expo only: iOS 26 native
  `expo-glass-effect` when available, older iOS and Android `expo-blur`
  (Android sampling the root `BlurTargetView`, sdk31Plus method) over a
  translucent fallback, Web `backdrop-filter` with translucent fallback.
  Android is not Apple native Liquid Glass and is never described as such.
- Motion: tab bar now respects the system reduce motion setting; indicator,
  press scale and keyboard hide become instant when it is on.
- Contrast: gold text uses `accentText` #8F6B2F; brand gold #C89B55 stays
  for fills and soft tints. Primary buttons use the darker gold so white
  labels stay readable.
- No packages added or changed.

### Tests actually run

- `npm run typecheck`: passed. `npx expo lint`: passed. Web export passed.
- Rendered in headless Chromium at 390x844, screenshots of Home, Search
  and Library delivered to the owner: gold identity consistent, glass tab
  bar and header controls legible over content, search fields glass.
- iOS and Android hardware not available in this environment, so native
  glass, Android blur and scroll performance on device remain unverified.

## Dark Black theme transformation (2026-12-12)

The whole app converted from the light gold identity to Dark Cinematic
Black through the central tokens; no layout, navigation or function
changed, and no theme toggle was added.

- Tokens as listed under Approved decisions, plus dark glass values:
  glass tint rgba(28,28,28,0.55), fallback rgba(21,21,21,0.84), border
  rgba(255,255,255,0.14), highlight rgba(255,255,255,0.35), indicator
  rgba(255,255,255,0.12), sheet tint rgba(21,21,21,0.94).
- Glass per platform on dark: iOS 26 native glass with dark color scheme,
  Android and older iOS dark `expo-blur` over the dark translucent
  fallback, Web dark `backdrop-filter`. Same GlassSurface system.
- Updated surfaces: all screens and cards, tab bar, header glass buttons,
  search fields, selectors (track surface, selected elevated), genre
  chips (dark tints), filter sheet and backdrop, featured badge (dark
  glass over artwork), gold buttons with dark labels, status bar light,
  Android navigation bar #080808, `userInterfaceStyle` dark.
- Poster artwork colors intentionally unchanged; no dark layer over
  posters. Placeholder screen block colors also kept as artwork.
- No packages added or changed.

### Tests actually run

- `npm run typecheck`: passed. `npx expo lint`: passed. Web export and
  Expo config check passed. Hardcoded-color audit: remaining literals are
  poster and placeholder artwork plus the featured badge tint only.
- Rendered in headless Chromium at 390x844, screenshots of Home, Search
  and Library delivered: layered blacks read clearly, gold accent and
  text legible, dark glass tab bar over content.
- iOS and Android hardware unavailable here; native dark glass, Android
  blur and device status/navigation bars remain unverified on hardware.

## Advanced Liquid Glass refinement 02 (2026-12-12)

Audit of the dark glass before this round found: one tint and blur for
almost every surface, a full-width 1px top highlight that read as a
scratch on the search field, flat indicator, and no inner depth, so
surfaces read as grey boxes with blur.

- Material levels in tokens (`glass.levels`): floating (tab bar, clearest
  separation over posters), interactive (header buttons, search fields,
  lighter), overlay (filter sheet, densest for text), subtle (quiet,
  defined for future use). Each level carries tint, fallback, border and
  per-platform blur values. `GlassSurface` variants bar, control, sheet
  and subtle map to these levels.
- Depth on non-native surfaces: a faint top sheen gradient (SVG, existing
  react-native-svg) fading by mid-surface with a slight bottom shade,
  plus the top highlight now inset from the corners. iOS 26 native glass
  is left without imitation layers.
- Tab bar: indicator slightly stronger with its hairline border, press
  scale softened 0.92 to 0.94, spring and reduce-motion behaviour kept,
  four destinations unchanged.
- No packages added or changed. Platform strategy unchanged: iOS native
  expo-glass-effect dark, Android and older iOS expo-blur dark over the
  level fallback, Web backdrop-filter with translucent fallback.

### Tests actually run

- `npm run typecheck`: passed. `npx expo lint`: passed. Web export passed.
- Headless Chromium screenshots at 390x844 of Home, Search and Library
  delivered: sheen and level differences visible, text and icons legible
  over black and over posters, active tab clear without glow.
- iOS and Android hardware unavailable here; native glass depth, Android
  blur performance and scroll smoothness on device remain unverified.

## Profile, Settings and Monochrome theme (2026-12-12)

- Monochrome tokens as listed under Approved decisions. Gold audit: no
  #C89B55, #B78945 or gold rgba remains in app or src; two pure gold and
  yellow poster-art stops were neutralised, other poster artwork colors
  stay as content. Active tab, stars, selected chips and primary buttons
  are now off-white with dark labels. Glass is monochrome dark.
- Profile tab is a real screen (`src/components/profile/ProfileScreen.tsx`):
  glass settings entry top right, large circular avatar, guest name with
  an honest "Sign-in is not set up yet" line because no account system
  exists, Edit Profile present but disabled, then exactly two groups:
  My Content (Watch History, Downloads) and Settings (Language English,
  Appearance Dark Black). No ratings, favorites, watchlist or social
  elements on Profile, no invented statistics.
- New routes registered in the root stack: `app/history.tsx`,
  `app/downloads.tsx`, `app/settings.tsx`, components in
  `src/components/profile/ProfileSubpages.tsx`, icons in
  `ProfileIcons.tsx`. Watch History and Downloads are honest empty states;
  no watch tracking or download engine exists yet, and the copy says so.
- Settings shows only what is actually supported: English selected, with
  a note that Arabic and RTL arrive with the localisation phase; Dark
  Black selected as the app theme. No fake language or theme switching,
  no accent color picker, nothing persisted because there is no storage
  layer yet.

### Tests actually run

- `npm run typecheck`: passed. `npx expo lint`: passed. Web export passed.
- Headless Chromium screenshots at 390x844 of Home, Profile, Settings and
  Watch History delivered and inspected: monochrome throughout, profile
  groups and empty states correct, tab bar intact with white active state.
- Not tested: iOS and Android hardware; language switching and theme
  switching do not exist yet by design, so they were not faked or tested.

## Details actions and Profile cleanup (2026-12-12)

- No details page existed, so a minimal one was created to host the
  requested actions: route `app/title/[id].tsx`, screen
  `src/components/details/TitleDetailsScreen.tsx`, lookup `findTitleById`
  in `src/data/search.ts` over the preview catalogue. Poster taps in
  Home, Search and Library results and the Featured View Details button
  now open it. Layout: artwork, title, year, type, genre, rating, then
  Watch and Download side by side before Overview.
- Watch is the primary white button with play icon; Download is the
  secondary dark button with download icon. Neither is wired to a real
  source because none exists for any title yet: pressing either shows a
  clear per-title notice that the watch source or download is not
  available for this title yet. No player, no invented links, no fake
  download states. When sources connect, availability attaches per item.
- Profile cleanup: the decorative icon tiles on the left of every
  Profile row were removed; rows are now title, value and chevron only.
  The owner then pointed at the sliders icon at the top of Profile, the
  duplicate settings entry, and it was removed too; Settings remains
  reachable from the Language and Appearance rows. Avatar and chevrons
  kept.

### Tests actually run

- `npm run typecheck`: passed. `npx expo lint`: passed. Web export passed.
- Headless Chromium at 390x844: opened the featured title details,
  clicked Watch and confirmed the unavailable notice appears; screenshot
  of details and cleaned Profile delivered and inspected.
- iOS and Android hardware not available here.

## Movie and TV details redesign (2026-12-12)

Separate experiences, replacing the single generic title page:

- Routes `app/movie/[id].tsx` and `app/tv/[id].tsx`; screens
  `MovieDetailsScreen` and `TvDetailsScreen`; shared pieces in
  `DetailsShared.tsx` (hero with backdrop, integrated poster and dark
  gradient, info rows that hide missing values, Watch and Download
  actions, expandable overview, similar row, not-found). Poster taps
  navigate by type. The old `title/[id]` route was removed.
- Data boundary `src/data/details.ts`: `TitleDetails` with overview,
  per-title watch and download availability, similar titles and typed
  `Season` and `Episode` shapes. The preview catalogue only carries
  title, year, genre and rating, so runtime, language, certification,
  cast, production, seasons and episodes are absent and hidden, never
  invented. Similar titles come from the same type only, genre matches
  first (`similarTitles` in `src/data/search.ts`).
- TV page adds the Seasons and Episodes section: a horizontal glass
  season selector with selected highlight and episode counts, and
  compact episode cards, both fully implemented against the typed data.
  With no episode data yet it shows an honest empty state; selection
  updates the list as soon as real seasons exist.
- Watch and Download remain unavailable per title with a clear notice;
  no player or invented sources. Accent stays the owner-chosen grey
  #B8B8B8, superseding the brief's #EDEDED. No localisation system
  exists yet, so new strings are English only until that phase.

### Tests actually run

- `npm run typecheck`: passed. `npx expo lint`: passed. Web export passed.
- Headless Chromium screenshots at 390x844 of a movie page and a TV page
  delivered and inspected, including the Watch unavailable notice.
- Season switching could not be exercised because no season data exists;
  the selector and list are code-complete against the typed model.
  iOS and Android hardware not available here.

## Arabic language and RTL (2026-12-12)

Full Arabic and English support with real right-to-left layout. No
redesign: Dark Black Monochrome, grey accent #B8B8B8, Liquid Glass and
the four tabs are unchanged.

### Architecture

- `src/i18n/translations.ts`: typed dictionaries. English is the source
  and fallback; Arabic is `Record<TranslationKey, string>`, so a missing
  Arabic string is a compile error. Genre names and descriptions are
  mapped by slug at the display layer (data ids unchanged), collection
  descriptions by id. Movie/TV titles and people's names stay in their
  original form, as specified.
- `src/i18n/LanguageProvider.tsx`: `LanguageProvider` and `useLanguage`
  exposing `language`, `isRTL`, `setLanguage`, `t(key, params)` with
  English fallback, plus `genreName`, `genreDescription` and
  `collectionDescription` display helpers. Wraps the app in
  `app/_layout.tsx`.
- Packages: `expo-localization` and
  `@react-native-async-storage/async-storage` (installed via
  `expo install`; `expo-localization` plugin in `app.json`). No i18next:
  two languages do not justify the dependency, and the typed dictionary
  gives stronger compile-time coverage.

### Language selection and persistence

- First launch only: device language from `expo-localization`; an Arabic
  device starts in Arabic, anything else in English.
- Settings offers العربية and English by native name, switchable at any
  time, applied live without reload. The choice is stored in AsyncStorage
  under `cine.language` and restored on restart; a stored choice is never
  overridden by device detection. Profile shows the current language by
  native name.
- System font renders Arabic; no custom font was added. Letter-spacing
  was removed from translatable text styles because it breaks Arabic
  letter joining (kept only on the CINE wordmark).

### RTL behaviour

- Root view carries `direction: 'rtl' | 'ltr'` so the whole tree flips
  live: component order, text alignment, tab bar (Home rightmost in
  Arabic, indicator slot mirrored to match), carousels, selector order,
  search inputs (icon and placeholder on the start side, text aligned
  right), info rows and action buttons (Watch first from the right).
- `I18nManager.allowRTL(true)` plus `forceRTL` on native so the platform
  direction persists across restarts; the live style flip covers the
  current session, so no reload prompt is needed.
- Back chevrons and forward arrows flip direction; the profile row
  chevron is mirrored. Play, search and download icons, posters and the
  logo are not mirrored. The details hero poster and featured badge move
  to the start side explicitly (React Native Web does not flip `start`
  insets, so they use conditional left/right).
- Arabic tab label for Profile is حسابي (page title stays الملف الشخصي)
  so it fits the capsule without clipping.

### Screens translated

Tabs, Home (header, featured, sections, collections, genre chips,
states), Search (placeholder, states, recents, result count), Library
(genre names/descriptions, selector, genre search matches Arabic names),
genre results and the full filter sheet, Profile, Settings, Watch
History, Downloads, Movie and TV details (meta, info labels,
Watch/Download and their unavailable notices, overview, seasons and
episodes, similar, not-found), back buttons and accessibility labels.
The preview overview and featured synopsis are UI copy and are
translated; real catalogue overviews will arrive with the data source.

### Tests actually run

- `npm run typecheck`: passed. `CI=1 npx expo lint`: passed. Web export
  to `/tmp/cine-dist`: passed.
- Headless Chromium at 390x844, Arabic device locale with no stored
  choice: first launch opened in Arabic (device detection verified).
  Screenshots inspected: Home, Search, Library, Profile, Settings, movie
  details, TV details in Arabic
  (`~/workspace/your_files/CINE-arabic-*.png`), plus English Home and
  Settings proving LTR intact. Tab indicator, carousel direction, input
  alignment, chevron direction and label clipping checked visually;
  three issues found and fixed (tab label clipping, back arrow spacing,
  hero poster side).
- Live switch verified in the browser: choosing English in Settings
  stored `en`, and after reload the app stayed English (persistence
  verified); an English-locale first launch opened in English.
- Not verified: iOS and Android hardware are unavailable here, so native
  `I18nManager` behaviour, native glass/blur in RTL, and Arabic shaping
  in the native system fonts remain unobserved. A brief first-frame in
  the device language is possible before the stored choice loads.

## Next step (proposed, not started)

Wait for the owner order. Candidates: connecting a real data source
(which fills cast, seasons, episodes and availability) or account
sign-in.

## Cinematic details redesign (2026-12-12)

- Movie and TV details rebuilt around a full-bleed cinematic hero: backdrop art occupying ~46% of screen height (360–540), smooth gradient into #050505 with no card boundary, glass circular back button in the top corner (direction-aware), poster (104×156, rounded) beside the title and inline metadata (year · type · rating) at the hero base. RTL mirrors the composition (poster and title from the right, back chevron flips); play/download icons and artwork never mirror.
- Below the hero, in a max-width 860 column: genre chips on dark grey surfaces, overview with Read More/Show Less, Watch (light grey monochrome, dark label) and Download (dark glass) actions with the existing honest per-title unavailable notices, then a Related horizontal poster carousel (same type only, renamed from Similar; Arabic ذات صلة). TV keeps its dedicated Seasons & Episodes section between actions and Related, still an honest empty state until real episode data exists.
- No like/dislike, ratings input, reviews, comments, sharing, favorites, watchlist, or counters were added. No runtime/certification/cast/status shown: the preview catalogue does not carry them and nothing is invented. Grey accent #B8B8B8 (owner's choice) kept; no new colours.
- Verified: typecheck, lint, web export; headless Chromium 390×844 screenshots of movie (Arabic + English) and TV (Arabic) inspected — hero composition, chips, overview, actions, seasons empty state, Related all render correctly in both directions. Native hardware still untested.

## Minimal UI refinement (2026-12-12)

- Removed unnecessary copy across the app, both languages: Home greeting, Featured description (badge now just Featured/مميز), Search introductory title and hint (empty Search is title + input only, recents still appear when they exist), Search no-results hint, Library subtitle, genre-results description line, collection card descriptions, Settings theme note.
- Shortened remaining copy: search placeholder, result counts (no preview-catalogue suffix), Upcoming, collection action (View), history/downloads empty states (one short line), overview and episode placeholders (Overview/Episodes coming soon), filter and genre hints.
- No functionality, navigation, data, or design tokens changed; accessibility labels and honest unavailable notices kept. Verified typecheck, lint, web export, Arabic screenshots of Home/Search/Library inspected.

## Native video player (2026-12-12)

- Engine: official `expo-video` ~58.0.14 (installed via `expo install`, plugin in `app.json`), `useVideoPlayer` + `VideoView`, native controls off, `contentFit: contain` on black, orientation left at the app default with fullscreen handling landscape. No Firebase or external API was assumed or connected.
- Typed interface `src/player/types.ts`: `PlayerSource` (uri, optional headers, optional contentType hint incl. `hls`), `PlayerRequest` (mediaId, title, subtitle line, kind movie/episode/local, source, reserved next/previous queue fields), and `openPlayer(request)` pushing the `/player` route (`app/player.tsx`). The player never invents or hardcodes a URL; with no source it shows a no-source state.
- Entry points wired, sources still absent in the preview catalogue so behaviour today is unchanged: details Watch opens the player only if `TitleDetails.watchSource` exists, otherwise the honest unavailable notice; an episode row shows a play button only if `Episode.source` exists, opening the player as `S<season> E<episode>`. Downloads play-local-file uses the same request shape when downloads exist.
- Controls (`src/components/player/PlayerScreen.tsx`): top back (direction-aware chevron) + title/subtitle + settings; centre rewind 10 / play-pause / forward 10; bottom seekable progress bar (tap and drag scrub, buffered portion shown, accessibility adjustable), current/total time, subtitles and fullscreen buttons. Dark glass monochrome, grey accent #B8B8B8 kept. Controls auto-hide after 3s while playing, tap toggles, stay visible while paused/in settings/error/ended, hidden controls are unmounted so they cannot be tapped. Timeline and transport keep left-to-right media semantics in Arabic too; the top bar and settings sheet follow reading direction; all labels translated.
- Settings sheet: speeds 0.5/0.75/1/1.25/1.5/1.75/2 via `playbackRate`; subtitle tracks from `availableSubtitleTracks` plus Off via `subtitleTrack`; audio tracks from `availableAudioTracks` via `audioTrack`; honest empty text when a source exposes none. No quality section: expo-video exposes no manual quality selection, so none is promised (adaptive streams choose automatically; `maxResolution` capping is available in the API if a later phase wants it).
- States: loading spinner, error with concise translated message plus Retry (`replaceAsync` then play), ended state with Watch again (`replay`). Events via `useEvent`/`useEventListener` from `expo` (`statusChange`, `playingChange`, `timeUpdate` at 0.5s interval, `playToEnd`, track/rate changes).
- Progress `src/player/progress.ts`: AsyncStorage `cine.progress.<mediaId>` storing position, duration, completed, updatedAt; saved every 5s while playing, on pause, on unmount, and completed at end; reopening resumes unless completed or within 5s of start / 10s of end. Flat shape ready for a future sync layer. Opening details never writes progress.
- Formats actually tested: MP4 (H.264/AAC) over HTTP with range requests, served locally to headless Chromium because this VM's Chromium cannot tunnel to the public internet (the same public MP4 downloads fine with curl; Google's sample bucket now returns 403). HLS was attempted in the same browser and could not load for the same network reason, and desktop Chrome has no native HLS anyway; HLS remains a native-platform capability via `contentType: 'hls'`, untested here. Subtitle/audio track selection is implemented against the real API but untested: the test file exposes no tracks and web expo-video reports none.
- Tests actually run: typecheck, lint, web export passed. Headless Chromium 390×844, Arabic preset, generated 60s MP4: autoplay playing verified (time advanced), controls screenshot, seek bar click to 50% landed at 30.5s, settings sheet screenshot, 1.5x applied (video playbackRate 1.5), pause verified, progress record written (32.7s/60s), reopening resumed near the saved position, invalid source showed the Arabic error state with Retry. Screenshots `~/workspace/your_files/CINE-player-*.png` inspected; two issues found and fixed (web video element kept intrinsic size and overflowed instead of letterboxing; tap layer duplicated the play/pause accessibility label). No Android/iOS hardware here: native playback, fullscreen, track selection, and Arabic subtitle rendering remain unobserved.
- Remaining: a real data source to supply watch/episode sources (until then Watch keeps its unavailable notice), episode queue next/previous controls, downloads local-file entry, native device verification incl. HLS and subtitle/audio tracks.

## Tablet and TV support (2026-12-12)

Tablet layouts are implemented and verified on web. Android TV / Google TV
compatibility is NOT claimed: see the honest status below.

### Responsive system

- `src/theme/responsive.ts`: width classes phone < 600, tablet 600–1023,
  large >= 1024; `useResponsive()` exposes device class, rail visibility,
  available width (window minus rail for tab scenes; stack screens opt out
  with `{ inTabs: false }`), content max width (1100, 1280 at >= 1440),
  poster/collection widths, grid columns, section title size, details
  column/hero sizes and bottom clearance. TV is detected by capability
  (`Platform.isTV`), never by width alone.

### Tablet navigation

- At width >= 768 (and always when `Platform.isTV`), the floating bottom
  capsule is replaced by a compact vertical glass navigation rail
  (76 wide, vertically centred) at the reading-start side: left in
  English, right in Arabic. Same four tabs, icons, labels and tab events;
  active item gets the indicator pill. Tab scenes leave a 100px inset at
  the start side so nothing hides under the rail, and bottom clearance
  drops from 112 to 32. Phone layout is unchanged (capsule, keyboard hide).

### Tablet layouts

- Home: content cap 1100/1280, posters 156 tablet / 176 large (128 phone),
  collection cards 360/400, Featured art 21:9 and larger title off-phone,
  section titles 20/22.
- Search and genre results: poster grid 3 / 4 / 6 / 7 columns by available
  width (<600 / 600+ / 900+ / 1280+). Library genre grid 2 / 3 / 4 / 5.
  Filter and player settings sheets cap at 640 and centre.
- Details: hero up to 620 tall, poster 128 tablet / 144 large, title
  36/40, content column 960 tablet / 1100 large, Watch/Download row capped
  at 640 so buttons do not stretch, Related posters scale with class.
- Profile/settings columns stay capped (640–720) instead of stretching.

### Focus and remote readiness

- `src/components/FocusPressable.tsx` wraps Pressable with a visible
  keyboard/remote focus state: grey outline (2px, 3px on TV) plus slight
  scale, no layout shift. On web it is gated by input modality (Tab/arrow
  keys vs pointer), so mouse and touch never show a ring, keeping the
  owner's no-visible-focus-ring rule for touch. Applied to poster cards,
  search result cards (now tappable to details), genre cards and chips,
  selectors, tab/rail items, header glass buttons, Featured actions,
  profile/settings rows, details actions/back/read-more, season and
  episode controls, filter sheet controls, and all player controls
  including settings chips. Sheet backdrops and the player tap layer are
  excluded from tab order. Tab order follows visual order.
- `tvPreferredFocus` forwards `hasTVPreferredFocus` on native only (stock
  RN 0.88 Pressable types do not declare it; web would leak it to the DOM):
  set on the details Watch button and the player play/pause button.
- Player controls auto-hide after 6s instead of 3s when `Platform.isTV`.
- TV scaling when `Platform.isTV`: rail always, posters 200, collection
  cards 440, section titles 26, details hero 62% height up to 720, hero
  poster 160, hero title 44. Same screens, no duplicated TV UI.

### Android TV / Google TV: honest status

Not supported by this build, and not claimed. Stock Expo SDK 58 / React
Native 0.88 does not officially support Android TV: the standard Android
APK has no Leanback launcher entry, no TV banner, and core RN focus
handling is not the TV focus engine. `Platform.isTV` exists in core RN
and the layout/focus work above is readiness only. A real TV build needs,
in a dedicated native phase with hardware to test on:

1. Replace `react-native` with the `react-native-tvos` fork (matching the
   RN 0.88 base) or an Expo config plugin that patches toward it, and
   re-verify every native module (expo-video, expo-blur,
   expo-glass-effect, reanimated) against the fork.
2. Native Android TV declarations via config plugin / prebuild:
   `android.software.leanback` uses-feature (required=false if one APK
   serves phone and TV), `android.hardware.touchscreen` required=false,
   a Leanback launcher intent category
   (`android.intent.category.LEANBACK_LAUNCHER`) on the main activity,
   and a 320x180 TV banner drawable referenced as `android:banner`.
3. D-pad focus verification and tuning on a real Android TV / Google TV
   device or emulator: focus order, carousel focus scrolling, focus
   restore after details, player remote keys (play/pause, seek, back),
   and RTL focus direction in Arabic.
4. A TV build profile (EAS) producing the TV APK/AAB, plus Play Console
   TV form-factor declaration if publishing.

None of that was faked here: no leanback config was added unverified, and
`app.json` only keeps the already-present iOS `supportsTablet: true`.

### Tests actually run

- `npm run typecheck`: passed. `CI=1 npx expo lint`: passed, no warnings.
  Web export to `/tmp/cine-dist`: passed. Expo config resolves.
- Headless Chromium, Arabic preset, screenshots inspected
  (`~/workspace/your_files/CINE-tablet-*.png`): tablet portrait 834x1112
  Home (rail right in RTL, content clear of it, larger posters), tablet
  landscape 1180x820 Home and movie details (larger hero/poster/title,
  capped action row), phone 390x844 Home (capsule unchanged), large
  1600x900 Library (5 genre columns, rail), English 1180x820 Search with
  results (rail left in LTR, 6 poster columns).
- Keyboard focus verified in browser: Tabbing through Home moved focus in
  visual order and the focused poster (Paper Moons) showed the grey
  outline; pointer use shows no ring by modality gating.
- Not tested: iPad/Android tablet hardware, any TV hardware or emulator,
  remote/D-pad navigation, native focus behaviour. Those remain open
  until devices exist.

## Player settings menu final refinement (2026-12-12)

- Settings panel rebuilt as a clean vertical list with **no visible X/close button** (the `playerClose` string was removed). Header shows only the sliders icon + localized "Settings" (الإعدادات). Four full-width rows with icons, current values, separators, and direction-aware chevrons: Playback Speed, Subtitles, Audio Track, Video Quality. Dark glass monochrome, grey accent kept.
- Each row opens a secondary selection view inside the same panel (back chevron + setting title, checkmark on the selected value, selecting applies and returns to the main list): speeds 0.5–2x; subtitles Off + real `availableSubtitleTracks` only (honest "No subtitle tracks" note when none); audio real `availableAudioTracks` only (honest empty state); quality offers only **Auto** with checkmark — expo-video exposes no selectable quality tracks, so no levels are invented. The bottom subtitles button opens the panel directly on the subtitles view.
- Dismissal without a close button: tap outside, swipe down on the header/grab-handle area only (PanResponder with capture; scrolling a selection list cannot dismiss), Android hardware Back via `BackHandler` (selection view first, then panel — also covers TV remote Back), and Escape on web with the same order.
- Responsive: phone bottom sheet with rounded top corners and grab handle; >=768px a centred floating panel (max-width 480, all corners rounded). Rows/selection use `FocusPressable` (focusScale 1) so keyboard/remote focus states remain.
- i18n: `playerSettings` now "Settings"/الإعدادات, `playerSpeed` "Playback Speed"/سرعة التشغيل, `playerAudio` "Audio Track"/مسار الصوت, new `playerQuality`/`playerAuto` keys en+ar.
- Verified: typecheck, lint, web export passed. Headless Chromium 390×844, Arabic, locally served generated 60s MP4: main list screenshot shows no X and all four rows/values; speed view opened, 1.5x applied (element playbackRate 1.5) and returned to main; quality view shows Auto + checkmark only; Escape went selection → main → closed; outside tap closed; swipe-down on header closed. Screenshots `~/workspace/your_files/CINE-player-settings2-{main,speed,quality}.png` inspected. Hardware Back, touch swipe, and TV remote remain untested on real devices.

## Watch History (2026-12-12)

- Playback progress record extended with history metadata captured only when playback actually plays: title, kind, subtitle (S/E + episode title), year, media type, poster palette/motif or poster URL, and the played source URI for resume. PlayerRequest/openPlayer and the player route carry these optionally; details and episode entry points pass them. One record per mediaId (`cine.progress.<id>`), rewatch updates position + updatedAt, no duplicates; flat shape ready for future Firestore sync. Opening details never writes history.
- Dedicated history screen (`src/components/profile/WatchHistoryScreen.tsx`, route `/history`, existing Profile row unchanged, no icon tiles): poster rows sorted most recent first with title, episode subtitle, year · Movie/TV Show · localized last-watched date, progress bar and minutes-left or Completed when real progress exists. Tap resumes in the player from the saved position; ✕ removes one entry and its progress; Clear All asks confirmation (localized monochrome dialog). Minimal empty state retained. Arabic RTL and English LTR, capped column on tablet/desktop, FocusPressable rows.
- Verified: typecheck, lint, web export; headless Chromium Arabic with a locally generated MP4 played for real as a movie and as an episode (S1 E3) — both records written with metadata, history list showed both most-recent-first, clear confirmation shown and cancelled, removing the episode left the movie. Screenshots CINE-history-list/clear/removed.png. Native hardware untested; no Firebase.

## Android TV build (2026-12-12)

- TV variant of the same codebase (standard RN 0.88; no react-native-tvos build matches Expo SDK 58): `CINE_TV=1` in app.config.js switches name to CINE TV, package com.cine.tv (installs beside phone com.cine.app), landscape; plugins/withAndroidTV.js adds Leanback uses-feature (required=false), touchscreen required=false, LEANBACK_LAUNCHER intent-filter beside LAUNCHER, android:banner @drawable/tv_banner (assets/tv-banner.png 320x180). Phone/web config unchanged without the env flag.
- Verified locally: expo config for both variants; `CINE_TV=1 npx expo prebuild --platform android` generated manifest containing leanback feature, banner, LEANBACK_LAUNCHER, landscape. Focus system (FocusPressable, rail, Platform.isTV scaling, tvPreferredFocus on Watch/player) already in place.
- Repo: private github.com/alidevbas/CINE. Workflow .github/workflows/build-tv-apk.yml (Node 20, JDK 17, prebuild TV variant, assembleRelease debug-signed for sideload, APK artifact).
- BLOCKED 2026-12-12: GitHub Actions run 48957467478 did not start — account billing/spending limit ("recent account payments have failed or your spending limit needs to be increased"). Local Gradle build also unavailable in the assistant VM (daemon process killed by sandbox). No APK produced yet; once billing is fixed, dispatch the workflow and sideload the artifact APK on the TV. D-pad behaviour on real TV hardware remains untested.

## Desktop phase 1 — architecture + proof of concept (2026-12-12)

### Decision: Tauri v2 over Electron
- Tauri v2 wraps the existing Expo web export (same UI, data, i18n, watch
  history and player code) in the OS webview: installers of a few MB,
  native window/fullscreen/menus, no second bundled Chromium, Rust shell
  with a small attack surface and capability-based permissions.
- Electron would give identical Chromium rendering and video behaviour on
  every OS, at the cost of ~150MB+ installers, higher memory use, and a
  second runtime to maintain. Rejected for a personal catalog app.
- Honest tradeoff: system webviews differ per OS — WebView2 (Windows,
  Chromium-based, HLS needs MSE/hls.js), WKWebView (macOS, native HLS),
  WebKitGTK (Linux, codec/HLS support depends on installed GStreamer
  plugins). Video format support must be verified per OS in phase 2;
  MP4/H.264 is the safe common denominator. No platform is claimed
  supported until its installer is built and tested.

### POC implemented
- Desktop sidebar: at >=1200px the navigation rail expands to a 224px
  sidebar with icon+label rows (Home/Search/Library/Profile, no Explore)
  and a collapse toggle back to the 76px rail; state persisted in
  AsyncStorage (`cine.sidebarCollapsed`, src/theme/sidebar.ts) and the
  responsive content offset follows it, so nothing hides underneath.
  RTL: sidebar sits at the reading-start side (right in Arabic).
- Player keyboard shortcuts on web/desktop: Space/K play-pause,
  Left/Right seek -/+10s, F fullscreen, M mute, Escape closes settings
  (existing). Guarded: typing in inputs/textareas/contentEditable is
  never hijacked, and shortcuts pause while the settings panel is open.
- Tauri scaffold `src-tauri/`: Cargo.toml (tauri 2), minimal Rust
  main/lib, tauri.conf.json (productName CINE, identifier
  com.cine.desktop, window 1280x800 min 900x600, dark theme, frontendDist
  ../dist, beforeBuildCommand exports the Expo web build), bundle targets
  nsis+msi (Windows), dmg+app (macOS), appimage+deb (Linux), generated
  dark CINE icons (32/128/256/512 PNG), default capability (core only).
- `.github/workflows/build-desktop.yml`: matrix windows/macos/ubuntu-22.04
  with tauri-action, unsigned installer artifacts. Written only — NOT
  run in this phase (TV APK build was in flight; repo visibility was
  changing). No push was made for this phase.

### Build instructions (phase 2)
1. `npm ci && npx expo export --platform web --output-dir dist`
2. Install Rust (rustup) + Tauri prerequisites per OS (WebView2 on
   Windows, Xcode CLT on macOS, webkit2gtk-4.1 dev libs on Linux).
3. `npx @tauri-apps/cli build` (or dispatch build-desktop.yml).
4. Signing for distribution: Windows needs an Authenticode code-signing
   certificate (SmartScreen reputation); macOS needs Apple Developer ID
   signing + notarization or Gatekeeper blocks the app; Linux AppImage
   runs unsigned, deb is installable directly.

### Verified
- typecheck, lint, web export pass; tauri.conf.json/capabilities JSON
  valid. No Rust toolchain in this VM, so `cargo check` and any real
  installer build were NOT run — desktop binaries do not exist yet.
- Headless Chromium 1440x900 Arabic screenshots inspected:
  CINE-desktop-home.png (expanded sidebar right in RTL, labels, collapse
  row) and CINE-desktop-collapsed.png (toggle shrinks to rail, content
  reflows). Player shortcuts implemented but not exercised with a real
  desktop binary.
- Remaining phases: run desktop workflow, test installers + video/HLS
  per OS, native menus, window state persistence, downloads/file access
  via Tauri commands, signing/notarization, auto-update. Firebase/TMDB
  still not connected; no secrets in the client.

## Android TV APK built (2026-12-12)

- Repo was made public temporarily with owner approval to run free Actions
  (private-repo Actions blocked by account billing), then returned to
  private immediately after the artifact was secured.
- Workflow run 48957936977 (build-tv-apk.yml) succeeded in 22m14s.
- APK: CINE-TV-0.1.0.apk, 95 MB, SHA256
  00aab5a375ddf155027ddb823c32f4029611fa3cd9c835ad5394496cccd14291.
  Verified inside the APK binary manifest: package com.cine.tv,
  LEANBACK_LAUNCHER intent, android.software.leanback and
  android.hardware.touchscreen declarations, banner attribute present.
- Debug-signed release build for sideload testing only. No TV hardware
  here: D-pad/remote behaviour on a real Android TV / Google TV device
  remains the owner's test. Standard React Native focus system, not
  react-native-tvos (no fork build matches Expo SDK 58 / RN 0.88).

## Desktop Advanced Liquid Glass (2026-12-12)

- Three named glass materials in `src/theme/tokens.ts` (`glass.materials`): subtle (secondary/header controls), standard (sidebar, search fields, toolbars), premium (player settings, filter sheet, dialogs/menus). Each level carries tint, fallback, border, per-platform blur, top-sheen opacity, inset-highlight opacity, layered shadow (offset/radius/opacity) and web saturate. Existing role levels (floating/interactive/overlay/subtle) kept so phone/tablet/TV rendering is unchanged; `GlassSurface` variants `standard`/`premium` added, `control` maps to standard and `sheet` to premium.
- Web: `backdrop-filter: blur + saturate` per level with translucent fallback and layered `box-shadow` (inset top highlight, inset bottom shade, outer soft shadow). Native: expo-blur / iOS 26 Liquid Glass unchanged, plus per-level shadow. No colours added; grey accent #B8B8B8 kept, artwork untouched, no glass on poster cards.
- Sidebar (desktop): standard glass, animated expand/collapse width (280ms, instant under reduce-motion), hover feedback on items (web), focus states preserved. Poster cards: web-only hover elevation (translateY -4, scale 1.02, 220ms) via `FocusPressable hoverLift`. Player controls fade in/out (240ms, instant under reduce-motion), unmounted and non-touchable once hidden.
- Verified: typecheck, lint, web export; headless Chromium 1440×900 Arabic screenshots of Home (expanded sidebar), poster hover, and player settings premium glass over bright test video — readable, blur and depth visible. Limits: Tauri installers still unbuilt (no Rust here), per-OS webview blur/codec differences untested on real Windows/macOS/Linux; local commit only, not pushed (private repo, GitHub billing).

## Episode cards + per-episode downloads (2026-12-12)

- TV details episodes are now visual horizontal cards: 16:9 thumbnail (episode stillUrl image, PosterArt placeholder otherwise), play overlay only when a real source exists (opens player with series/season/episode identity and progress), S01 E01 code, title, runtime/air date, 2-line overview, and an individual Download button on the end side. Responsive thumbnail widths phone/tablet/desktop, RTL mirrored, hover/focus states, monochrome glass. Season selector swaps the episode list per season. Cast section hidden: no cast data exists, none faked.
- Episode model extended: stillUrl, overview, downloadSource. Preview catalogue still carries no seasons/episodes/sources, so production shows the honest empty state until a data source connects; cards appear automatically when it does.
- Download manager `src/downloads/manager.ts` (expo-file-system installed): native real resumable downloads via legacy createDownloadResumable into documentDirectory/downloads with pause/resume/cancel and callback progress; records persist in AsyncStorage (cine.downloads.v1), interrupted downloads restore as paused; completed native files open in the player. Web fallback: fetch with real byte progress handed to the browser as a file download (pause aborts, resume restarts; no in-app local copy on web). States: queued/downloading/paused/completed/failed; disabled with explanation when no downloadSource. Downloads screen lists real records with size, progress and actions.
- Verified: typecheck, lint, web export. Temporary local fixture (reverted before shipping; bundle checked clean of fixture strings) in headless Chromium Arabic phone + desktop: cards, season switch to S02 E01, real web download of a local MP4 completed with persisted record. Native download/pause/resume untested on hardware.

## Live Catalogue Integration — `iraq.starnetcloud.online` (2026-12-12)

- Connected CINE directly to the owner's live catalogue API at `https://iraq.starnetcloud.online` while preserving 100% of CINE's Dark Black Monochrome design, Liquid Glass surfaces, and 4-tab layout (no third-party branding or ISP subscription panels).
- Zero hosted middleware required: Android APK, Android TV APK (`com.cine.tv`), and iOS connect directly to `https://iraq.starnetcloud.online` (`credentials: 'include'` plus native `Set-Cookie` forwarding for `Image`, `expo-video` Media3/AVPlayer, and `expo-file-system` resumable downloads). For local browser testing on `localhost` where browser CORS applies, `scripts/dev_proxy.py` (`npm run proxy`, port 8787) proxies requests and rewrites session cookies locally without external hosting.
- Added `src/api/starnet.ts`, `src/data/catalogue.tsx`, and `src/components/auth/SignInScreen.tsx`: CINE monochrome sign-in gate (`/api/login`, `/api/me`, `/api/logout`) with automatic session restoration, live VOD & series catalogue (`/api/vod/categories`, `/api/vod/streams`, `/api/series/categories`, `/api/series`), on-demand series seasons/episodes (`/api/series-info`), proxied + direct fallback poster artwork (`/api/poster`), watchlist sync (`/api/library/favorite`), and stream resolution (`/api/play`) with automatic fallback (`remux` -> `aac=1` -> `url` -> `direct`), per-title/per-episode downloads, and remote progress sync (`/api/library/progress`).

## View All collections (2026-12-12)

Every Home section with a full collection now has a working "See All"
action with real navigation and real data. No fake buttons.

### Routes

`/collection/[key]` (`app/collection/[key].tsx`) renders one shared screen
for every collection. Unknown keys show a "Collection not found" state.

| Home section | Route | Source order |
| --- | --- | --- |
| Latest Movies | `/collection/latest-movies` | newest added first |
| Latest TV Shows | `/collection/latest-tv` | newest added first |
| Trending Movies | `/collection/trending-movies` | popularity (source order) |
| Trending TV Shows | `/collection/trending-tv` | popularity (source order) |
| Top Rated (Movies selected) | `/collection/top-rated-movies` | rating descending |
| Top Rated (TV Shows selected) | `/collection/top-rated-tv` | rating descending |
| Collections | `/library` | existing Library genre grid (all genres) |
| Genres | `/library` | existing Library genre grid (all genres) |

Collections and Genres use the Library grid because that grid already lists
every genre the source returns; a second listing page would duplicate it.
Featured has no See All: the source exposes one featured title, not a
larger collection. Upcoming has no See All: the current Home does not render
an Upcoming section, and the source carries no future release dates to fill
one honestly.

### Reusable pieces

- `src/data/collections.ts`: `CollectionKey`, `CollectionSpec` (title key,
  media type, default sort, offered sorts), `COLLECTION_SPECS`,
  `getCollectionSpec`, `dedupeTitles`, `sortTitles`. Data and layout stay
  separate: the spec says what a collection is, the screen renders it.
- `src/components/collections/CollectionScreen.tsx`: shared page with back
  navigation, section title, title count, sort chips, responsive poster
  grid (same `MediaPoster` card as Home, Search, Library and genre
  results), loading, empty, error with retry, and an end-of-list note.
- `src/data/catalogue.tsx`: `getCollectionTitles(key)` returns the complete,
  deduplicated, ordered list per key. `buildCatalogue` now builds the full
  ordered lists first (`latest…Full`, `trending…Full`, `topRated…Full`) and
  Home takes the first 24 of each, so Home and a View All page read the same
  order from one source of truth. Home Trending now uses the popularity
  order instead of the old "latest ten moved to the end" shuffle.

### Pagination and data honesty

The StarNet endpoints `/api/vod/streams` and `/api/series` return every row
in one response; the API exposes no page, offset or limit parameter. The
app already loads those full lists for Home, Search and Library. So a
collection page pages the complete list on the client: `PAGE_SIZE = 36`
cards are rendered, and `onEndReached` (threshold 0.6) reveals the next 36
until the list ends. The grid therefore grows progressively and never mounts
thousands of cards at once. Items are deduplicated by id.

This means "all" is genuinely all titles the source returned, not a larger
hardcoded array. It is not proof that the source catalogue is complete:
whatever the provider omits from `/api/vod/streams` and `/api/series`
cannot appear, and no page claims otherwise.

### Filters and navigation

- Sort chips (Popularity, Rating, Release Date) on every collection page.
  Release date sorts by release year, because rows carry a year but no full
  release date. Changing the sort resets paging to the first page.
- No All / Movies / TV Shows filter: every current collection is a single
  media type, so the control would do nothing. Type filtering stays on
  Library genre results, where the source mixes movies and series.
- Poster taps keep using `MediaPoster`, so movies open `/movie/[id]` and TV
  shows open `/tv/[id]` with the real content ids.

### Responsive and i18n

Grid columns follow `posterColumns` (3 phone, 4 tablet 600+, 6 at 900+, 7
at 1280+), content capped by `contentMaxWidth`, and TV keeps the 200px
poster size. Stack screens skip the rail offset, matching genre results.
The page follows `useLanguage`, so Arabic is right-to-left with a flipped
back chevron and translated title, count, sort labels, empty and end text.
All cards use `FocusPressable` for keyboard and remote focus states.

New strings: `endOfCollection`, `collectionNotFound` (English and Arabic).

### Tests actually run

- `npx tsc --noEmit`: passed.
- `CI=1 npx expo lint`: 3 errors remain, all pre-existing in
  `src/components/details/MovieDetailsScreen.tsx` (react-hooks
  preserve-manual-memoization); no error in the new files.
- `npx expo export --platform web`: passed, the collection route bundles.

### Not verified

- Live navigation was not driven in a browser or on a device. The app is
  behind the sign-in gate and this environment has no owner credentials,
  so the collection page could not be opened against real data.
- Infinite scrolling, sort switching, RTL grid, TV focus order and the
  poster-to-details hop on a View All page are implemented but not observed.
- No device, tablet or TV hardware test was run.

## Episode play button and one play icon across CINE (2026-12-12)

The TV episode cards carried a text glyph (`▶`) over a flat dark scrim.
That is gone. Play is now one Lucide glyph everywhere, and episode cards
carry a proper circular Liquid Glass button.

### Icon source

- Added `lucide-react-native` 1.91.0, imported per icon
  (`lucide-react-native/icons/play`, `.../pause`) so the bundle carries two
  paths, not the whole icon set. The web export bundles cleanly.
- New `src/components/icons/PlayIcon.tsx` exposes `PlayIcon` and `PauseIcon`
  with one stroke weight (2), explicit color, and an optional `filled` body.
  Every play/pause control in the app goes through it; no hand-drawn
  triangle, CSS shape or text character remains.

### Episode card (`src/components/details/TvDetailsScreen.tsx`)

- The full-thumbnail scrim was removed, so the still stays recognizable.
- Centered 44px circle: `GlassSurface` control material (subtle dark glass),
  thin 1px light border, exact 22px radius, Play icon at 20px with even
  12px padding. Hover lightens the border and scales 1.06; press scales
  0.96 and dims; nothing glows.
- The thumbnail stays one focus target: the circle is pointer-transparent
  decoration inside the existing `FocusPressable`, so tap, Enter/Space and
  remote OK all open the same episode. Label is now
  "Play S01 E01 · Episode title".
- The button renders only after `/api/play` confirmed a source (per-card
  resolution, cached in the existing promise cache, so the click reuses the
  result instantly). If the source is null or the request fails, no play
  button is shown and the card is disabled instead of failing on press.
- Playback still uses the resolved `watchSource`, and the episode's raw
  stream id, extension, season and episode numbers are untouched.

### Consistency sweep

- Movie/TV details Watch button: Lucide Play (filled, dark) replaces the
  hand-drawn triangle.
- Player transport: Lucide Play/Pause at 28px, filled, on the same 72px
  glass primary control.
- Download cards: play/pause delegate to the same icons, so Downloads and
  the player match.
- Design tokens, glass levels, monochrome palette and RTL rules unchanged;
  play/pause are never mirrored.

### Tests actually run

- `npx tsc --noEmit`: passed.
- `CI=1 npx expo lint`: only the 3 pre-existing
  `react-hooks/preserve-manual-memoization` errors in
  `MovieDetailsScreen.tsx`; nothing from the new or edited files.
- `CI=1 npx expo export --platform web`: passed.

### Not verified

- No signed-in browser session was available here, so the episode card was
  not observed against live series data; the icon rendering, hover, press
  and source gating are implemented but not seen on screen.
- No device, tablet or TV hardware test was run for the new button.


## Offline downloads: playback fix and card redesign (2026-12-12)

Owner report: downloaded videos could not be played. The download pipeline was
audited and rewritten; the Downloads screen was rebuilt around reusable cards.

### Defects found in the old pipeline

1. A download was marked Completed as soon as the request finished. Providers
   answer a failed or expired stream with an HTML or JSON error page and a 200
   status, so that page was saved as `.mp4`, marked Completed, and the player
   then failed to decode it.
2. The file extension came from the last URL segment, not from the content
   type, so a stream without a clean extension could be stored under a
   container the player cannot decode.
3. Nothing checked the file on disk: no existence check, no size check, and no
   check when the player was opened, so a deleted or emptied file still showed
   as Completed and Play opened a player that could only show an error.
4. On startup, records were loaded but never reconciled with the disk.
5. Cancel or remove of a paused download deleted the record but left the
   partial file in storage for ever (the path was only saved on completion).
6. On Web the record was marked Completed although the app keeps no local
   copy, and the card still offered a Play button that did nothing.
7. Records carried only a title and a subtitle line, so the cards could not
   show the year, the series, the season or the episode, and offline playback
   had no artwork or media type after a restart.

### New download manager (`src/downloads/manager.ts`)

- `DownloadRecord` now carries typed metadata: media type, year, poster and raw
  poster, palette, motif, series id and title, season and episode number,
  episode title, episode still, runtime and container. Everything the card and
  the offline player need is stored locally, so no request is needed to draw a
  card or to play a file.
- Storage moved to `cine.downloads.v2`. A `v1` record is migrated on first
  read (media type inferred from the id shape, in-flight items become paused).
- The target path inside `<documentDirectory>/downloads/` is written to the
  record before the bytes arrive. Cancel and delete therefore always remove
  the real file, including partial files.
- `finalize()` is the only code that may set Completed. It checks the file
  exists, has a real size above 4 KB, is not a document content type, and then
  re-checks after aligning the extension with the reported MIME type. A failed
  check produces `failed` with a stored reason (`http`, `network`, `empty`,
  `notVideo`, `fileMissing`).
- Speed is measured from our own byte samples every 500 ms and is never
  persisted. All percentages come from bytes actually received.
- `reconcile()` runs on startup: a completed record whose file is gone or empty
  becomes `failed` with `fileMissing`, and files inside our own downloads
  folder that no record points to are deleted. No file outside that folder is
  touched.
- `resolveLocalFile()` checks the saved URI before playback and marks the
  record failed if the file is missing.
- Web: the browser receives the file; the record is marked Completed with
  `deliveredToBrowser` and the card shows a note instead of an in-app Play
  button, because the app has no local copy to play.

### Offline playback path (`src/downloads/playback.ts`)

`playDownload(record)` checks the record and the file, then opens the existing
CINE player with `kind: 'local'` and a `file://` source, with no headers and no
network call. For an episode it passes the series title and `Sxx Exx` line.
Progress storage keeps the same `mediaId` as the streaming route, so resume
works for both. Movie details, TV episode rows and the new cards all use this
one function.

### Downloads screen and cards

- `src/components/downloads/DownloadsScreen.tsx`: back navigation, title, real
  download count, total size of verified files, free device space when the
  platform reports it, All / Movies / TV Shows filter (existing
  `ContentTypeSelector`), movies as cards, episodes grouped under their series
  with expand and collapse.
- `src/components/downloads/DownloadCard.tsx` (reusable): poster or episode
  still with rounded corners, title, year, media type, runtime for episodes,
  file size and download date, status line, and on the end side a Play button
  and a three-dot menu. Active downloads show the real percentage, real byte
  counts, the measured speed, and pause or resume plus cancel. Failed downloads
  show the stored reason, Retry, and Remove.
- The menu offers Details (correct movie or TV route from the stored ids) and
  Delete download. Delete asks for confirmation in a small dialog and removes
  the record and its managed file only.
- No card press deletes anything: only the menu, the dialog and the explicit
  action buttons change state.
- `src/components/downloads/DownloadIcons.tsx`: play, pause, more, trash,
  retry, close and chevron icons in the existing stroke style.
- `src/downloads/format.ts`: byte, date and speed formatting and the episode
  code helper. Sizes are real; missing values print as an em dash.

### Files changed

`src/downloads/manager.ts` (rewritten), `src/downloads/playback.ts` (new),
`src/downloads/format.ts` (new),
`src/components/downloads/DownloadsScreen.tsx` (rewritten),
`src/components/downloads/DownloadCard.tsx` (new),
`src/components/downloads/DownloadIcons.tsx` (new),
`src/components/downloads/DownloadButton.tsx` (plays the verified file, retries
a failed one), `src/components/details/DetailsShared.tsx`,
`src/components/details/MovieDetailsScreen.tsx`,
`src/components/details/TvDetailsScreen.tsx` (pass metadata on download, play
the verified file), `src/i18n/translations.ts` (Arabic and English strings).

### Tests actually run

- `npx tsc --noEmit`: passed. `npx expo export --platform web`: passed, and the
  bundle was scanned to confirm no temporary fixture string ships.
- `CI=1 npx expo lint`: 3 errors remain, all pre-existing in
  `src/components/details/MovieDetailsScreen.tsx`
  (react-hooks/preserve-manual-memoization). No error in the new files.
- Headless Chromium against a temporary local fixture (removed before
  shipping): English and Arabic phone at 390 wide, English desktop at 1440.
  Confirmed: header with real count and used size, All / Movies / TV Shows
  filter, completed movie card with Play and menu, active card with 33 percent
  and real byte line and measured speed, paused card with resume, failed
  episode card with its reason and Retry, series group with count and size and
  a working expand chevron, three-dot menu with Details and Delete download,
  and correct right-to-left order with a flipped back chevron in Arabic. One
  layout issue was found and fixed (the progress bar stretched across the whole
  desktop card) and one bidi issue (unit and label reordered in Arabic) was
  fixed by splitting labels and values into separate text nodes.

### Not verified

- No real download and no offline playback were observed on hardware. This
  environment has no signed-in catalogue session and no Android device control,
  so the `file://` play path, the disk verification and the startup
  reconciliation run only as code, not as observed behaviour. They must be
  checked on the phone with Wi-Fi off.
- Pause, resume, cancel, retry, delete and the missing-file recovery were not
  driven in the app either; only their rendering was seen.
- Web is not a local playback target: there the app hands the file to the
  browser and says so.
- TV focus states and the TV layout of the cards are implemented through the
  existing `FocusPressable` system but were not observed on a TV.


## Persistent cache, reliable loading and one icon family (2026-12-12)

Owner report: every visit felt like a first visit. Opening a title re-downloaded
the catalogue, returning to a recently opened title rebuilt the screen from
nothing, the first frame could show a missing or wrong poster, and the app mixed
Lucide icons, hand-drawn SVGs and text characters. This pass adds a persistent
cache, separates browsing from watching, makes artwork local-first, and moves
every icon onto Lucide.

### Cache architecture

- `src/cache/store.ts` is the one record store: `CacheRecord<T>` carries
  `savedAt`, `expiresAt` (fresh window) and `maxAgeAt` (hard limit). A small
  in-memory map is the read path; AsyncStorage is persistence. Concurrent
  requests for the same key share one in-flight promise, `force` bypasses the
  fresh window, and a failed refresh returns the stale value while it is inside
  the hard limit instead of throwing.
- Records live only under `cine.cache.v1.*`. Downloads (`cine.downloads.v2`),
  playback progress (`cine.progress.*`), browsing history (`cine.recent.v1`),
  the language choice and the session cookie/credentials use other prefixes, so
  cache cleanup cannot remove user data.
- Expiration windows:

  | Data | Fresh | Hard limit |
  | --- | --- | --- |
  | Catalogue (categories, movies, series list) | 3 hours | 7 days |
  | Series details (seasons and episodes) | 24 hours | 30 days |
  | API search (reserved for future endpoints) | 6 hours | 3 days |

- `src/cache/catalogue.ts` stores the raw catalogue payload and exposes
  `readCachedCatalogue`, `peekCachedCatalogue` and `loadCataloguePayload`.
- `src/cache/details.ts` stores `LoadedSeriesInfo` per raw series id and exposes
  a synchronous `peekCachedSeriesDetails` for a spinner-free first paint after
  boot hydration.
- `src/cache/manager.ts` initializes the cache at boot, reports a truthful
  summary (records, bytes, image files/bytes, catalogue timestamp), formats byte
  sizes, and clears the cache. It also trims the per-series namespace to the
  150 most recently opened series, so long browsing cannot grow storage forever.
- **Player orientation fix**: `src/components/player/PlayerScreen.tsx` now tracks
  device orientation via `useWindowDimensions`/`useMemo` and adapts the VideoView
  and custom control layout between portrait and landscape. In landscape the video
  fills the screen, controls shift to the right side so they never obscure the
  content, and the top bar, transport, and bottom bar all reposition accordingly.
  No raw Expo player interface is ever shown; the CINE custom UI remains the only
  visible playback interface in both orientations. Playback state (position,
  rate, subtitles, audio track) is preserved across rotation. Verified by lint and
  TypeScript compilation; runtime verification on device is pending.
- `hydrateCacheNamespace('series.')` warms the details records at boot; the
  catalogue is read on the first signed-in render.

### First paint and background refresh

- `CatalogueProvider` now paints the persisted catalogue before asking the
  network. `startContent()` reads the cached payload, applies it, sets
  `loading` to false, and only calls the API when the record is outside its
  fresh window. A stale record stays on screen while the refresh runs, so there
  is no full-screen loader when content already exists.
- A successful response replaces the cached payload and updates
  `catalogueUpdatedAt`; the Refresh action in Settings forces the same path.
- If the network fails, the last payload remains usable until its hard limit,
  and `catalogueError` is only surfaced when there is nothing to display.
- Cold start while the device is offline: when `/api/me` fails with a
  reachability error (status 0) and saved credentials exist, session restore
  starts on the cached catalogue instead of the sign-in gate. Live actions still
  fail and say so; nothing is fabricated.

### Browsing history is not watch history

- `src/cache/recent.ts` stores recently viewed titles under `cine.recent.v1`,
  one entry per id, newest first, capped at 40. It keeps type, title, year,
  rating, genre, ids, container, overview, proxied and raw poster/backdrop,
  palette and motif.
- Opening Movie or TV details records a recent view. It does not write playback
  progress, so a title can appear in "Recently viewed" without appearing in
  Watch History.
- `findTitleById` falls back to the recent record, which is what makes a repeat
  open instant even before the catalogue request finishes.
- Home shows a "Recently viewed" row when such records exist. Watch History
  still comes only from `src/player/progress.ts`.
- Watch History artwork also uses the recent record as a last-resort poster
  source for entries written before records carried an image path.

### Details screens and loading states

- A new `DetailsLoadingState` mirrors the hero, poster and text proportions
  instead of returning an empty black screen. It is only used when neither the
  catalogue nor browsing history knows the id.
- TV details seeds `loadedState` from the synchronous cached series record, so a
  previously opened series shows its seasons immediately and refreshes in the
  background. A failed refresh keeps the last complete season list.
- Home uses a cinematic skeleton (featured card and poster rows, stable aspect
  ratios, one slow opacity breath). Search shows an activity indicator while
  the catalogue is still loading instead of claiming "no results".
- Collections, View All, genre results and Downloads keep their existing
  content-aware conditions; no screen shows a full-screen loader when cached
  content is present.

### Playback progress

The existing player pipeline in `src/player/progress.ts` remains the only writer
of watch history. It saves periodically, on pause, on exit and at the end;
restores the last position for movies and episodes; ignores a position under
5 seconds or within 10 seconds of the end; and marks completion explicitly.
Browsing a details page never touches it.

### Persistent image cache

- `src/cache/images.ts` caches posters, backdrops, episode stills and profile
  artwork as files in `<cache>/cine-images/` on native. It is disabled on web,
  where the browser's HTTP cache does the same job.
- File names are stable hashes of the image URL plus its extension. The index is
  scanned once at boot, so `getCachedImageUriSync` can return a local URI during
  render with no async gap.
- Downloads send the session cookie only for the CINE API host, are deduplicated
  in flight, and run at most three at a time.
- The cache is bounded at 120 files / 80 MB. Eviction is least-recently-modified
  first and only touches the `cine-images` directory. It never touches the
  downloads folder.
- `PosterArt` paints the monochrome title motif underneath, then fades the image
  over it. It prefers the local file, falls back to the remote URL, then to the
  raw fallback URL, then to the motif. A stale local file that fails to decode is
  dropped once and retried from the network. Because the motif is derived from
  the title's own id/palette and the fallback chain never crosses titles, a
  missing URL can never show another title's artwork.

### One icon family

- `src/components/icons/index.tsx` wraps Lucide per-icon imports with shared
  defaults: 20 px, stroke 1.9, monochrome, optional filled body for small stars
  and play/pause. `iconSizes` defines small 16, standard 20, navigation 22 and
  prominent 26. Inline rating stars use 13 so they sit inside a caption line.
- `TabIcon`, `ProfileIcons`, `DownloadIcons` and the player now render those
  wrappers. Text draws (`★ ✕ ‹ › ✓`) and the hand-drawn player SVG paths were
  removed; the only remaining SVG in the app is decorative gradient/motif art
  (poster placeholders, glass sheen, hero fade), not iconography.
- Icon-only buttons keep accessibility labels; navigation is 24 px on the
  existing token scale; RTL flips directional chevrons only.

### Cache manager in Settings

Settings gains a Storage & cache group: cached poster count and size, catalogue
timestamp, Refresh catalogue, and Clear cache. Clearing asks for a second tap,
removes only `cine.cache.v1.*` records and the `cine-images` directory, then
refreshes the summary. Downloads, saved positions, watch history, recently
viewed titles, language and session are deliberately kept.

### Files changed

New: `src/cache/store.ts`, `src/cache/catalogue.ts`, `src/cache/details.ts`,
`src/cache/recent.ts`, `src/cache/images.ts`, `src/cache/manager.ts`,
`src/components/icons/index.tsx`.

Rewritten or integrated: `src/data/catalogue.tsx` (cache-first catalogue,
recents, cached series details), `src/components/home/PosterArt.tsx`
(cache-first artwork), `src/components/home/HomeStates.tsx` (skeleton),
`src/components/home/HomeScreen.tsx` (Recently viewed row),
`src/components/details/DetailsShared.tsx` (skeleton + Lucide),
`src/components/details/MovieDetailsScreen.tsx` and `TvDetailsScreen.tsx`
(recent recording, cached seasons, skeleton), `src/api/starnet.ts` (request
timeout, offline session start), `src/components/profile/ProfileSubpages.tsx`
(cache panel), `src/components/navigation/TabIcon.tsx`,
`src/profile/ProfileIcons.tsx`, `src/components/downloads/DownloadIcons.tsx`,
`src/components/player/PlayerScreen.tsx`, `SectionHeader`, `MediaCarousel`,
`FeaturedContent`, `CollectionCard`, `SearchScreen`, `LibraryScreen`,
`GenreResultsScreen`, `CollectionScreen`, `DownloadsScreen`,
`WatchHistoryScreen` (icons and glyph removal), `src/i18n/translations.ts`
(cache and recent strings in Arabic and English).

### Tests actually run

- `npx tsc --noEmit`: passed.
- `CI=1 npx expo lint`: passed with no errors or warnings.
- `CI=1 npx expo export --platform web`: passed; all routes bundled, including
  the player and settings chunks.
- The dev Metro server (8081) and the local API proxy (8787) were left running.

### Scenario status

1. First open with an empty cache: skeleton renders and the catalogue is
   persisted on success. Code path checked; live API not observed.
2. Reopen: cached catalogue paints first, then a stale refresh replaces it.
   Code path checked; timing not observed.
3. TV and episodes: cached series details paint seasons immediately; refresh
   happens in the background. Code path checked.
4. Fast navigation between titles: in-flight requests are deduplicated and
   details are keyed per series. Code path checked.
5. Offline cached details: stale data is served inside its hard limit and an
   offline restart starts from the cache when credentials exist. Not observed on
   a device.
6. Cached posters survive a restart: native file index is scanned at boot. Not
   observed on a device.
7. Restart persistence: AsyncStorage records survive a reload. Not observed.
8. Stale refresh: 3-hour catalogue and 24-hour series windows with stale
   fallback. Not observed.
9. Missing or invalid poster URLs: motif plus one fallback attempt, never a
   crash. Rendering checked by code; not observed against a live URL.
10. No wrong poster on another title: artwork props are per item and the cache
    key is the exact URL, so a miss cannot borrow another title's image.
11. Icon consistency: all app icons are Lucide wrappers; the Unicode glyph and
    hand-drawn icon scan returns no matches.
12. Mobile, tablet, desktop and Android TV: responsive sizes are preserved; only
    the web export was run, no device or TV was available.
13. Arabic RTL and English LTR: strings added in both languages; directional
    chevrons flip; the signed-in layout was not visually observed.

### Not verified

- No signed-in catalogue session is available in this environment, so every
  signed-in behaviour above (first paint order, background refresh, restart
  persistence, offline start, cache clearing, image downloads) is implemented
  and compiled but not observed at runtime.
- The native image cache does not run on web by design; web uses the browser's
  HTTP cache.
- No Android phone, tablet or TV hardware was available for this pass.
- Search, collections and genre results are computed locally from the cached
  catalogue, so there is no separate search endpoint response to cache; the
  search TTL entry is reserved for future server-side search.


## Watch History artwork + dismissal system (2026-12-12)

Owner report: posters were missing in Watch History; traditional X close
buttons should go.

### Why history posters were missing

1. A record saved only `posterUrl`, the proxy URL that existed when playback
   started. It had no direct image path, so a different base, a dead proxy or
   an offline device left nothing to fall back to.
2. Episodes saved the series poster only. No still, no series title, no season
   or episode number, so an episode card could not show an episode thumbnail.
3. Image requests carry the session cookie. After a restart the cookie may not
   be loaded when the history screen paints, so the first request can fail and
   the card fell straight to the grey motif with no retry.
4. Nothing connected history to the existing image cache, so every visit and
   every restart downloaded the same poster again.

### Data now stored with each record

`src/player/progress.ts` and `src/player/types.ts` (`PlayerArtwork`) added:
`rawPosterUrl` (stable direct path), `stillUrl`, `rawStillUrl`, `seriesTitle`,
`seasonNumber`, `episodeNumber`, `episodeTitle`, `episodeId`.

`openPlayer` serialises `artwork` as one route param, `app/player.tsx` parses
it, and `PlayerScreen` writes it into the progress record. Movie details, TV
episode rows and local download playback all pass it. Watch History passes it
back when it resumes, so a resumed entry keeps its artwork.

### Image resolution order (history card)

1. Episode still: proxy URL built from `rawStillUrl`, else the stored
   `stillUrl`.
2. Series poster: built from `rawPosterUrl`, else the stored `posterUrl`.
3. The catalogue's most recent view of the same title
   (`src/cache/recent.ts`). For an episode the series id is read from the
   media id (`ser-12-s2e3` -> `ser-12`). This recovers artwork for history
   written before records carried an image path.
4. The monochrome motif, painted underneath by `PosterArt`.

Every image goes through the existing cache (`src/cache/images.ts`) that
`PosterArt` already uses: the motif draws first, the cached file fades over
it, so there is no empty frame and no flicker. A cached file that fails to
decode is dropped for that render and the network URL is tried once.

### History card design

`src/components/profile/WatchHistoryScreen.tsx`: poster 56x84 for a movie,
episode still 96x54 for a TV episode, series title as the heading, `Sxx Exx`
and the episode title on the second line, compact `DD/MM/YYYY` date so the
meta line never clips, movie or TV label, year, minutes left or Completed,
progress bar, a Play button only when a usable source exists (local file or
saved stream), and a three-dot menu with Resume and Remove from history. The
X is gone from the card. The card body still resumes on tap.

### Dismissal system

New `src/components/dismiss/usePanelDismiss.ts`:
- `useDismissOnBack(active, onDismiss)`: Android and Android TV hardware Back,
  plus Escape on web and desktop.
- `useSwipeDownDismiss(onDismiss)`: downward swipe with a 64px or 0.6 velocity
  threshold, applied to the grab handle or header only so scrolling content
  never closes the surface. The offset follows the finger, so nothing animates
  and reduce motion changes nothing.

Applied to: Library filter sheet (outside tap, Back, Escape, swipe on the
handle), Downloads card menu and delete dialog (outside tap, Back, Escape),
Watch History actions menu (same) and the Clear All dialog (now with a real
outside-tap backdrop, Back and Escape).

X audit (`grep ✕` over `src` and `app`): no text X remains. History cards and
download buttons use the shared stroke icons (play, pause, more, trash, retry,
chevron). Clear controls in Search and Library use icons as well. The player
settings panel still has no visible close control, and its dismissal was not
touched: outside tap, swipe on its header, Back and Escape.

### Files changed

`src/components/profile/WatchHistoryScreen.tsx`,
`src/components/dismiss/usePanelDismiss.ts` (new),
`src/player/types.ts`, `src/player/progress.ts`, `app/player.tsx`,
`src/components/player/PlayerScreen.tsx`,
`src/components/details/MovieDetailsScreen.tsx`,
`src/components/details/TvDetailsScreen.tsx`,
`src/downloads/playback.ts`,
`src/components/library/GenreResultsScreen.tsx`,
`src/components/downloads/DownloadCard.tsx`,
`src/components/downloads/DownloadButton.tsx`,
`src/i18n/translations.ts` (`historyActions`, `resumeShort`,
`removeFromHistoryShort`, Arabic and English).

No second image cache and no second master document were added.

### Tests actually run

- `npx tsc --noEmit`: passed. `npx expo export --platform web`: passed, and
  the bundle was scanned to confirm no test fixture ships.
- `CI=1 npx expo lint`: passed with no errors or warnings.
- Headless Chromium with a temporary seeded history (removed before shipping;
  real image files served from the temp folder), Arabic phone 390 and English
  phone 390. Confirmed:
  - movie card shows the movie poster;
  - episode card shows its own 16:9 still;
  - episode without a still shows the series poster;
  - a legacy record with no image path and a dead URL recovers the poster from
    the recent-view cache;
  - Play appears only for entries with a source;
  - date, year, media label, minutes left and progress bar are correct;
  - the actions menu opens with Resume and Remove from history, dims the page
    and closes on outside tap;
  - Arabic is right-to-left with the poster on the right and the menu mirrored,
    English is left-to-right.
- The temporary demo bypass in `app/_layout.tsx` was removed and the export
  was rebuilt without it.

### Not verified

- Nothing ran on a phone, tablet or TV. Swipe-down, Android Back, TV remote
  Back and Escape were wired but not exercised on hardware; only the outside
  tap and the menu open and close were observed in the browser.
- Cache persistence across a real app restart, and offline history with no
  network, were not observed: web uses the browser cache and this environment
  has no app storage. On native the cache is `<cache>/cine-images` plus the
  boot index.
- Resume from history was not played here; it needs a real source and hardware.

## Player redesign: double-tap seeking, feature bottom row, circular icon, splash, offline mode (2026-12-13)

### Player (src/components/player/PlayerScreen.tsx)

- **Double-tap seeking on the video area.** The existing gesture layer now
  distinguishes single and double taps: a clean single tap toggles controls
  (delayed 300 ms so a second tap can become a double tap); a double tap on
  the left third seeks -10s, on the right third +10s; a center double tap
  never seeks (it toggles controls). Each step starts from the player's live
  position and is clamped to [0, duration], so repeated double taps
  accumulate. Pinch-zoom, pan and long-press settings are untouched.
- **Circular seek feedback.** Each double-tap shows a one-shot 144 px circle
  with `-10s` / `+10s` at the tap position; it scales and fades over 700 ms
  and removes itself. Reduce-motion still plays it once (a seek needs
  visible feedback); it is never interactive.
- **Bottom feature row.** Playback speed, Subtitles, Audio track, Settings,
  Quality and Fullscreen icons sit right of the time readout. Subtitles and
  Audio appear only when the current source actually exposes tracks; Quality
  appears only for HLS (adaptive) sources, because expo-video exposes no
  selectable quality levels. Each opens the settings panel directly on its
  view; fullscreen rotates in place as before (never the raw Expo player).
- **Timeline.** Tap and drag seeking with buffered progress and thumb kept;
  controls now stay visible while a drag is in progress and the auto-hide
  timer is suppressed during a scrub.
- **Auto-hide** is now ~4 s while playing (6 s on TV), unchanged otherwise:
  visible while paused, panel open, ended, error, or scrubbing.

### App icon (assets/, app.json)

- Regenerated from the owner's circular CINE reference logo (white open-C
  arc, grey play triangle, black background): app-icon-1024/512/192/96/64/
  48/36/32, favicon.png (web), splash-icon.png.
- Android adaptive icon: transparent foreground with the logo inside the
  safe zone, background image and backgroundColor #050505 (was a purple
  #2A0D4F leftover, the cause of unwanted colour behind masked shapes).
  iOS uses the 1024 black square (the OS applies its own rounding); web
  favicon registered under `expo.web.favicon`. Launchers still apply their
  own masks, so the exact silhouette varies per device by design.

### Splash screen

- Configured natively via the `expo-splash-screen` plugin in app.json: pure
  black background, centered splash-icon.png at 180 px width, identical
  dark variant. No extra fonts are loaded at boot and no Firebase exists,
  so `app/_layout.tsx` calls `preventAutoHideAsync()` at module scope and
  `hideAsync()` once the root layout mounts; both swallow errors so a
  rejected hide can never hang the app on the splash. The in-app boot and
  sign-in screens remain black and monochrome, so the transition from the
  native splash is seamless.

### Offline Mode (downloads only)

- New `src/connectivity.ts` (expo-network, installed via `expo install`):
  `useConnectivity()` exposes one stable boolean. `isInternetReachable === false`
  is the offline signal; `true` is trusted; an undetermined-but-connected
  state is validated with a real HEAD request (4 s timeout), because a
  connected Wi-Fi does not guarantee internet. Changes apply only after two
  agreeing probes at least 3 s apart (debounce against unstable links), and
  an online state is re-probed every 15 s to catch silent drops.
- Navigation: `OfflineController` in app/_layout.tsx redirects to
  `/downloads` whenever offline and the current route is an online one
  (tabs, details, collections, settings); `/player` and `/history` are left
  alone so local playback is never interrupted. When connectivity returns,
  no route manipulation happens, so no duplicate routes are created and
  normal navigation resumes naturally. While offline the tab bar hides
  Home, Search and Library (`href: null` in the tabs layout; Profile keeps
  its route).
- Auth: the sign-in gate and boot spinner are skipped while offline and not
  signed in, because Downloads and local playback need no API.
- Downloads screen: a small monochrome pill ("Offline · Downloads only" /
  غير متصل · التنزيلات فقط) shows under the header, and the empty state
  explains that no downloaded videos exist and that connection is needed to
  download — no online content is fetched or faked. The existing cards
  already show real local files (movies; episodes grouped by series with
  season/episode ordering, sizes and Play) and playback goes through
  `playDownload` → the official CINE Player with the persistent `file://`
  URI and saved progress.

### Tab bar restyle (owner order)

- Bottom capsule and rail/sidebar icons are now solid filled: House and
  UserRound rendered with a solid body, Search as a thick ring
  (strokeWidth 3.4 — filling it would collapse into a disc), Library as a
  custom solid stacked-books drawing (Lucide's filled library glyph is
  unreadable at tab size). Icon size 26.
- Inactive #A3A3A3, active #F5F5F5 with a pill highlight rgba(255,255,255,0.17)
  behind icon and label (capsule indicator now spans the full slot height);
  the rail and sidebar active item use the same pill. Spring indicator
  motion, keyboard hide/show, reduce-motion and RTL order are unchanged.
  Still exactly four tabs.

### Icon audit

- `app/genre/[slug].tsx` back row was the last Unicode chevron (`‹`/`›`);
  replaced with the shared Lucide chevron icons. A repo scan finds no text
  glyphs or emoji icons remaining; all icons go through
  `src/components/icons` or the new solid tab glyphs.

### Tests actually run

- `npx tsc --noEmit`: passed, 0 errors.
- `CI=1 npm run lint`: 13 errors, all pre-existing react-hooks
  refs/immutability findings in the untouched PanResponder/zoom code of
  PlayerScreen.tsx (baseline before this phase: 14 errors, 0 warnings);
  0 warnings after this phase, no errors in new or edited files.
- `npx expo config --type public`: passed (splash plugin + icon config
  resolve). `npx expo export --platform web`: passed.
- Icon assets rendered and visually verified against the owner's reference
  logo image. Everything else below was not observable in this environment.

### Not verified (no device in this environment)

- Double-tap seek zones, accumulating seeks and the feedback animation on a
  real touchscreen; auto-hide timing feel.
- Launcher icon masks and adaptive icon rendering on actual Android
  launchers; iOS icon; cold/warm splash timing on hardware.
- Offline mode on hardware: aeroplane-mode start, mid-playback connectivity
  loss and recovery, `isInternetReachable` behaviour on real radios, local
  `file://` playback while offline.

## Player Landscape & Native Fullscreen Fix (2026-12-12)

### Root Cause

1. **Native Fullscreen Activity (`FullscreenPlayerActivity.kt`):** `src/components/player/PlayerScreen.tsx` called `videoRef.current?.enterFullscreen()` from the bottom bar fullscreen buttons and the web `F` shortcut, while `<VideoView>` omitted `fullscreenOptions={{ enable: false }}` and `controllerAutoShow={false}`. On Android, `VideoView.enterFullscreen()` launches Expo's native `FullscreenPlayerActivity`, switches the `PlayerView` target away from React Native, pauses JS, and forces `playerView.useController = true` in `onResume()`, replacing CINE's custom interface with ExoPlayer/Media3's raw controls.
2. **Inverted Orientation Condition & Broken Landscape Layout:** `PlayerScreen.tsx` computed `orientation` as `width >= height ? 'portrait' : 'landscape'` (inverted), causing portrait to render `landscape*` styles and landscape to render portrait styles. The `landscape*` styles also omitted the title/subtitle in the top bar, dropped safe-area insets, offset transport controls near the bottom instead of centering them, and laid out `landscapeBottomBar` as a horizontal row (`flexDirection: 'row'`) instead of stacking the seek bar above the time/action row.
3. **Unstable Request / Effect Lifecycle:** `app/player.tsx` constructed a fresh `request` object on every re-render without memoization, and `PlayerScreen.tsx` attached its `keydown` listener without a dependency array.

### Implementation

- **One Stable CINE Player (`src/components/player/PlayerScreen.tsx`, `app/player.tsx`):**
  - Memoized `request` in `app/player.tsx` by primitive route param strings so orientation-driven re-renders never recreate `request`, `source`, or `VideoPlayer`, and never trigger `persist` unmount effects or duplicate `/api/play` requests.
  - Kept a single `<VideoView>` mounted continuously with `contentFit="contain"`, `nativeControls={false}`, `controllerAutoShow={false}`, `fullscreenOptions={{ enable: false }}`, `allowsPictureInPicture={false}`, and `playsInline`.
  - Removed all `videoRef.current?.enterFullscreen()` calls.
  - Replaced `orientation` with `const isLandscape = width > height;` and unified the top bar (back button, title, subtitle, settings), centered LTR transport controls (rewind 10s, play/pause, forward 10s), and stacked LTR bottom bar (`SeekBar`, time/duration, subtitles, fullscreen/rotate) with safe-area insets (`insets.top`, `insets.left`, `insets.right`, `insets.bottom`) and compact landscape `SettingsPanel` height (`height < 500`).
  - Added `<StatusBar style="light" hidden={isLandscape} hideTransitionAnimation="fade" />` to hide the status bar in landscape and restore it in portrait or on exit.
  - Installed `expo-screen-orientation` (`~58.0.4`, matching Expo SDK 58 `bundledNativeModules.json`) so tapping CINE's fullscreen button on mobile rotates `MainActivity` between `OrientationLock.LANDSCAPE` and `OrientationLock.PORTRAIT_UP` in-place (instead of zooming/cropping video or opening `FullscreenPlayerActivity`), while unlocking (`ScreenOrientation.unlockAsync()`) on player unmount. On Web, the fullscreen button toggles the browser Fullscreen API on the outer CINE player container (`screenRef.current`) so CINE controls remain visible.
- **Lint fix (`src/components/details/MovieDetailsScreen.tsx`):** Replaced `useCallback` with `resolveMoviePlayCached` to satisfy `react-hooks/preserve-manual-memoization`.

### Tests Actually Run

- `npx.cmd eslint src/components/player/PlayerScreen.tsx app/player.tsx src/components/details/MovieDetailsScreen.tsx`: passed with 0 errors and 0 warnings. (Full-repo `npm.cmd run lint` still reports 3 pre-existing errors in untouched `src/components/downloads/DownloadsScreen.tsx` and `src/downloads/notifications.ts`.)
- `npm.cmd run typecheck` (`tsc --noEmit`): 0 errors in `PlayerScreen.tsx`, `app/player.tsx`, and `MovieDetailsScreen.tsx`; 1 pre-existing error remains in untouched `src/downloads/notifications.ts:251`.
- `npx.cmd expo export --platform android`: passed (`entry-6667306ea9e91f2e0fc1006d48f04646.hbc`, 1817 modules bundled).
- `npx.cmd expo export --platform web --output-dir dist`: passed (1371 modules bundled).

### Not Verified (Pending Real Android Device Test)

- `adb devices` reported 0 attached devices/emulators in this environment, so hardware rotation (portrait -> landscape -> portrait), manual fullscreen rotation button, system bar hiding, continuous playback across rotation, local vs remote streams, pause/resume/seek/settings in landscape, and Back navigation remain pending on a real Android phone. Because `expo-screen-orientation` adds a native module, any standalone Android APK must be rebuilt before testing on hardware.
