1|# CINE Master Plan
2|
3|## Project
4|
5|CINE is a movie and series discovery and organisation app. It is not a
6|streaming platform. This file is the single source of truth for project
7|specifications, decisions and phase status. No other specification or
8|execution log file may be created.
9|
10|Note on provenance: Phase 01 started on 2026-12-12 from the phase brief
11|alone. No earlier `CINE_MASTER_PLAN.md` and no existing CINE project were
12|found in the workspace, so this file was created with Phase 01 and the
13|project was scaffolded fresh. If an earlier master plan exists elsewhere,
14|merge it into this file and let it override the provisional choices below.
15|
16|## Approved decisions
17|
18|- Stack: Expo SDK 58, React Native 0.88, React 19.3, TypeScript, Expo Router.
19|- Appearance: Light Mode.
20|- Destinations, exactly four since 2026-12-12: Home, Search, Library,
21|  Profile. Explore was removed from primary navigation, see below.
22|- Navigation: floating capsule tab bar, `CINEFloatingTabBar`, custom tab bar
23|  on Expo Router Tabs. Native Tabs are not used because they do not allow
24|  the required capsule and moving indicator.
25|- Approved identity: Dark Black Monochrome (2026-12-12, superseding the
26|  dark-with-gold identity from earlier the same day; gold and yellow are
27|  removed from the interface entirely). Tokens in `src/theme/tokens.ts`:
28|  background #050505, secondary background #0A0A0A, elevated #101010, card
29|  #141414, higher surface #1A1A1A, text #F5F5F5, secondary #A3A3A3,
30|  muted #737373, border #262626, subtle highlight #303030, accent grey #B8B8B8 (owner order 2026-12-12, replacing a brief
31|  turquoise touch), accent text #C9C9C9, accent pressed #9A9A9A,
32|  onAccent #0A0A0A. poster artwork keeps its own colors as content.
33|  `userInterfaceStyle` dark, light status bar.
34|- Bundle identifier and Android package: `com.cine.app` (provisional).
35|- No TMDB, no Supabase, no authentication and no real catalogue data until a
36|  later phase approves them.
37|
38|## Phase 01: Design System and Floating Liquid Glass Navigation
39|
40|Status: implemented and verified in code and bundles on 2026-12-12.
41|Device verification is still pending, see known limits.
42|
43|### What was built
44|
45|- Central design tokens in `src/theme/tokens.ts`: colours, surfaces, text,
46|  accent, borders, glass tints, shadows, radii, spacing, typography,
47|  navigation dimensions and motion springs. Components read tokens only.
48|- `CINEFloatingTabBar`: floating capsule, five tabs with icon and label,
49|  spring-animated active indicator, press scale feedback, safe area aware
50|  bottom offset, maximum width 560 so it never stretches across desktop or
51|  tablet screens, hides with a slide and fade when the keyboard opens and
52|  returns when it closes, accessibility role and selected state per tab.
53|- Navigation through Expo Router Tabs with the custom tab bar. Tab presses
54|  emit the standard `tabPress` and `tabLongPress` events and navigate with
55|  the router helper, so screens keep their state between switches.
56|- Five placeholder screens for navigation testing only. They show abstract
57|  colour blocks, clearly labelled as placeholders, so the glass can be
58|  judged over scrolling content. Search carries a text field to test the
59|  keyboard behaviour. These are not the final screens.
60|
61|### Glass implementation per platform
62|
63|Material selection lives in `src/components/navigation/GlassSurface.tsx`.
64|
65|- iOS 26 and later: native Liquid Glass through `expo-glass-effect`
66|  `GlassView`, regular style, light colour scheme, interactive, used only
67|  when `isLiquidGlassAvailable()` reports support.
68|- Older iOS: `expo-blur` `BlurView`, light tint, over a translucent surface.
69|- Android: `expo-blur` with `dimezisBlurViewSdk31Plus`, sampling the root
70|  content container registered through `BlurTargetView` and
71|  `BlurTargetContext`. Below Android 12, or if blur fails, the translucent
72|  surface, hairline border and shadow keep the bar legible on their own.
73|- Web: CSS `backdrop-filter: blur(22px) saturate(160%)` over a translucent
74|  surface, with the same surface as fallback where backdrop-filter is not
75|  supported. No WebView is used.
76|
77|### Libraries adopted
78|
79|Versions match Expo SDK 58 and were installed with npm, lockfile committed
80|in the project folder as `package-lock.json`.
81|
82|- `expo` ~58.1.2, `expo-router` ~58.0.35: app shell and file based routing.
83|- `expo-glass-effect` ~58.0.6: native Liquid Glass on iOS 26.
84|- `expo-blur` ~58.0.6: blur material on Android and older iOS.
85|- `react-native-reanimated` 4.7.1 with `react-native-worklets` 0.13.0:
86|  indicator spring, press feedback and keyboard hide animation.
87|- `react-native-safe-area-context` ~5.11.1: safe area insets.
88|- `react-native-screens` ~4.31.0: required by Expo Router navigation.
89|- `react-native-svg` 15.16.0: one stroke icon set, identical on all
90|  platforms, instead of platform specific symbol fonts.
91|- `react-native-gesture-handler` was evaluated and not adopted: Pressable
92|  covers the tab interactions, so the extra dependency adds no value yet.
93|- `react-native-glass-tabs` was evaluated and not adopted: the in house bar
94|  on Expo Router gives full capsule control without a community dependency
95|  in the navigation foundation.
96|
97|### Files created
98|
99|- `CINE_MASTER_PLAN.md` (this file, the only specification file)
100|- `package.json`, `package-lock.json`, `app.json`, `tsconfig.json`,
101|  `expo-env.d.ts`, `eslint.config.js`, `.gitignore`
102|- `app/_layout.tsx`: safe area provider, blur target registration, stack.
103|- `app/(tabs)/_layout.tsx`: Tabs with the custom floating bar.
104|- `app/(tabs)/index.tsx`, `explore.tsx`, `search.tsx`, `library.tsx`,
105|  `profile.tsx`: placeholder test screens.
106|- `src/theme/tokens.ts`: design tokens.
107|- `src/components/navigation/CINEFloatingTabBar.tsx`
108|- `src/components/navigation/GlassSurface.tsx`
109|- `src/components/navigation/TabIcon.tsx`
110|- `src/components/PlaceholderScreen.tsx`
111|
112|### Tests actually run
113|
114|- `npm run typecheck` (tsc --noEmit, strict): passed, no errors.
115|- `npx expo lint`: passed, no warnings or errors.
116|- `npx expo export --platform web`: passed, web bundle exported.
117|- `npx expo export --platform android --platform ios`: passed, both
118|  JavaScript bundles exported.
119|- `npx expo config --type public`: passed, SDK 58 configuration resolves.
120|- `npm install`: completed, 805 packages, real `node_modules` in place.
121|- Web build rendered in headless Chromium at phone size (390x844) and
122|  screenshotted on Home and after switching to Explore: capsule floats over
123|  content, glass shows the colours beneath it, indicator moves to the
124|  active tab. Screenshots delivered to the owner on 2026-12-12.
125|
126|### Known limits and unverified items
127|
128|- No physical device or emulator test was run in this environment, so the
129|  iOS 26 native glass, Android sampled blur, keyboard hide behaviour and
130|  safe area behaviour on hardware are implemented but not yet observed.
131|- Android blur performance on low end devices is unmeasured. If it stutters,
132|  the fallback surface alone is the approved degradation path.
133|- Web keyboard behaviour: the bar hides on native keyboard events; on Web
134|  there is no equivalent event, so the bar stays visible, which is
135|  acceptable for pointer and hardware keyboard use.
136|- App icon and splash assets are not set yet; Expo defaults apply.
137|- The accent colour, bundle identifier and package name are provisional
138|  until the brand decisions land in this file.
139|
140|### Remaining for Phase 01 sign off
141|
142|- Run on a real Android phone and check blur, indicator motion and keyboard
143|  hide in Search.
144|- Run on iOS 26 if available and check the native glass material.
145|- Approve or replace the provisional accent and identifiers.
146|
147|## Phase 02: Home Screen
148|
149|Status: implemented and verified on Web on 2026-12-12. Device verification
150|still pending, same limits as Phase 01.
151|
152|Owner rule added 2026-12-12: after every piece of work, take a screenshot
153|and send it to the owner.
154|
155|### Implemented sections, in order
156|
157|Header (CINE brand, greeting, search and profile shortcuts that navigate to
158|their tabs), Featured Content (landscape art, title, year, genre, rating,
159|description, View Details and a working local Watchlist toggle), Latest
160|Movies, Latest TV Shows, Trending Movies, Trending TV Shows, Collections
161|(large landscape cards: Harry Potter, Star Wars, The Lord of the Rings,
162|Best Crime Movies, 1990s Cinema, Psychological Thrillers), Top Rated with a
163|Movies / TV Shows selector, Genres (11 compact tinted chips), Upcoming
164|Releases (poster, title, Date TBA, content type). Optional sections from
165|the brief were not added; the structure supports them when data exists.
166|
167|### Decisions
168|
169|- No data source exists yet, so content is strongly typed mock data in
170|  `src/data/homeMock.ts`, every item flagged `isPlaceholder`, and the
171|  Featured card is labelled Preview data. Nothing is presented as a real
172|  catalogue, and no release dates were invented (Upcoming shows Date TBA).
173|- Poster artwork is generated minimal editorial art (`PosterArt`, SVG
174|  gradient plus motif plus initial) because there are no poster images yet.
175|  Real artwork replaces it when a data layer connects.
176|- See All navigates to the Explore tab, the only real listing destination.
177|  Poster taps, View Details, genre chips and collection cards have no
178|  destination yet, so they do not fake navigation; details, listing and
179|  collection screens belong to later phases.
180|- Responsive: content column capped at 1100, poster width 128 on phone,
181|  156 on tablet, 176 on desktop, collection cards widen on larger screens.
182|  Bottom clearance keeps the floating tab bar off the last section.
183|- No new dependencies. Carousels are horizontal FlatLists.
184|
185|### Components
186|
187|`src/components/home/`: HomeScreen, HomeHeader, FeaturedContent,
188|SectionHeader, MediaCarousel (poster and upcoming variants), CollectionCard
189|(with CollectionsCarousel), GenreSection, PosterArt, HomeStates (empty and
190|loading skeleton). Home route `app/(tabs)/index.tsx` renders HomeScreen.
191|
192|### Tests actually run
193|
194|- `npm run typecheck`: passed. `npx expo lint`: passed.
195|- Web export passed, rendered in headless Chromium at 390x844, four
196|  screenshots taken across the full scroll (top, trending and collections,
197|  top rated and genres, upcoming and page end) and delivered to the owner.
198|  Sections, selector, chips and tab bar clearance all render as designed.
199|- Android and iOS were not run on device or emulator in this environment.
200|
201|### Remaining
202|
203|- Details screen, See All listing, collection view and genre browsing
204|  destinations, in their own phases.
205|- Real catalogue data and poster images, replacing the mock module.
206|- Device check on the owner phone, plus Phase 01 sign off items.
207|
208|## Phase 03: Library Genres Screen
209|
210|Status: implemented and verified on Web on 2026-12-12.
211|
212|Confirmed product decision: the Library tab is a genre-only discovery
213|area. It is not a watchlist, watched history, favorites, collections,
214|years or countries browser, and none of those are primary sections there.
215|
216|### Implemented
217|
218|- Library landing: title, genre discovery subtitle, live genre search with
219|  clear action and empty state, All / Movies / TV Shows selector that
220|  carries into the results screen, and a responsive genre grid (2 columns
221|  phone, 3 tablet, 4 desktop, content capped at 1100). Catalog: 18 genres
222|  from Action to Western, each with generated artwork and a short
223|  description. No title counts are shown, because no real data exists yet.
224|- Genre results at route `/genre/[slug]`: back to Library, genre title and
225|  description, All / Movies / TV Shows selector, poster grid reusing the
226|  Home MediaPoster (3 columns phone, 4 tablet, 5 desktop), unknown slug
227|  shows a not found state.
228|- Filter sheet with working controls on the preview data: sort by
229|  popularity, rating or release date, minimum rating (Any, 7.0+, 8.0+),
230|  decade (Any, 2020s, 2010s), Apply and Reset, active filter count on the
231|  Filter button, empty state with reset when nothing matches. Language,
232|  country and vote count filters are pending real data and are not shown
233|  as fake controls.
234|- Data: typed mock catalog in `src/data/libraryMock.ts`, flagged
235|  placeholder, results labelled preview titles. The genre list is a
236|  reference catalog, not a hardcoded limit; a real source replaces it.
237|- No new dependencies. Glass stays selective: the floating tab bar only.
238|
239|### Tests actually run
240|
241|- `npm run typecheck`: passed. `npx expo lint`: passed.
242|- Web export passed and was driven in headless Chromium at 390x844:
243|  Library landing rendered, genre search for "sci" filtered and cleared,
244|  Action genre opened at `/genre/action`, filter sheet opened, minimum
245|  rating 8.0+ applied and results narrowed with Filter showing 1 active.
246|  Five screenshots delivered to the owner.
247|- Android and iOS not run on device or emulator in this environment.
248|
249|### Remaining
250|
251|- Real genre catalog and titles with real counts and artwork.
252|- Title details destination for poster taps.
253|- Language, country and vote count filters when data supports them.
254|
255|## Navigation update: Explore removed (2026-12-12)
256|
257|Explore is removed from primary navigation. Approved tab order is now
258|Home, Search, Library, Profile, four destinations in the floating capsule
259|with no empty slot. Capsule maximum width reduced from 560 to 460 so four
260|tabs stay balanced on tablet and desktop.
261|
262|Changed: deleted `app/(tabs)/explore.tsx` (Phase 01 placeholder), removed
263|its Tabs.Screen, removed the Explore label and compass icon from the tab
264|bar components, and removed Home section See All actions, which pointed at
265|Explore as the only listing destination; they return when a real listing
266|screen exists. The words Explore Collection on collection cards remain:
267|that is an action label, not the removed tab, and its destination is still
268|a later phase. No shared components or data were deleted.
269|
270|Verified: typecheck and lint passed, Web export passed, rendered at phone
271|390x844 and desktop 1280x800 with screenshots delivered to the owner, and
272|all four tabs were clicked through in the browser landing on /, /search,
273|/library and /profile. Codebase search shows no remaining Explore route or
274|tab reference outside the collection card label.
275|
276|## Phase 04: Search Screen
277|
278|Status: implemented and verified on Web on 2026-12-12.
279|
280|- Global search over movies and TV shows together in one mixed,
281|  relevance ranked list. No Movies/TV tabs, segmented control, sections or
282|  filters in Search; each card quietly labels Movie or TV Show. Library
283|  genre search stays separate.
284|- States: initial prompt with no fake results, typing with instant local
285|  results and clear button returning to initial, results grid (3 columns
286|  phone, 4 tablet, 5 desktop, capped at 1100) with poster, title, year,
287|  type and rating, no results state with a spelling suggestion and clear
288|  action. No loading or error state, because search is local and instant.
289|- Recent Searches appear only from real searches submitted in the session,
290|  as tappable chips with a clear action. They are not persisted yet; that
291|  needs a storage decision in a later phase.
292|- Logic in `src/data/search.ts` over the typed mock catalogue from Home and
293|  Library, deduplicated, relevance scored by exact, prefix, word prefix,
294|  substring, then genre match, rating as tiebreak. Results are labelled
295|  Preview catalogue. Poster taps have no details destination yet.
296|- Palette note: the Phase 04 brief named the gold palette; it was adopted
297|  app-wide in the Liquid Glass refinement that followed, see below.
298|
299|### Tests actually run
300|
301|- `npm run typecheck`: passed. `npx expo lint`: passed. Web export passed.
302|- Driven in headless Chromium at 390x844 with four screenshots delivered:
303|  initial state with no results, "harbor" returning 8 mixed movie and TV
304|  results, submit then clear showing Recent Searches with the real query,
305|  and a no results query. Four tabs present, no Explore.
306|- Keyboard and safe area behavior on hardware not tested in this
307|  environment; the tab bar keyboard hide from Phase 01 still applies.
308|
309|## Liquid Glass refinement (2026-12-12)
310|
311|System-wide glass upgrade before Profile, with the approved gold palette
312|adopted app-wide through tokens (see Approved decisions).
313|
314|- One glass system: `glass` tokens in `src/theme/tokens.ts` (blur intensity
315|  per platform, web blur and saturation, sheet tint, pressed opacity) and
316|  `GlassSurface` variants bar, control and sheet in
317|  `src/components/navigation/GlassSurface.tsx`. No screen invents its own
318|  blur, tint or border values.
319|- Applied selectively, never on poster cards: floating tab bar (bar),
320|  Home header search and profile shortcuts as new circular
321|  `GlassIconButton` controls, Search and Library search fields (control),
322|  and the Library filter sheet (sheet, denser tint for readable controls).
323|- Platform strategy unchanged and official Expo only: iOS 26 native
324|  `expo-glass-effect` when available, older iOS and Android `expo-blur`
325|  (Android sampling the root `BlurTargetView`, sdk31Plus method) over a
326|  translucent fallback, Web `backdrop-filter` with translucent fallback.
327|  Android is not Apple native Liquid Glass and is never described as such.
328|- Motion: tab bar now respects the system reduce motion setting; indicator,
329|  press scale and keyboard hide become instant when it is on.
330|- Contrast: gold text uses `accentText` #8F6B2F; brand gold #C89B55 stays
331|  for fills and soft tints. Primary buttons use the darker gold so white
332|  labels stay readable.
333|- No packages added or changed.
334|
335|### Tests actually run
336|
337|- `npm run typecheck`: passed. `npx expo lint`: passed. Web export passed.
338|- Rendered in headless Chromium at 390x844, screenshots of Home, Search
339|  and Library delivered to the owner: gold identity consistent, glass tab
340|  bar and header controls legible over content, search fields glass.
341|- iOS and Android hardware not available in this environment, so native
342|  glass, Android blur and scroll performance on device remain unverified.
343|
344|## Dark Black theme transformation (2026-12-12)
345|
346|The whole app converted from the light gold identity to Dark Cinematic
347|Black through the central tokens; no layout, navigation or function
348|changed, and no theme toggle was added.
349|
350|- Tokens as listed under Approved decisions, plus dark glass values:
351|  glass tint rgba(28,28,28,0.55), fallback rgba(21,21,21,0.84), border
352|  rgba(255,255,255,0.14), highlight rgba(255,255,255,0.35), indicator
353|  rgba(255,255,255,0.12), sheet tint rgba(21,21,21,0.94).
354|- Glass per platform on dark: iOS 26 native glass with dark color scheme,
355|  Android and older iOS dark `expo-blur` over the dark translucent
356|  fallback, Web dark `backdrop-filter`. Same GlassSurface system.
357|- Updated surfaces: all screens and cards, tab bar, header glass buttons,
358|  search fields, selectors (track surface, selected elevated), genre
359|  chips (dark tints), filter sheet and backdrop, featured badge (dark
360|  glass over artwork), gold buttons with dark labels, status bar light,
361|  Android navigation bar #080808, `userInterfaceStyle` dark.
362|- Poster artwork colors intentionally unchanged; no dark layer over
363|  posters. Placeholder screen block colors also kept as artwork.
364|- No packages added or changed.
365|
366|### Tests actually run
367|
368|- `npm run typecheck`: passed. `npx expo lint`: passed. Web export and
369|  Expo config check passed. Hardcoded-color audit: remaining literals are
370|  poster and placeholder artwork plus the featured badge tint only.
371|- Rendered in headless Chromium at 390x844, screenshots of Home, Search
372|  and Library delivered: layered blacks read clearly, gold accent and
373|  text legible, dark glass tab bar over content.
374|- iOS and Android hardware unavailable here; native dark glass, Android
375|  blur and device status/navigation bars remain unverified on hardware.
376|
377|## Advanced Liquid Glass refinement 02 (2026-12-12)
378|
379|Audit of the dark glass before this round found: one tint and blur for
380|almost every surface, a full-width 1px top highlight that read as a
381|scratch on the search field, flat indicator, and no inner depth, so
382|surfaces read as grey boxes with blur.
383|
384|- Material levels in tokens (`glass.levels`): floating (tab bar, clearest
385|  separation over posters), interactive (header buttons, search fields,
386|  lighter), overlay (filter sheet, densest for text), subtle (quiet,
387|  defined for future use). Each level carries tint, fallback, border and
388|  per-platform blur values. `GlassSurface` variants bar, control, sheet
389|  and subtle map to these levels.
390|- Depth on non-native surfaces: a faint top sheen gradient (SVG, existing
391|  react-native-svg) fading by mid-surface with a slight bottom shade,
392|  plus the top highlight now inset from the corners. iOS 26 native glass
393|  is left without imitation layers.
394|- Tab bar: indicator slightly stronger with its hairline border, press
395|  scale softened 0.92 to 0.94, spring and reduce-motion behaviour kept,
396|  four destinations unchanged.
397|- No packages added or changed. Platform strategy unchanged: iOS native
398|  expo-glass-effect dark, Android and older iOS expo-blur dark over the
399|  level fallback, Web backdrop-filter with translucent fallback.
400|
401|### Tests actually run
402|
403|- `npm run typecheck`: passed. `npx expo lint`: passed. Web export passed.
404|- Headless Chromium screenshots at 390x844 of Home, Search and Library
405|  delivered: sheen and level differences visible, text and icons legible
406|  over black and over posters, active tab clear without glow.
407|- iOS and Android hardware unavailable here; native glass depth, Android
408|  blur performance and scroll smoothness on device remain unverified.
409|
410|## Profile, Settings and Monochrome theme (2026-12-12)
411|
412|- Monochrome tokens as listed under Approved decisions. Gold audit: no
413|  #C89B55, #B78945 or gold rgba remains in app or src; two pure gold and
414|  yellow poster-art stops were neutralised, other poster artwork colors
415|  stay as content. Active tab, stars, selected chips and primary buttons
416|  are now off-white with dark labels. Glass is monochrome dark.
417|- Profile tab is a real screen (`src/components/profile/ProfileScreen.tsx`):
418|  glass settings entry top right, large circular avatar, guest name with
419|  an honest "Sign-in is not set up yet" line because no account system
420|  exists, Edit Profile present but disabled, then exactly two groups:
421|  My Content (Watch History, Downloads) and Settings (Language English,
422|  Appearance Dark Black). No ratings, favorites, watchlist or social
423|  elements on Profile, no invented statistics.
424|- New routes registered in the root stack: `app/history.tsx`,
425|  `app/downloads.tsx`, `app/settings.tsx`, components in
426|  `src/components/profile/ProfileSubpages.tsx`, icons in
427|  `ProfileIcons.tsx`. Watch History and Downloads are honest empty states;
428|  no watch tracking or download engine exists yet, and the copy says so.
429|- Settings shows only what is actually supported: English selected, with
430|  a note that Arabic and RTL arrive with the localisation phase; Dark
431|  Black selected as the app theme. No fake language or theme switching,
432|  no accent color picker, nothing persisted because there is no storage
433|  layer yet.
434|
435|### Tests actually run
436|
437|- `npm run typecheck`: passed. `npx expo lint`: passed. Web export passed.
438|- Headless Chromium screenshots at 390x844 of Home, Profile, Settings and
439|  Watch History delivered and inspected: monochrome throughout, profile
440|  groups and empty states correct, tab bar intact with white active state.
441|- Not tested: iOS and Android hardware; language switching and theme
442|  switching do not exist yet by design, so they were not faked or tested.
443|
444|## Details actions and Profile cleanup (2026-12-12)
445|
446|- No details page existed, so a minimal one was created to host the
447|  requested actions: route `app/title/[id].tsx`, screen
448|  `src/components/details/TitleDetailsScreen.tsx`, lookup `findTitleById`
449|  in `src/data/search.ts` over the preview catalogue. Poster taps in
450|  Home, Search and Library results and the Featured View Details button
451|  now open it. Layout: artwork, title, year, type, genre, rating, then
452|  Watch and Download side by side before Overview.
453|- Watch is the primary white button with play icon; Download is the
454|  secondary dark button with download icon. Neither is wired to a real
455|  source because none exists for any title yet: pressing either shows a
456|  clear per-title notice that the watch source or download is not
457|  available for this title yet. No player, no invented links, no fake
458|  download states. When sources connect, availability attaches per item.
459|- Profile cleanup: the decorative icon tiles on the left of every
460|  Profile row were removed; rows are now title, value and chevron only.
461|  The owner then pointed at the sliders icon at the top of Profile, the
462|  duplicate settings entry, and it was removed too; Settings remains
463|  reachable from the Language and Appearance rows. Avatar and chevrons
464|  kept.
465|
466|### Tests actually run
467|
468|- `npm run typecheck`: passed. `npx expo lint`: passed. Web export passed.
469|- Headless Chromium at 390x844: opened the featured title details,
470|  clicked Watch and confirmed the unavailable notice appears; screenshot
471|  of details and cleaned Profile delivered and inspected.
472|- iOS and Android hardware not available here.
473|
474|## Movie and TV details redesign (2026-12-12)
475|
476|Separate experiences, replacing the single generic title page:
477|
478|- Routes `app/movie/[id].tsx` and `app/tv/[id].tsx`; screens
479|  `MovieDetailsScreen` and `TvDetailsScreen`; shared pieces in
480|  `DetailsShared.tsx` (hero with backdrop, integrated poster and dark
481|  gradient, info rows that hide missing values, Watch and Download
482|  actions, expandable overview, similar row, not-found). Poster taps
483|  navigate by type. The old `title/[id]` route was removed.
484|- Data boundary `src/data/details.ts`: `TitleDetails` with overview,
485|  per-title watch and download availability, similar titles and typed
486|  `Season` and `Episode` shapes. The preview catalogue only carries
487|  title, year, genre and rating, so runtime, language, certification,
488|  cast, production, seasons and episodes are absent and hidden, never
489|  invented. Similar titles come from the same type only, genre matches
490|  first (`similarTitles` in `src/data/search.ts`).
491|- TV page adds the Seasons and Episodes section: a horizontal glass
492|  season selector with selected highlight and episode counts, and
493|  compact episode cards, both fully implemented against the typed data.
494|  With no episode data yet it shows an honest empty state; selection
495|  updates the list as soon as real seasons exist.
496|- Watch and Download remain unavailable per title with a clear notice;
497|  no player or invented sources. Accent stays the owner-chosen grey
498|  #B8B8B8, superseding the brief's #EDEDED. No localisation system
499|  exists yet, so new strings are English only until that phase.
500|
501|### Tests actually run
502|
503|- `npm run typecheck`: passed. `npx expo lint`: passed. Web export passed.
504|- Headless Chromium screenshots at 390x844 of a movie page and a TV page
505|  delivered and inspected, including the Watch unavailable notice.
506|- Season switching could not be exercised because no season data exists;
507|  the selector and list are code-complete against the typed model.
508|  iOS and Android hardware not available here.
509|
510|## Arabic language and RTL (2026-12-12)
511|
512|Full Arabic and English support with real right-to-left layout. No
513|redesign: Dark Black Monochrome, grey accent #B8B8B8, Liquid Glass and
514|the four tabs are unchanged.
515|
516|### Architecture
517|
518|- `src/i18n/translations.ts`: typed dictionaries. English is the source
519|  and fallback; Arabic is `Record<TranslationKey, string>`, so a missing
520|  Arabic string is a compile error. Genre names and descriptions are
521|  mapped by slug at the display layer (data ids unchanged), collection
522|  descriptions by id. Movie/TV titles and people's names stay in their
523|  original form, as specified.
524|- `src/i18n/LanguageProvider.tsx`: `LanguageProvider` and `useLanguage`
525|  exposing `language`, `isRTL`, `setLanguage`, `t(key, params)` with
526|  English fallback, plus `genreName`, `genreDescription` and
527|  `collectionDescription` display helpers. Wraps the app in
528|  `app/_layout.tsx`.
529|- Packages: `expo-localization` and
530|  `@react-native-async-storage/async-storage` (installed via
531|  `expo install`; `expo-localization` plugin in `app.json`). No i18next:
532|  two languages do not justify the dependency, and the typed dictionary
533|  gives stronger compile-time coverage.
534|
535|### Language selection and persistence
536|
537|- First launch only: device language from `expo-localization`; an Arabic
538|  device starts in Arabic, anything else in English.
539|- Settings offers العربية and English by native name, switchable at any
540|  time, applied live without reload. The choice is stored in AsyncStorage
541|  under `cine.language` and restored on restart; a stored choice is never
542|  overridden by device detection. Profile shows the current language by
543|  native name.
544|- System font renders Arabic; no custom font was added. Letter-spacing
545|  was removed from translatable text styles because it breaks Arabic
546|  letter joining (kept only on the CINE wordmark).
547|
548|### RTL behaviour
549|
550|- Root view carries `direction: 'rtl' | 'ltr'` so the whole tree flips
551|  live: component order, text alignment, tab bar (Home rightmost in
552|  Arabic, indicator slot mirrored to match), carousels, selector order,
553|  search inputs (icon and placeholder on the start side, text aligned
554|  right), info rows and action buttons (Watch first from the right).
555|- `I18nManager.allowRTL(true)` plus `forceRTL` on native so the platform
556|  direction persists across restarts; the live style flip covers the
557|  current session, so no reload prompt is needed.
558|- Back chevrons and forward arrows flip direction; the profile row
559|  chevron is mirrored. Play, search and download icons, posters and the
560|  logo are not mirrored. The details hero poster and featured badge move
561|  to the start side explicitly (React Native Web does not flip `start`
562|  insets, so they use conditional left/right).
563|- Arabic tab label for Profile is حسابي (page title stays الملف الشخصي)
564|  so it fits the capsule without clipping.
565|
566|### Screens translated
567|
568|Tabs, Home (header, featured, sections, collections, genre chips,
569|states), Search (placeholder, states, recents, result count), Library
570|(genre names/descriptions, selector, genre search matches Arabic names),
571|genre results and the full filter sheet, Profile, Settings, Watch
572|History, Downloads, Movie and TV details (meta, info labels,
573|Watch/Download and their unavailable notices, overview, seasons and
574|episodes, similar, not-found), back buttons and accessibility labels.
575|The preview overview and featured synopsis are UI copy and are
576|translated; real catalogue overviews will arrive with the data source.
577|
578|### Tests actually run
579|
580|- `npm run typecheck`: passed. `CI=1 npx expo lint`: passed. Web export
581|  to `/tmp/cine-dist`: passed.
582|- Headless Chromium at 390x844, Arabic device locale with no stored
583|  choice: first launch opened in Arabic (device detection verified).
584|  Screenshots inspected: Home, Search, Library, Profile, Settings, movie
585|  details, TV details in Arabic
586|  (`~/workspace/your_files/CINE-arabic-*.png`), plus English Home and
587|  Settings proving LTR intact. Tab indicator, carousel direction, input
588|  alignment, chevron direction and label clipping checked visually;
589|  three issues found and fixed (tab label clipping, back arrow spacing,
590|  hero poster side).
591|- Live switch verified in the browser: choosing English in Settings
592|  stored `en`, and after reload the app stayed English (persistence
593|  verified); an English-locale first launch opened in English.
594|- Not verified: iOS and Android hardware are unavailable here, so native
595|  `I18nManager` behaviour, native glass/blur in RTL, and Arabic shaping
596|  in the native system fonts remain unobserved. A brief first-frame in
597|  the device language is possible before the stored choice loads.
598|
599|## Next step (proposed, not started)
600|
601|Wait for the owner order. Candidates: connecting a real data source
602|(which fills cast, seasons, episodes and availability) or account
603|sign-in.
604|
605|## Cinematic details redesign (2026-12-12)
606|
607|- Movie and TV details rebuilt around a full-bleed cinematic hero: backdrop art occupying ~46% of screen height (360–540), smooth gradient into #050505 with no card boundary, glass circular back button in the top corner (direction-aware), poster (104×156, rounded) beside the title and inline metadata (year · type · rating) at the hero base. RTL mirrors the composition (poster and title from the right, back chevron flips); play/download icons and artwork never mirror.
608|- Below the hero, in a max-width 860 column: genre chips on dark grey surfaces, overview with Read More/Show Less, Watch (light grey monochrome, dark label) and Download (dark glass) actions with the existing honest per-title unavailable notices, then a Related horizontal poster carousel (same type only, renamed from Similar; Arabic ذات صلة). TV keeps its dedicated Seasons & Episodes section between actions and Related, still an honest empty state until real episode data exists.
609|- No like/dislike, ratings input, reviews, comments, sharing, favorites, watchlist, or counters were added. No runtime/certification/cast/status shown: the preview catalogue does not carry them and nothing is invented. Grey accent #B8B8B8 (owner's choice) kept; no new colours.
610|- Verified: typecheck, lint, web export; headless Chromium 390×844 screenshots of movie (Arabic + English) and TV (Arabic) inspected — hero composition, chips, overview, actions, seasons empty state, Related all render correctly in both directions. Native hardware still untested.
611|
612|## Minimal UI refinement (2026-12-12)
613|
614|- Removed unnecessary copy across the app, both languages: Home greeting, Featured description (badge now just Featured/مميز), Search introductory title and hint (empty Search is title + input only, recents still appear when they exist), Search no-results hint, Library subtitle, genre-results description line, collection card descriptions, Settings theme note.
615|- Shortened remaining copy: search placeholder, result counts (no preview-catalogue suffix), Upcoming, collection action (View), history/downloads empty states (one short line), overview and episode placeholders (Overview/Episodes coming soon), filter and genre hints.
616|- No functionality, navigation, data, or design tokens changed; accessibility labels and honest unavailable notices kept. Verified typecheck, lint, web export, Arabic screenshots of Home/Search/Library inspected.
617|
618|## Native video player (2026-12-12)
619|
620|- Engine: official `expo-video` ~58.0.14 (installed via `expo install`, plugin in `app.json`), `useVideoPlayer` + `VideoView`, native controls off, `contentFit: contain` on black, orientation left at the app default with fullscreen handling landscape. No Firebase or external API was assumed or connected.
621|- Typed interface `src/player/types.ts`: `PlayerSource` (uri, optional headers, optional contentType hint incl. `hls`), `PlayerRequest` (mediaId, title, subtitle line, kind movie/episode/local, source, reserved next/previous queue fields), and `openPlayer(request)` pushing the `/player` route (`app/player.tsx`). The player never invents or hardcodes a URL; with no source it shows a no-source state.
622|- Entry points wired, sources still absent in the preview catalogue so behaviour today is unchanged: details Watch opens the player only if `TitleDetails.watchSource` exists, otherwise the honest unavailable notice; an episode row shows a play button only if `Episode.source` exists, opening the player as `S<season> E<episode>`. Downloads play-local-file uses the same request shape when downloads exist.
623|- Controls (`src/components/player/PlayerScreen.tsx`): top back (direction-aware chevron) + title/subtitle + settings; centre rewind 10 / play-pause / forward 10; bottom seekable progress bar (tap and drag scrub, buffered portion shown, accessibility adjustable), current/total time, subtitles and fullscreen buttons. Dark glass monochrome, grey accent #B8B8B8 kept. Controls auto-hide after 3s while playing, tap toggles, stay visible while paused/in settings/error/ended, hidden controls are unmounted so they cannot be tapped. Timeline and transport keep left-to-right media semantics in Arabic too; the top bar and settings sheet follow reading direction; all labels translated.
624|- Settings sheet: speeds 0.5/0.75/1/1.25/1.5/1.75/2 via `playbackRate`; subtitle tracks from `availableSubtitleTracks` plus Off via `subtitleTrack`; audio tracks from `availableAudioTracks` via `audioTrack`; honest empty text when a source exposes none. No quality section: expo-video exposes no manual quality selection, so none is promised (adaptive streams choose automatically; `maxResolution` capping is available in the API if a later phase wants it).
625|- States: loading spinner, error with concise translated message plus Retry (`replaceAsync` then play), ended state with Watch again (`replay`). Events via `useEvent`/`useEventListener` from `expo` (`statusChange`, `playingChange`, `timeUpdate` at 0.5s interval, `playToEnd`, track/rate changes).
626|- Progress `src/player/progress.ts`: AsyncStorage `cine.progress.<mediaId>` storing position, duration, completed, updatedAt; saved every 5s while playing, on pause, on unmount, and completed at end; reopening resumes unless completed or within 5s of start / 10s of end. Flat shape ready for a future sync layer. Opening details never writes progress.
627|- Formats actually tested: MP4 (H.264/AAC) over HTTP with range requests, served locally to headless Chromium because this VM's Chromium cannot tunnel to the public internet (the same public MP4 downloads fine with curl; Google's sample bucket now returns 403). HLS was attempted in the same browser and could not load for the same network reason, and desktop Chrome has no native HLS anyway; HLS remains a native-platform capability via `contentType: 'hls'`, untested here. Subtitle/audio track selection is implemented against the real API but untested: the test file exposes no tracks and web expo-video reports none.
628|- Tests actually run: typecheck, lint, web export passed. Headless Chromium 390×844, Arabic preset, generated 60s MP4: autoplay playing verified (time advanced), controls screenshot, seek bar click to 50% landed at 30.5s, settings sheet screenshot, 1.5x applied (video playbackRate 1.5), pause verified, progress record written (32.7s/60s), reopening resumed near the saved position, invalid source showed the Arabic error state with Retry. Screenshots `~/workspace/your_files/CINE-player-*.png` inspected; two issues found and fixed (web video element kept intrinsic size and overflowed instead of letterboxing; tap layer duplicated the play/pause accessibility label). No Android/iOS hardware here: native playback, fullscreen, track selection, and Arabic subtitle rendering remain unobserved.
629|- Remaining: a real data source to supply watch/episode sources (until then Watch keeps its unavailable notice), episode queue next/previous controls, downloads local-file entry, native device verification incl. HLS and subtitle/audio tracks.
630|
631|## Tablet and TV support (2026-12-12)
632|
633|Tablet layouts are implemented and verified on web. Android TV / Google TV
634|compatibility is NOT claimed: see the honest status below.
635|
636|### Responsive system
637|
638|- `src/theme/responsive.ts`: width classes phone < 600, tablet 600–1023,
639|  large >= 1024; `useResponsive()` exposes device class, rail visibility,
640|  available width (window minus rail for tab scenes; stack screens opt out
641|  with `{ inTabs: false }`), content max width (1100, 1280 at >= 1440),
642|  poster/collection widths, grid columns, section title size, details
643|  column/hero sizes and bottom clearance. TV is detected by capability
644|  (`Platform.isTV`), never by width alone.
645|
646|### Tablet navigation
647|
648|- At width >= 768 (and always when `Platform.isTV`), the floating bottom
649|  capsule is replaced by a compact vertical glass navigation rail
650|  (76 wide, vertically centred) at the reading-start side: left in
651|  English, right in Arabic. Same four tabs, icons, labels and tab events;
652|  active item gets the indicator pill. Tab scenes leave a 100px inset at
653|  the start side so nothing hides under the rail, and bottom clearance
654|  drops from 112 to 32. Phone layout is unchanged (capsule, keyboard hide).
655|
656|### Tablet layouts
657|
658|- Home: content cap 1100/1280, posters 156 tablet / 176 large (128 phone),
659|  collection cards 360/400, Featured art 21:9 and larger title off-phone,
660|  section titles 20/22.
661|- Search and genre results: poster grid 3 / 4 / 6 / 7 columns by available
662|  width (<600 / 600+ / 900+ / 1280+). Library genre grid 2 / 3 / 4 / 5.
663|  Filter and player settings sheets cap at 640 and centre.
664|- Details: hero up to 620 tall, poster 128 tablet / 144 large, title
665|  36/40, content column 960 tablet / 1100 large, Watch/Download row capped
666|  at 640 so buttons do not stretch, Related posters scale with class.
667|- Profile/settings columns stay capped (640–720) instead of stretching.
668|
669|### Focus and remote readiness
670|
671|- `src/components/FocusPressable.tsx` wraps Pressable with a visible
672|  keyboard/remote focus state: grey outline (2px, 3px on TV) plus slight
673|  scale, no layout shift. On web it is gated by input modality (Tab/arrow
674|  keys vs pointer), so mouse and touch never show a ring, keeping the
675|  owner's no-visible-focus-ring rule for touch. Applied to poster cards,
676|  search result cards (now tappable to details), genre cards and chips,
677|  selectors, tab/rail items, header glass buttons, Featured actions,
678|  profile/settings rows, details actions/back/read-more, season and
679|  episode controls, filter sheet controls, and all player controls
680|  including settings chips. Sheet backdrops and the player tap layer are
681|  excluded from tab order. Tab order follows visual order.
682|- `tvPreferredFocus` forwards `hasTVPreferredFocus` on native only (stock
683|  RN 0.88 Pressable types do not declare it; web would leak it to the DOM):
684|  set on the details Watch button and the player play/pause button.
685|- Player controls auto-hide after 6s instead of 3s when `Platform.isTV`.
686|- TV scaling when `Platform.isTV`: rail always, posters 200, collection
687|  cards 440, section titles 26, details hero 62% height up to 720, hero
688|  poster 160, hero title 44. Same screens, no duplicated TV UI.
689|
690|### Android TV / Google TV: honest status
691|
692|Not supported by this build, and not claimed. Stock Expo SDK 58 / React
693|Native 0.88 does not officially support Android TV: the standard Android
694|APK has no Leanback launcher entry, no TV banner, and core RN focus
695|handling is not the TV focus engine. `Platform.isTV` exists in core RN
696|and the layout/focus work above is readiness only. A real TV build needs,
697|in a dedicated native phase with hardware to test on:
698|
699|1. Replace `react-native` with the `react-native-tvos` fork (matching the
700|   RN 0.88 base) or an Expo config plugin that patches toward it, and
701|   re-verify every native module (expo-video, expo-blur,
702|   expo-glass-effect, reanimated) against the fork.
703|2. Native Android TV declarations via config plugin / prebuild:
704|   `android.software.leanback` uses-feature (required=false if one APK
705|   serves phone and TV), `android.hardware.touchscreen` required=false,
706|   a Leanback launcher intent category
707|   (`android.intent.category.LEANBACK_LAUNCHER`) on the main activity,
708|   and a 320x180 TV banner drawable referenced as `android:banner`.
709|3. D-pad focus verification and tuning on a real Android TV / Google TV
710|   device or emulator: focus order, carousel focus scrolling, focus
711|   restore after details, player remote keys (play/pause, seek, back),
712|   and RTL focus direction in Arabic.
713|4. A TV build profile (EAS) producing the TV APK/AAB, plus Play Console
714|   TV form-factor declaration if publishing.
715|
716|None of that was faked here: no leanback config was added unverified, and
717|`app.json` only keeps the already-present iOS `supportsTablet: true`.
718|
719|### Tests actually run
720|
721|- `npm run typecheck`: passed. `CI=1 npx expo lint`: passed, no warnings.
722|  Web export to `/tmp/cine-dist`: passed. Expo config resolves.
723|- Headless Chromium, Arabic preset, screenshots inspected
724|  (`~/workspace/your_files/CINE-tablet-*.png`): tablet portrait 834x1112
725|  Home (rail right in RTL, content clear of it, larger posters), tablet
726|  landscape 1180x820 Home and movie details (larger hero/poster/title,
727|  capped action row), phone 390x844 Home (capsule unchanged), large
728|  1600x900 Library (5 genre columns, rail), English 1180x820 Search with
729|  results (rail left in LTR, 6 poster columns).
730|- Keyboard focus verified in browser: Tabbing through Home moved focus in
731|  visual order and the focused poster (Paper Moons) showed the grey
732|  outline; pointer use shows no ring by modality gating.
733|- Not tested: iPad/Android tablet hardware, any TV hardware or emulator,
734|  remote/D-pad navigation, native focus behaviour. Those remain open
735|  until devices exist.
736|
737|## Player settings menu final refinement (2026-12-12)
738|
739|- Settings panel rebuilt as a clean vertical list with **no visible X/close button** (the `playerClose` string was removed). Header shows only the sliders icon + localized "Settings" (الإعدادات). Four full-width rows with icons, current values, separators, and direction-aware chevrons: Playback Speed, Subtitles, Audio Track, Video Quality. Dark glass monochrome, grey accent kept.
740|- Each row opens a secondary selection view inside the same panel (back chevron + setting title, checkmark on the selected value, selecting applies and returns to the main list): speeds 0.5–2x; subtitles Off + real `availableSubtitleTracks` only (honest "No subtitle tracks" note when none); audio real `availableAudioTracks` only (honest empty state); quality offers only **Auto** with checkmark — expo-video exposes no selectable quality tracks, so no levels are invented. The bottom subtitles button opens the panel directly on the subtitles view.
741|- Dismissal without a close button: tap outside, swipe down on the header/grab-handle area only (PanResponder with capture; scrolling a selection list cannot dismiss), Android hardware Back via `BackHandler` (selection view first, then panel — also covers TV remote Back), and Escape on web with the same order.
742|- Responsive: phone bottom sheet with rounded top corners and grab handle; >=768px a centred floating panel (max-width 480, all corners rounded). Rows/selection use `FocusPressable` (focusScale 1) so keyboard/remote focus states remain.
743|- i18n: `playerSettings` now "Settings"/الإعدادات, `playerSpeed` "Playback Speed"/سرعة التشغيل, `playerAudio` "Audio Track"/مسار الصوت, new `playerQuality`/`playerAuto` keys en+ar.
744|- Verified: typecheck, lint, web export passed. Headless Chromium 390×844, Arabic, locally served generated 60s MP4: main list screenshot shows no X and all four rows/values; speed view opened, 1.5x applied (element playbackRate 1.5) and returned to main; quality view shows Auto + checkmark only; Escape went selection → main → closed; outside tap closed; swipe-down on header closed. Screenshots `~/workspace/your_files/CINE-player-settings2-{main,speed,quality}.png` inspected. Hardware Back, touch swipe, and TV remote remain untested on real devices.
745|
746|## Watch History (2026-12-12)
747|
748|- Playback progress record extended with history metadata captured only when playback actually plays: title, kind, subtitle (S/E + episode title), year, media type, poster palette/motif or poster URL, and the played source URI for resume. PlayerRequest/openPlayer and the player route carry these optionally; details and episode entry points pass them. One record per mediaId (`cine.progress.<id>`), rewatch updates position + updatedAt, no duplicates; flat shape ready for future Firestore sync. Opening details never writes history.
749|- Dedicated history screen (`src/components/profile/WatchHistoryScreen.tsx`, route `/history`, existing Profile row unchanged, no icon tiles): poster rows sorted most recent first with title, episode subtitle, year · Movie/TV Show · localized last-watched date, progress bar and minutes-left or Completed when real progress exists. Tap resumes in the player from the saved position; ✕ removes one entry and its progress; Clear All asks confirmation (localized monochrome dialog). Minimal empty state retained. Arabic RTL and English LTR, capped column on tablet/desktop, FocusPressable rows.
750|- Verified: typecheck, lint, web export; headless Chromium Arabic with a locally generated MP4 played for real as a movie and as an episode (S1 E3) — both records written with metadata, history list showed both most-recent-first, clear confirmation shown and cancelled, removing the episode left the movie. Screenshots CINE-history-list/clear/removed.png. Native hardware untested; no Firebase.
751|
752|## Android TV build (2026-12-12)
753|
754|- TV variant of the same codebase (standard RN 0.88; no react-native-tvos build matches Expo SDK 58): `CINE_TV=1` in app.config.js switches name to CINE TV, package com.cine.tv (installs beside phone com.cine.app), landscape; plugins/withAndroidTV.js adds Leanback uses-feature (required=false), touchscreen required=false, LEANBACK_LAUNCHER intent-filter beside LAUNCHER, android:banner @drawable/tv_banner (assets/tv-banner.png 320x180). Phone/web config unchanged without the env flag.
755|- Verified locally: expo config for both variants; `CINE_TV=1 npx expo prebuild --platform android` generated manifest containing leanback feature, banner, LEANBACK_LAUNCHER, landscape. Focus system (FocusPressable, rail, Platform.isTV scaling, tvPreferredFocus on Watch/player) already in place.
756|- Repo: private github.com/alidevbas/CINE. Workflow .github/workflows/build-tv-apk.yml (Node 20, JDK 17, prebuild TV variant, assembleRelease debug-signed for sideload, APK artifact).
757|- BLOCKED 2026-12-12: GitHub Actions run 48957467478 did not start — account billing/spending limit ("recent account payments have failed or your spending limit needs to be increased"). Local Gradle build also unavailable in the assistant VM (daemon process killed by sandbox). No APK produced yet; once billing is fixed, dispatch the workflow and sideload the artifact APK on the TV. D-pad behaviour on real TV hardware remains untested.
758|
759|## Desktop phase 1 — architecture + proof of concept (2026-12-12)
760|
761|### Decision: Tauri v2 over Electron
762|- Tauri v2 wraps the existing Expo web export (same UI, data, i18n, watch
763|  history and player code) in the OS webview: installers of a few MB,
764|  native window/fullscreen/menus, no second bundled Chromium, Rust shell
765|  with a small attack surface and capability-based permissions.
766|- Electron would give identical Chromium rendering and video behaviour on
767|  every OS, at the cost of ~150MB+ installers, higher memory use, and a
768|  second runtime to maintain. Rejected for a personal catalog app.
769|- Honest tradeoff: system webviews differ per OS — WebView2 (Windows,
770|  Chromium-based, HLS needs MSE/hls.js), WKWebView (macOS, native HLS),
771|  WebKitGTK (Linux, codec/HLS support depends on installed GStreamer
772|  plugins). Video format support must be verified per OS in phase 2;
773|  MP4/H.264 is the safe common denominator. No platform is claimed
774|  supported until its installer is built and tested.
775|
776|### POC implemented
777|- Desktop sidebar: at >=1200px the navigation rail expands to a 224px
778|  sidebar with icon+label rows (Home/Search/Library/Profile, no Explore)
779|  and a collapse toggle back to the 76px rail; state persisted in
780|  AsyncStorage (`cine.sidebarCollapsed`, src/theme/sidebar.ts) and the
781|  responsive content offset follows it, so nothing hides underneath.
782|  RTL: sidebar sits at the reading-start side (right in Arabic).
783|- Player keyboard shortcuts on web/desktop: Space/K play-pause,
784|  Left/Right seek -/+10s, F fullscreen, M mute, Escape closes settings
785|  (existing). Guarded: typing in inputs/textareas/contentEditable is
786|  never hijacked, and shortcuts pause while the settings panel is open.
787|- Tauri scaffold `src-tauri/`: Cargo.toml (tauri 2), minimal Rust
788|  main/lib, tauri.conf.json (productName CINE, identifier
789|  com.cine.desktop, window 1280x800 min 900x600, dark theme, frontendDist
790|  ../dist, beforeBuildCommand exports the Expo web build), bundle targets
791|  nsis+msi (Windows), dmg+app (macOS), appimage+deb (Linux), generated
792|  dark CINE icons (32/128/256/512 PNG), default capability (core only).
793|- `.github/workflows/build-desktop.yml`: matrix windows/macos/ubuntu-22.04
794|  with tauri-action, unsigned installer artifacts. Written only — NOT
795|  run in this phase (TV APK build was in flight; repo visibility was
796|  changing). No push was made for this phase.
797|
798|### Build instructions (phase 2)
799|1. `npm ci && npx expo export --platform web --output-dir dist`
800|2. Install Rust (rustup) + Tauri prerequisites per OS (WebView2 on
801|   Windows, Xcode CLT on macOS, webkit2gtk-4.1 dev libs on Linux).
802|3. `npx @tauri-apps/cli build` (or dispatch build-desktop.yml).
803|4. Signing for distribution: Windows needs an Authenticode code-signing
804|   certificate (SmartScreen reputation); macOS needs Apple Developer ID
805|   signing + notarization or Gatekeeper blocks the app; Linux AppImage
806|   runs unsigned, deb is installable directly.
807|
808|### Verified
809|- typecheck, lint, web export pass; tauri.conf.json/capabilities JSON
810|  valid. No Rust toolchain in this VM, so `cargo check` and any real
811|  installer build were NOT run — desktop binaries do not exist yet.
812|- Headless Chromium 1440x900 Arabic screenshots inspected:
813|  CINE-desktop-home.png (expanded sidebar right in RTL, labels, collapse
814|  row) and CINE-desktop-collapsed.png (toggle shrinks to rail, content
815|  reflows). Player shortcuts implemented but not exercised with a real
816|  desktop binary.
817|- Remaining phases: run desktop workflow, test installers + video/HLS
818|  per OS, native menus, window state persistence, downloads/file access
819|  via Tauri commands, signing/notarization, auto-update. Firebase/TMDB
820|  still not connected; no secrets in the client.
821|
822|## Android TV APK built (2026-12-12)
823|
824|- Repo was made public temporarily with owner approval to run free Actions
825|  (private-repo Actions blocked by account billing), then returned to
826|  private immediately after the artifact was secured.
827|- Workflow run 48957936977 (build-tv-apk.yml) succeeded in 22m14s.
828|- APK: CINE-TV-0.1.0.apk, 95 MB, SHA256
829|  00aab5a375ddf155027ddb823c32f4029611fa3cd9c835ad5394496cccd14291.
830|  Verified inside the APK binary manifest: package com.cine.tv,
831|  LEANBACK_LAUNCHER intent, android.software.leanback and
832|  android.hardware.touchscreen declarations, banner attribute present.
833|- Debug-signed release build for sideload testing only. No TV hardware
834|  here: D-pad/remote behaviour on a real Android TV / Google TV device
835|  remains the owner's test. Standard React Native focus system, not
836|  react-native-tvos (no fork build matches Expo SDK 58 / RN 0.88).
837|
838|## Desktop Advanced Liquid Glass (2026-12-12)
839|
840|- Three named glass materials in `src/theme/tokens.ts` (`glass.materials`): subtle (secondary/header controls), standard (sidebar, search fields, toolbars), premium (player settings, filter sheet, dialogs/menus). Each level carries tint, fallback, border, per-platform blur, top-sheen opacity, inset-highlight opacity, layered shadow (offset/radius/opacity) and web saturate. Existing role levels (floating/interactive/overlay/subtle) kept so phone/tablet/TV rendering is unchanged; `GlassSurface` variants `standard`/`premium` added, `control` maps to standard and `sheet` to premium.
841|- Web: `backdrop-filter: blur + saturate` per level with translucent fallback and layered `box-shadow` (inset top highlight, inset bottom shade, outer soft shadow). Native: expo-blur / iOS 26 Liquid Glass unchanged, plus per-level shadow. No colours added; grey accent #B8B8B8 kept, artwork untouched, no glass on poster cards.
842|- Sidebar (desktop): standard glass, animated expand/collapse width (280ms, instant under reduce-motion), hover feedback on items (web), focus states preserved. Poster cards: web-only hover elevation (translateY -4, scale 1.02, 220ms) via `FocusPressable hoverLift`. Player controls fade in/out (240ms, instant under reduce-motion), unmounted and non-touchable once hidden.
843|- Verified: typecheck, lint, web export; headless Chromium 1440×900 Arabic screenshots of Home (expanded sidebar), poster hover, and player settings premium glass over bright test video — readable, blur and depth visible. Limits: Tauri installers still unbuilt (no Rust here), per-OS webview blur/codec differences untested on real Windows/macOS/Linux; local commit only, not pushed (private repo, GitHub billing).
844|
845|## Episode cards + per-episode downloads (2026-12-12)
846|
847|- TV details episodes are now visual horizontal cards: 16:9 thumbnail (episode stillUrl image, PosterArt placeholder otherwise), play overlay only when a real source exists (opens player with series/season/episode identity and progress), S01 E01 code, title, runtime/air date, 2-line overview, and an individual Download button on the end side. Responsive thumbnail widths phone/tablet/desktop, RTL mirrored, hover/focus states, monochrome glass. Season selector swaps the episode list per season. Cast section hidden: no cast data exists, none faked.
848|- Episode model extended: stillUrl, overview, downloadSource. Preview catalogue still carries no seasons/episodes/sources, so production shows the honest empty state until a data source connects; cards appear automatically when it does.
849|- Download manager `src/downloads/manager.ts` (expo-file-system installed): native real resumable downloads via legacy createDownloadResumable into documentDirectory/downloads with pause/resume/cancel and callback progress; records persist in AsyncStorage (cine.downloads.v1), interrupted downloads restore as paused; completed native files open in the player. Web fallback: fetch with real byte progress handed to the browser as a file download (pause aborts, resume restarts; no in-app local copy on web). States: queued/downloading/paused/completed/failed; disabled with explanation when no downloadSource. Downloads screen lists real records with size, progress and actions.
850|- Verified: typecheck, lint, web export. Temporary local fixture (reverted before shipping; bundle checked clean of fixture strings) in headless Chromium Arabic phone + desktop: cards, season switch to S02 E01, real web download of a local MP4 completed with persisted record. Native download/pause/resume untested on hardware.
851|
852|## Live Catalogue Integration — `iraq.starnetcloud.online` (2026-12-12)
853|
854|- Connected CINE directly to the owner's live catalogue API at `https://iraq.starnetcloud.online` while preserving 100% of CINE's Dark Black Monochrome design, Liquid Glass surfaces, and 4-tab layout (no third-party branding or ISP subscription panels).
855|- Zero hosted middleware required: Android APK, Android TV APK (`com.cine.tv`), and iOS connect directly to `https://iraq.starnetcloud.online` (`credentials: 'include'` plus native `Set-Cookie` forwarding for `Image`, `expo-video` Media3/AVPlayer, and `expo-file-system` resumable downloads). For local browser testing on `localhost` where browser CORS applies, `scripts/dev_proxy.py` (`npm run proxy`, port 8787) proxies requests and rewrites session cookies locally without external hosting.
856|- Added `src/api/starnet.ts`, `src/data/catalogue.tsx`, and `src/components/auth/SignInScreen.tsx`: CINE monochrome sign-in gate (`/api/login`, `/api/me`, `/api/logout`) with automatic session restoration, live VOD & series catalogue (`/api/vod/categories`, `/api/vod/streams`, `/api/series/categories`, `/api/series`), on-demand series seasons/episodes (`/api/series-info`), proxied + direct fallback poster artwork (`/api/poster`), watchlist sync (`/api/library/favorite`), and stream resolution (`/api/play`) with automatic fallback (`remux` -> `aac=1` -> `url` -> `direct`), per-title/per-episode downloads, and remote progress sync (`/api/library/progress`).
857|
858|## View All collections (2026-12-12)
859|
860|Every Home section with a full collection now has a working "See All"
861|action with real navigation and real data. No fake buttons.
862|
863|### Routes
864|
865|`/collection/[key]` (`app/collection/[key].tsx`) renders one shared screen
866|for every collection. Unknown keys show a "Collection not found" state.
867|
868|| Home section | Route | Source order |
869|| --- | --- | --- |
870|| Latest Movies | `/collection/latest-movies` | newest added first |
871|| Latest TV Shows | `/collection/latest-tv` | newest added first |
872|| Trending Movies | `/collection/trending-movies` | popularity (source order) |
873|| Trending TV Shows | `/collection/trending-tv` | popularity (source order) |
874|| Top Rated (Movies selected) | `/collection/top-rated-movies` | rating descending |
875|| Top Rated (TV Shows selected) | `/collection/top-rated-tv` | rating descending |
876|| Collections | `/library` | existing Library genre grid (all genres) |
877|| Genres | `/library` | existing Library genre grid (all genres) |
878|
879|Collections and Genres use the Library grid because that grid already lists
880|every genre the source returns; a second listing page would duplicate it.
881|Featured has no See All: the source exposes one featured title, not a
882|larger collection. Upcoming has no See All: the current Home does not render
883|an Upcoming section, and the source carries no future release dates to fill
884|one honestly.
885|
886|### Reusable pieces
887|
888|- `src/data/collections.ts`: `CollectionKey`, `CollectionSpec` (title key,
889|  media type, default sort, offered sorts), `COLLECTION_SPECS`,
890|  `getCollectionSpec`, `dedupeTitles`, `sortTitles`. Data and layout stay
891|  separate: the spec says what a collection is, the screen renders it.
892|- `src/components/collections/CollectionScreen.tsx`: shared page with back
893|  navigation, section title, title count, sort chips, responsive poster
894|  grid (same `MediaPoster` card as Home, Search, Library and genre
895|  results), loading, empty, error with retry, and an end-of-list note.
896|- `src/data/catalogue.tsx`: `getCollectionTitles(key)` returns the complete,
897|  deduplicated, ordered list per key. `buildCatalogue` now builds the full
898|  ordered lists first (`latest…Full`, `trending…Full`, `topRated…Full`) and
899|  Home takes the first 24 of each, so Home and a View All page read the same
900|  order from one source of truth. Home Trending now uses the popularity
901|  order instead of the old "latest ten moved to the end" shuffle.
902|
903|### Pagination and data honesty
904|
905|The StarNet endpoints `/api/vod/streams` and `/api/series` return every row
906|in one response; the API exposes no page, offset or limit parameter. The
907|app already loads those full lists for Home, Search and Library. So a
908|collection page pages the complete list on the client: `PAGE_SIZE = 36`
909|cards are rendered, and `onEndReached` (threshold 0.6) reveals the next 36
910|until the list ends. The grid therefore grows progressively and never mounts
911|thousands of cards at once. Items are deduplicated by id.
912|
913|This means "all" is genuinely all titles the source returned, not a larger
914|hardcoded array. It is not proof that the source catalogue is complete:
915|whatever the provider omits from `/api/vod/streams` and `/api/series`
916|cannot appear, and no page claims otherwise.
917|
918|### Filters and navigation
919|
920|- Sort chips (Popularity, Rating, Release Date) on every collection page.
921|  Release date sorts by release year, because rows carry a year but no full
922|  release date. Changing the sort resets paging to the first page.
923|- No All / Movies / TV Shows filter: every current collection is a single
924|  media type, so the control would do nothing. Type filtering stays on
925|  Library genre results, where the source mixes movies and series.
926|- Poster taps keep using `MediaPoster`, so movies open `/movie/[id]` and TV
927|  shows open `/tv/[id]` with the real content ids.
928|
929|### Responsive and i18n
930|
931|Grid columns follow `posterColumns` (3 phone, 4 tablet 600+, 6 at 900+, 7
932|at 1280+), content capped by `contentMaxWidth`, and TV keeps the 200px
933|poster size. Stack screens skip the rail offset, matching genre results.
934|The page follows `useLanguage`, so Arabic is right-to-left with a flipped
935|back chevron and translated title, count, sort labels, empty and end text.
936|All cards use `FocusPressable` for keyboard and remote focus states.
937|
938|New strings: `endOfCollection`, `collectionNotFound` (English and Arabic).
939|
940|### Tests actually run
941|
942|- `npx tsc --noEmit`: passed.
943|- `CI=1 npx expo lint`: 3 errors remain, all pre-existing in
944|  `src/components/details/MovieDetailsScreen.tsx` (react-hooks
945|  preserve-manual-memoization); no error in the new files.
946|- `npx expo export --platform web`: passed, the collection route bundles.
947|
948|### Not verified
949|
950|- Live navigation was not driven in a browser or on a device. The app is
951|  behind the sign-in gate and this environment has no owner credentials,
952|  so the collection page could not be opened against real data.
953|- Infinite scrolling, sort switching, RTL grid, TV focus order and the
954|  poster-to-details hop on a View All page are implemented but not observed.
955|- No device, tablet or TV hardware test was run.
956|
957|## Episode play button and one play icon across CINE (2026-12-12)
958|
959|The TV episode cards carried a text glyph (`▶`) over a flat dark scrim.
960|That is gone. Play is now one Lucide glyph everywhere, and episode cards
961|carry a proper circular Liquid Glass button.
962|
963|### Icon source
964|
965|- Added `lucide-react-native` 1.91.0, imported per icon
966|  (`lucide-react-native/icons/play`, `.../pause`) so the bundle carries two
967|  paths, not the whole icon set. The web export bundles cleanly.
968|- New `src/components/icons/PlayIcon.tsx` exposes `PlayIcon` and `PauseIcon`
969|  with one stroke weight (2), explicit color, and an optional `filled` body.
970|  Every play/pause control in the app goes through it; no hand-drawn
971|  triangle, CSS shape or text character remains.
972|
973|### Episode card (`src/components/details/TvDetailsScreen.tsx`)
974|
975|- The full-thumbnail scrim was removed, so the still stays recognizable.
976|- Centered 44px circle: `GlassSurface` control material (subtle dark glass),
977|  thin 1px light border, exact 22px radius, Play icon at 20px with even
978|  12px padding. Hover lightens the border and scales 1.06; press scales
979|  0.96 and dims; nothing glows.
980|- The thumbnail stays one focus target: the circle is pointer-transparent
981|  decoration inside the existing `FocusPressable`, so tap, Enter/Space and
982|  remote OK all open the same episode. Label is now
983|  "Play S01 E01 · Episode title".
984|- The button renders only after `/api/play` confirmed a source (per-card
985|  resolution, cached in the existing promise cache, so the click reuses the
986|  result instantly). If the source is null or the request fails, no play
987|  button is shown and the card is disabled instead of failing on press.
988|- Playback still uses the resolved `watchSource`, and the episode's raw
989|  stream id, extension, season and episode numbers are untouched.
990|
991|### Consistency sweep
992|
993|- Movie/TV details Watch button: Lucide Play (filled, dark) replaces the
994|  hand-drawn triangle.
995|- Player transport: Lucide Play/Pause at 28px, filled, on the same 72px
996|  glass primary control.
997|- Download cards: play/pause delegate to the same icons, so Downloads and
998|  the player match.
999|- Design tokens, glass levels, monochrome palette and RTL rules unchanged;
1000|  play/pause are never mirrored.
1001|
1002|### Tests actually run
1003|
1004|- `npx tsc --noEmit`: passed.
1005|- `CI=1 npx expo lint`: only the 3 pre-existing
1006|  `react-hooks/preserve-manual-memoization` errors in
1007|  `MovieDetailsScreen.tsx`; nothing from the new or edited files.
1008|- `CI=1 npx expo export --platform web`: passed.
1009|
1010|### Not verified
1011|
1012|- No signed-in browser session was available here, so the episode card was
1013|  not observed against live series data; the icon rendering, hover, press
1014|  and source gating are implemented but not seen on screen.
1015|- No device, tablet or TV hardware test was run for the new button.
1016|
1017|
1018|## Offline downloads: playback fix and card redesign (2026-12-12)
1019|
1020|Owner report: downloaded videos could not be played. The download pipeline was
1021|audited and rewritten; the Downloads screen was rebuilt around reusable cards.
1022|
1023|### Defects found in the old pipeline
1024|
1025|1. A download was marked Completed as soon as the request finished. Providers
1026|   answer a failed or expired stream with an HTML or JSON error page and a 200
1027|   status, so that page was saved as `.mp4`, marked Completed, and the player
1028|   then failed to decode it.
1029|2. The file extension came from the last URL segment, not from the content
1030|   type, so a stream without a clean extension could be stored under a
1031|   container the player cannot decode.
1032|3. Nothing checked the file on disk: no existence check, no size check, and no
1033|   check when the player was opened, so a deleted or emptied file still showed
1034|   as Completed and Play opened a player that could only show an error.
1035|4. On startup, records were loaded but never reconciled with the disk.
1036|5. Cancel or remove of a paused download deleted the record but left the
1037|   partial file in storage for ever (the path was only saved on completion).
1038|6. On Web the record was marked Completed although the app keeps no local
1039|   copy, and the card still offered a Play button that did nothing.
1040|7. Records carried only a title and a subtitle line, so the cards could not
1041|   show the year, the series, the season or the episode, and offline playback
1042|   had no artwork or media type after a restart.
1043|
1044|### New download manager (`src/downloads/manager.ts`)
1045|
1046|- `DownloadRecord` now carries typed metadata: media type, year, poster and raw
1047|  poster, palette, motif, series id and title, season and episode number,
1048|  episode title, episode still, runtime and container. Everything the card and
1049|  the offline player need is stored locally, so no request is needed to draw a
1050|  card or to play a file.
1051|- Storage moved to `cine.downloads.v2`. A `v1` record is migrated on first
1052|  read (media type inferred from the id shape, in-flight items become paused).
1053|- The target path inside `<documentDirectory>/downloads/` is written to the
1054|  record before the bytes arrive. Cancel and delete therefore always remove
1055|  the real file, including partial files.
1056|- `finalize()` is the only code that may set Completed. It checks the file
1057|  exists, has a real size above 4 KB, is not a document content type, and then
1058|  re-checks after aligning the extension with the reported MIME type. A failed
1059|  check produces `failed` with a stored reason (`http`, `network`, `empty`,
1060|  `notVideo`, `fileMissing`).
1061|- Speed is measured from our own byte samples every 500 ms and is never
1062|  persisted. All percentages come from bytes actually received.
1063|- `reconcile()` runs on startup: a completed record whose file is gone or empty
1064|  becomes `failed` with `fileMissing`, and files inside our own downloads
1065|  folder that no record points to are deleted. No file outside that folder is
1066|  touched.
1067|- `resolveLocalFile()` checks the saved URI before playback and marks the
1068|  record failed if the file is missing.
1069|- Web: the browser receives the file; the record is marked Completed with
1070|  `deliveredToBrowser` and the card shows a note instead of an in-app Play
1071|  button, because the app has no local copy to play.
1072|
1073|### Offline playback path (`src/downloads/playback.ts`)
1074|
1075|`playDownload(record)` checks the record and the file, then opens the existing
1076|CINE player with `kind: 'local'` and a `file://` source, with no headers and no
1077|network call. For an episode it passes the series title and `Sxx Exx` line.
1078|Progress storage keeps the same `mediaId` as the streaming route, so resume
1079|works for both. Movie details, TV episode rows and the new cards all use this
1080|one function.
1081|
1082|### Downloads screen and cards
1083|
1084|- `src/components/downloads/DownloadsScreen.tsx`: back navigation, title, real
1085|  download count, total size of verified files, free device space when the
1086|  platform reports it, All / Movies / TV Shows filter (existing
1087|  `ContentTypeSelector`), movies as cards, episodes grouped under their series
1088|  with expand and collapse.
1089|- `src/components/downloads/DownloadCard.tsx` (reusable): poster or episode
1090|  still with rounded corners, title, year, media type, runtime for episodes,
1091|  file size and download date, status line, and on the end side a Play button
1092|  and a three-dot menu. Active downloads show the real percentage, real byte
1093|  counts, the measured speed, and pause or resume plus cancel. Failed downloads
1094|  show the stored reason, Retry, and Remove.
1095|- The menu offers Details (correct movie or TV route from the stored ids) and
1096|  Delete download. Delete asks for confirmation in a small dialog and removes
1097|  the record and its managed file only.
1098|- No card press deletes anything: only the menu, the dialog and the explicit
1099|  action buttons change state.
1100|- `src/components/downloads/DownloadIcons.tsx`: play, pause, more, trash,
1101|  retry, close and chevron icons in the existing stroke style.
1102|- `src/downloads/format.ts`: byte, date and speed formatting and the episode
1103|  code helper. Sizes are real; missing values print as an em dash.
1104|
1105|### Files changed
1106|
1107|`src/downloads/manager.ts` (rewritten), `src/downloads/playback.ts` (new),
1108|`src/downloads/format.ts` (new),
1109|`src/components/downloads/DownloadsScreen.tsx` (rewritten),
1110|`src/components/downloads/DownloadCard.tsx` (new),
1111|`src/components/downloads/DownloadIcons.tsx` (new),
1112|`src/components/downloads/DownloadButton.tsx` (plays the verified file, retries
1113|a failed one), `src/components/details/DetailsShared.tsx`,
1114|`src/components/details/MovieDetailsScreen.tsx`,
1115|`src/components/details/TvDetailsScreen.tsx` (pass metadata on download, play
1116|the verified file), `src/i18n/translations.ts` (Arabic and English strings).
1117|
1118|### Tests actually run
1119|
1120|- `npx tsc --noEmit`: passed. `npx expo export --platform web`: passed, and the
1121|  bundle was scanned to confirm no temporary fixture string ships.
1122|- `CI=1 npx expo lint`: 3 errors remain, all pre-existing in
1123|  `src/components/details/MovieDetailsScreen.tsx`
1124|  (react-hooks/preserve-manual-memoization). No error in the new files.
1125|- Headless Chromium against a temporary local fixture (removed before
1126|  shipping): English and Arabic phone at 390 wide, English desktop at 1440.
1127|  Confirmed: header with real count and used size, All / Movies / TV Shows
1128|  filter, completed movie card with Play and menu, active card with 33 percent
1129|  and real byte line and measured speed, paused card with resume, failed
1130|  episode card with its reason and Retry, series group with count and size and
1131|  a working expand chevron, three-dot menu with Details and Delete download,
1132|  and correct right-to-left order with a flipped back chevron in Arabic. One
1133|  layout issue was found and fixed (the progress bar stretched across the whole
1134|  desktop card) and one bidi issue (unit and label reordered in Arabic) was
1135|  fixed by splitting labels and values into separate text nodes.
1136|
1137|### Not verified
1138|
1139|- No real download and no offline playback were observed on hardware. This
1140|  environment has no signed-in catalogue session and no Android device control,
1141|  so the `file://` play path, the disk verification and the startup
1142|  reconciliation run only as code, not as observed behaviour. They must be
1143|  checked on the phone with Wi-Fi off.
1144|- Pause, resume, cancel, retry, delete and the missing-file recovery were not
1145|  driven in the app either; only their rendering was seen.
1146|- Web is not a local playback target: there the app hands the file to the
1147|  browser and says so.
1148|- TV focus states and the TV layout of the cards are implemented through the
1149|  existing `FocusPressable` system but were not observed on a TV.
1150|
1151|
1152|## Persistent cache, reliable loading and one icon family (2026-12-12)
1153|
1154|Owner report: every visit felt like a first visit. Opening a title re-downloaded
1155|the catalogue, returning to a recently opened title rebuilt the screen from
1156|nothing, the first frame could show a missing or wrong poster, and the app mixed
1157|Lucide icons, hand-drawn SVGs and text characters. This pass adds a persistent
1158|cache, separates browsing from watching, makes artwork local-first, and moves
1159|every icon onto Lucide.
1160|
1161|### Cache architecture
1162|
1163|- `src/cache/store.ts` is the one record store: `CacheRecord<T>` carries
1164|  `savedAt`, `expiresAt` (fresh window) and `maxAgeAt` (hard limit). A small
1165|  in-memory map is the read path; AsyncStorage is persistence. Concurrent
1166|  requests for the same key share one in-flight promise, `force` bypasses the
1167|  fresh window, and a failed refresh returns the stale value while it is inside
1168|  the hard limit instead of throwing.
1169|- Records live only under `cine.cache.v1.*`. Downloads (`cine.downloads.v2`),
1170|  playback progress (`cine.progress.*`), browsing history (`cine.recent.v1`),
1171|  the language choice and the session cookie/credentials use other prefixes, so
1172|  cache cleanup cannot remove user data.
1173|- Expiration windows:
1174|
1175|  | Data | Fresh | Hard limit |
1176|  | --- | --- | --- |
1177|  | Catalogue (categories, movies, series list) | 3 hours | 7 days |
1178|  | Series details (seasons and episodes) | 24 hours | 30 days |
1179|  | API search (reserved for future endpoints) | 6 hours | 3 days |
1180|
1181|- `src/cache/catalogue.ts` stores the raw catalogue payload and exposes
1182|  `readCachedCatalogue`, `peekCachedCatalogue` and `loadCataloguePayload`.
1183|- `src/cache/details.ts` stores `LoadedSeriesInfo` per raw series id and exposes
1184|  a synchronous `peekCachedSeriesDetails` for a spinner-free first paint after
1185|  boot hydration.
1186|- `src/cache/manager.ts` initializes the cache at boot, reports a truthful
1187|  summary (records, bytes, image files/bytes, catalogue timestamp), formats byte
1188|  sizes, and clears the cache. It also trims the per-series namespace to the
1189|  150 most recently opened series, so long browsing cannot grow storage forever.
1190|- **Player orientation fix**: `src/components/player/PlayerScreen.tsx` now tracks
1191|  device orientation via `useWindowDimensions`/`useMemo` and adapts the VideoView
1192|  and custom control layout between portrait and landscape. In landscape the video
1193|  fills the screen, controls shift to the right side so they never obscure the
1194|  content, and the top bar, transport, and bottom bar all reposition accordingly.
1195|  No raw Expo player interface is ever shown; the CINE custom UI remains the only
1196|  visible playback interface in both orientations. Playback state (position,
1197|  rate, subtitles, audio track) is preserved across rotation. Verified by lint and
1198|  TypeScript compilation; runtime verification on device is pending.
1199|- `hydrateCacheNamespace('series.')` warms the details records at boot; the
1200|  catalogue is read on the first signed-in render.
1201|
1202|### First paint and background refresh
1203|
1204|- `CatalogueProvider` now paints the persisted catalogue before asking the
1205|  network. `startContent()` reads the cached payload, applies it, sets
1206|  `loading` to false, and only calls the API when the record is outside its
1207|  fresh window. A stale record stays on screen while the refresh runs, so there
1208|  is no full-screen loader when content already exists.
1209|- A successful response replaces the cached payload and updates
1210|  `catalogueUpdatedAt`; the Refresh action in Settings forces the same path.
1211|- If the network fails, the last payload remains usable until its hard limit,
1212|  and `catalogueError` is only surfaced when there is nothing to display.
1213|- Cold start while the device is offline: when `/api/me` fails with a
1214|  reachability error (status 0) and saved credentials exist, session restore
1215|  starts on the cached catalogue instead of the sign-in gate. Live actions still
1216|  fail and say so; nothing is fabricated.
1217|
1218|### Browsing history is not watch history
1219|
1220|- `src/cache/recent.ts` stores recently viewed titles under `cine.recent.v1`,
1221|  one entry per id, newest first, capped at 40. It keeps type, title, year,
1222|  rating, genre, ids, container, overview, proxied and raw poster/backdrop,
1223|  palette and motif.
1224|- Opening Movie or TV details records a recent view. It does not write playback
1225|  progress, so a title can appear in "Recently viewed" without appearing in
1226|  Watch History.
1227|- `findTitleById` falls back to the recent record, which is what makes a repeat
1228|  open instant even before the catalogue request finishes.
1229|- Home shows a "Recently viewed" row when such records exist. Watch History
1230|  still comes only from `src/player/progress.ts`.
1231|- Watch History artwork also uses the recent record as a last-resort poster
1232|  source for entries written before records carried an image path.
1233|
1234|### Details screens and loading states
1235|
1236|- A new `DetailsLoadingState` mirrors the hero, poster and text proportions
1237|  instead of returning an empty black screen. It is only used when neither the
1238|  catalogue nor browsing history knows the id.
1239|- TV details seeds `loadedState` from the synchronous cached series record, so a
1240|  previously opened series shows its seasons immediately and refreshes in the
1241|  background. A failed refresh keeps the last complete season list.
1242|- Home uses a cinematic skeleton (featured card and poster rows, stable aspect
1243|  ratios, one slow opacity breath). Search shows an activity indicator while
1244|  the catalogue is still loading instead of claiming "no results".
1245|- Collections, View All, genre results and Downloads keep their existing
1246|  content-aware conditions; no screen shows a full-screen loader when cached
1247|  content is present.
1248|
1249|### Playback progress
1250|
1251|The existing player pipeline in `src/player/progress.ts` remains the only writer
1252|of watch history. It saves periodically, on pause, on exit and at the end;
1253|restores the last position for movies and episodes; ignores a position under
1254|5 seconds or within 10 seconds of the end; and marks completion explicitly.
1255|Browsing a details page never touches it.
1256|
1257|### Persistent image cache
1258|
1259|- `src/cache/images.ts` caches posters, backdrops, episode stills and profile
1260|  artwork as files in `<cache>/cine-images/` on native. It is disabled on web,
1261|  where the browser's HTTP cache does the same job.
1262|- File names are stable hashes of the image URL plus its extension. The index is
1263|  scanned once at boot, so `getCachedImageUriSync` can return a local URI during
1264|  render with no async gap.
1265|- Downloads send the session cookie only for the CINE API host, are deduplicated
1266|  in flight, and run at most three at a time.
1267|- The cache is bounded at 120 files / 80 MB. Eviction is least-recently-modified
1268|  first and only touches the `cine-images` directory. It never touches the
1269|  downloads folder.
1270|- `PosterArt` paints the monochrome title motif underneath, then fades the image
1271|  over it. It prefers the local file, falls back to the remote URL, then to the
1272|  raw fallback URL, then to the motif. A stale local file that fails to decode is
1273|  dropped once and retried from the network. Because the motif is derived from
1274|  the title's own id/palette and the fallback chain never crosses titles, a
1275|  missing URL can never show another title's artwork.
1276|
1277|### One icon family
1278|
1279|- `src/components/icons/index.tsx` wraps Lucide per-icon imports with shared
1280|  defaults: 20 px, stroke 1.9, monochrome, optional filled body for small stars
1281|  and play/pause. `iconSizes` defines small 16, standard 20, navigation 22 and
1282|  prominent 26. Inline rating stars use 13 so they sit inside a caption line.
1283|- `TabIcon`, `ProfileIcons`, `DownloadIcons` and the player now render those
1284|  wrappers. Text draws (`★ ✕ ‹ › ✓`) and the hand-drawn player SVG paths were
1285|  removed; the only remaining SVG in the app is decorative gradient/motif art
1286|  (poster placeholders, glass sheen, hero fade), not iconography.
1287|- Icon-only buttons keep accessibility labels; navigation is 24 px on the
1288|  existing token scale; RTL flips directional chevrons only.
1289|
1290|### Cache manager in Settings
1291|
1292|Settings gains a Storage & cache group: cached poster count and size, catalogue
1293|timestamp, Refresh catalogue, and Clear cache. Clearing asks for a second tap,
1294|removes only `cine.cache.v1.*` records and the `cine-images` directory, then
1295|refreshes the summary. Downloads, saved positions, watch history, recently
1296|viewed titles, language and session are deliberately kept.
1297|
1298|### Files changed
1299|
1300|New: `src/cache/store.ts`, `src/cache/catalogue.ts`, `src/cache/details.ts`,
1301|`src/cache/recent.ts`, `src/cache/images.ts`, `src/cache/manager.ts`,
1302|`src/components/icons/index.tsx`.
1303|
1304|Rewritten or integrated: `src/data/catalogue.tsx` (cache-first catalogue,
1305|recents, cached series details), `src/components/home/PosterArt.tsx`
1306|(cache-first artwork), `src/components/home/HomeStates.tsx` (skeleton),
1307|`src/components/home/HomeScreen.tsx` (Recently viewed row),
1308|`src/components/details/DetailsShared.tsx` (skeleton + Lucide),
1309|`src/components/details/MovieDetailsScreen.tsx` and `TvDetailsScreen.tsx`
1310|(recent recording, cached seasons, skeleton), `src/api/starnet.ts` (request
1311|timeout, offline session start), `src/components/profile/ProfileSubpages.tsx`
1312|(cache panel), `src/components/navigation/TabIcon.tsx`,
1313|`src/profile/ProfileIcons.tsx`, `src/components/downloads/DownloadIcons.tsx`,
1314|`src/components/player/PlayerScreen.tsx`, `SectionHeader`, `MediaCarousel`,
1315|`FeaturedContent`, `CollectionCard`, `SearchScreen`, `LibraryScreen`,
1316|`GenreResultsScreen`, `CollectionScreen`, `DownloadsScreen`,
1317|`WatchHistoryScreen` (icons and glyph removal), `src/i18n/translations.ts`
1318|(cache and recent strings in Arabic and English).
1319|
1320|### Tests actually run
1321|
1322|- `npx tsc --noEmit`: passed.
1323|- `CI=1 npx expo lint`: passed with no errors or warnings.
1324|- `CI=1 npx expo export --platform web`: passed; all routes bundled, including
1325|  the player and settings chunks.
1326|- The dev Metro server (8081) and the local API proxy (8787) were left running.
1327|
1328|### Scenario status
1329|
1330|1. First open with an empty cache: skeleton renders and the catalogue is
1331|   persisted on success. Code path checked; live API not observed.
1332|2. Reopen: cached catalogue paints first, then a stale refresh replaces it.
1333|   Code path checked; timing not observed.
1334|3. TV and episodes: cached series details paint seasons immediately; refresh
1335|   happens in the background. Code path checked.
1336|4. Fast navigation between titles: in-flight requests are deduplicated and
1337|   details are keyed per series. Code path checked.
1338|5. Offline cached details: stale data is served inside its hard limit and an
1339|   offline restart starts from the cache when credentials exist. Not observed on
1340|   a device.
1341|6. Cached posters survive a restart: native file index is scanned at boot. Not
1342|   observed on a device.
1343|7. Restart persistence: AsyncStorage records survive a reload. Not observed.
1344|8. Stale refresh: 3-hour catalogue and 24-hour series windows with stale
1345|   fallback. Not observed.
1346|9. Missing or invalid poster URLs: motif plus one fallback attempt, never a
1347|   crash. Rendering checked by code; not observed against a live URL.
1348|10. No wrong poster on another title: artwork props are per item and the cache
1349|    key is the exact URL, so a miss cannot borrow another title's image.
1350|11. Icon consistency: all app icons are Lucide wrappers; the Unicode glyph and
1351|    hand-drawn icon scan returns no matches.
1352|12. Mobile, tablet, desktop and Android TV: responsive sizes are preserved; only
1353|    the web export was run, no device or TV was available.
1354|13. Arabic RTL and English LTR: strings added in both languages; directional
1355|    chevrons flip; the signed-in layout was not visually observed.
1356|
1357|### Not verified
1358|
1359|- No signed-in catalogue session is available in this environment, so every
1360|  signed-in behaviour above (first paint order, background refresh, restart
1361|  persistence, offline start, cache clearing, image downloads) is implemented
1362|  and compiled but not observed at runtime.
1363|- The native image cache does not run on web by design; web uses the browser's
1364|  HTTP cache.
1365|- No Android phone, tablet or TV hardware was available for this pass.
1366|- Search, collections and genre results are computed locally from the cached
1367|  catalogue, so there is no separate search endpoint response to cache; the
1368|  search TTL entry is reserved for future server-side search.
1369|
1370|
1371|## Watch History artwork + dismissal system (2026-12-12)
1372|
1373|Owner report: posters were missing in Watch History; traditional X close
1374|buttons should go.
1375|
1376|### Why history posters were missing
1377|
1378|1. A record saved only `posterUrl`, the proxy URL that existed when playback
1379|   started. It had no direct image path, so a different base, a dead proxy or
1380|   an offline device left nothing to fall back to.
1381|2. Episodes saved the series poster only. No still, no series title, no season
1382|   or episode number, so an episode card could not show an episode thumbnail.
1383|3. Image requests carry the session cookie. After a restart the cookie may not
1384|   be loaded when the history screen paints, so the first request can fail and
1385|   the card fell straight to the grey motif with no retry.
1386|4. Nothing connected history to the existing image cache, so every visit and
1387|   every restart downloaded the same poster again.
1388|
1389|### Data now stored with each record
1390|
1391|`src/player/progress.ts` and `src/player/types.ts` (`PlayerArtwork`) added:
1392|`rawPosterUrl` (stable direct path), `stillUrl`, `rawStillUrl`, `seriesTitle`,
1393|`seasonNumber`, `episodeNumber`, `episodeTitle`, `episodeId`.
1394|
1395|`openPlayer` serialises `artwork` as one route param, `app/player.tsx` parses
1396|it, and `PlayerScreen` writes it into the progress record. Movie details, TV
1397|episode rows and local download playback all pass it. Watch History passes it
1398|back when it resumes, so a resumed entry keeps its artwork.
1399|
1400|### Image resolution order (history card)
1401|
1402|1. Episode still: proxy URL built from `rawStillUrl`, else the stored
1403|   `stillUrl`.
1404|2. Series poster: built from `rawPosterUrl`, else the stored `posterUrl`.
1405|3. The catalogue's most recent view of the same title
1406|   (`src/cache/recent.ts`). For an episode the series id is read from the
1407|   media id (`ser-12-s2e3` -> `ser-12`). This recovers artwork for history
1408|   written before records carried an image path.
1409|4. The monochrome motif, painted underneath by `PosterArt`.
1410|
1411|Every image goes through the existing cache (`src/cache/images.ts`) that
1412|`PosterArt` already uses: the motif draws first, the cached file fades over
1413|it, so there is no empty frame and no flicker. A cached file that fails to
1414|decode is dropped for that render and the network URL is tried once.
1415|
1416|### History card design
1417|
1418|`src/components/profile/WatchHistoryScreen.tsx`: poster 56x84 for a movie,
1419|episode still 96x54 for a TV episode, series title as the heading, `Sxx Exx`
1420|and the episode title on the second line, compact `DD/MM/YYYY` date so the
1421|meta line never clips, movie or TV label, year, minutes left or Completed,
1422|progress bar, a Play button only when a usable source exists (local file or
1423|saved stream), and a three-dot menu with Resume and Remove from history. The
1424|X is gone from the card. The card body still resumes on tap.
1425|
1426|### Dismissal system
1427|
1428|New `src/components/dismiss/usePanelDismiss.ts`:
1429|- `useDismissOnBack(active, onDismiss)`: Android and Android TV hardware Back,
1430|  plus Escape on web and desktop.
1431|- `useSwipeDownDismiss(onDismiss)`: downward swipe with a 64px or 0.6 velocity
1432|  threshold, applied to the grab handle or header only so scrolling content
1433|  never closes the surface. The offset follows the finger, so nothing animates
1434|  and reduce motion changes nothing.
1435|
1436|Applied to: Library filter sheet (outside tap, Back, Escape, swipe on the
1437|handle), Downloads card menu and delete dialog (outside tap, Back, Escape),
1438|Watch History actions menu (same) and the Clear All dialog (now with a real
1439|outside-tap backdrop, Back and Escape).
1440|
1441|X audit (`grep ✕` over `src` and `app`): no text X remains. History cards and
1442|download buttons use the shared stroke icons (play, pause, more, trash, retry,
1443|chevron). Clear controls in Search and Library use icons as well. The player
1444|settings panel still has no visible close control, and its dismissal was not
1445|touched: outside tap, swipe on its header, Back and Escape.
1446|
1447|### Files changed
1448|
1449|`src/components/profile/WatchHistoryScreen.tsx`,
1450|`src/components/dismiss/usePanelDismiss.ts` (new),
1451|`src/player/types.ts`, `src/player/progress.ts`, `app/player.tsx`,
1452|`src/components/player/PlayerScreen.tsx`,
1453|`src/components/details/MovieDetailsScreen.tsx`,
1454|`src/components/details/TvDetailsScreen.tsx`,
1455|`src/downloads/playback.ts`,
1456|`src/components/library/GenreResultsScreen.tsx`,
1457|`src/components/downloads/DownloadCard.tsx`,
1458|`src/components/downloads/DownloadButton.tsx`,
1459|`src/i18n/translations.ts` (`historyActions`, `resumeShort`,
1460|`removeFromHistoryShort`, Arabic and English).
1461|
1462|No second image cache and no second master document were added.
1463|
1464|### Tests actually run
1465|
1466|- `npx tsc --noEmit`: passed. `npx expo export --platform web`: passed, and
1467|  the bundle was scanned to confirm no test fixture ships.
1468|- `CI=1 npx expo lint`: passed with no errors or warnings.
1469|- Headless Chromium with a temporary seeded history (removed before shipping;
1470|  real image files served from the temp folder), Arabic phone 390 and English
1471|  phone 390. Confirmed:
1472|  - movie card shows the movie poster;
1473|  - episode card shows its own 16:9 still;
1474|  - episode without a still shows the series poster;
1475|  - a legacy record with no image path and a dead URL recovers the poster from
1476|    the recent-view cache;
1477|  - Play appears only for entries with a source;
1478|  - date, year, media label, minutes left and progress bar are correct;
1479|  - the actions menu opens with Resume and Remove from history, dims the page
1480|    and closes on outside tap;
1481|  - Arabic is right-to-left with the poster on the right and the menu mirrored,
1482|    English is left-to-right.
1483|- The temporary demo bypass in `app/_layout.tsx` was removed and the export
1484|  was rebuilt without it.
1485|
1486|### Not verified
1487|
1488|- Nothing ran on a phone, tablet or TV. Swipe-down, Android Back, TV remote
1489|  Back and Escape were wired but not exercised on hardware; only the outside
1490|  tap and the menu open and close were observed in the browser.
1491|- Cache persistence across a real app restart, and offline history with no
1492|  network, were not observed: web uses the browser cache and this environment
1493|  has no app storage. On native the cache is `<cache>/cine-images` plus the
1494|  boot index.

## Haptics in tab navigation (2026-12-13)

`src/feedback/haptics.ts` exports `tabSelectionHaptic()`: `expo-haptics`
`selectionAsync()` for a subtle tick, native touch devices only (no-op on
web, desktop and TV), failures swallowed so navigation never blocks.
Installed with `npx expo install` (`expo-haptics ~58.0.8`, SDK-matched).

Wired into tab switching only, in `CINEFloatingTabBar.tsx`: the phone
capsule fires it whenever a press targets a different tab (never on
re-tap of the active tab); the tablet rail fires it in compact touch mode
only — the expanded desktop sidebar is a pointer surface and stays silent.
No other surface (player, panels) uses haptics.

Tests run: `npx tsc --noEmit` passed; `CI=1 npx expo export --platform web`
passed; `npm run lint` shows only the 13 pre-existing PlayerScreen errors,
nothing introduced. The haptic strength itself is not verified: it needs a
real phone, see remaining limitations.

## Player seek icons without numbers (2026-12-13)

The rewind and forward
seek buttons in the player now show the bare Lucide rewind/forward arrows at
size 32: the numeric `10` overlay was removed from inside the icons, and the
unused `seekIcon`/`seekIconText` styles with it. The seeking itself is
unchanged: every press still seeks exactly 10 seconds, and the double-tap
circular feedback still shows `-10s`/`+10s` at the tap point as approved in
the player spec. Button size, spacing, alignment and Liquid Glass styling,
portrait and landscape, are untouched; the timeline and time indicators were
not modified.

## App Updates section with a real Cloudflare update source (2026-12-13)

A real, non-simulated app-update system shipped. The official update source
is the `cine-updates` Cloudflare Worker on the owner's account, serving the
version manifest over HTTPS at
`https://cine-updates.talaali.workers.dev/updates.json` (verified live with
HTTP 200). The manifest schema carries the latest version, build number,
release date, structured release notes (features / improvements / fixes /
compatibility notices), update size, and per-platform records:
`android` and `android-tv` (sideload APK channel with file URL plus SHA-256
and size), `ios` (official App Store URL channel), `desktop` (installer
channel). Today the manifest honestly reports version 0.1.0 build 1 with no
published packages; the app therefore reports "up to date" and shows no
invented update.

### Implemented

- `src/updates/updates.ts`: manifest fetch (HTTPS-only enforced, 15s
  timeout, JSON shape validated before use), strict semver comparison with
  build-number tiebreak, installed info from `expo-constants`
  (`nativeApplicationVersion`, `nativeBuildVersion`), platform key detection
  (`android`, `android-tv` via the `com.cine.tv` package, `ios`, `desktop`
  via the Tauri user agent on web), last-check timestamp persisted in
  AsyncStorage. Errors surface as `unreachable` or `invalid`; no state is
  ever assumed without a real response.
- `src/updates/install.ts`: Android sideload path only when the manifest
  publishes a real HTTPS APK. Resumable download with progress, pause and
  resume; validation before hand-off (SHA-256 where the runtime exposes a
  digest, byte-size against the manifest otherwise); a failed or mismatched
  package is deleted, never offered to install. Install hand-off is the
  standard Android content-URI package-install flow, gated by the OS
  "install unknown apps" permission. User data and downloaded videos are
  untouched. No secrets or signing material exist in the client.
- `src/components/settings/UpdatesSection.tsx`: Settings section "App
  updates" showing installed version, latest version, build number, last
  check, and status; a Check for Updates action with loading state; honest
  error copy for unreachable/invalid responses; when a newer version
  exists, an available-update card with version, release date, size, full
  release notes and the platform action. iOS opens the official store URL
  (with an honest note while CINE is not on the App Store); desktop opens
  the published installer and states no updater plugin is built in; Android
  downloads the verified APK with progress and install hand-off. Expo OTA
  is not installed in this project, so no OTA state is reported anywhere.
- Dark Black Monochrome styling through central tokens only; FocusPressable
  press feedback, accessibility roles and bilingual strings (English +
  Arabic) for every new key.

### Tests actually run

- `npm install` fresh in the workspace (824 packages).
- `npm run typecheck` (tsc --noEmit, strict): passed with no errors.
- `npm run lint`: only the 13 pre-existing PlayerScreen
  `react-hooks/refs` errors remain (identical with all of today's changes
  stashed); no new warnings or errors introduced.
- `npx expo export --platform web`: passed; the bundle includes the updates
  section.
- Live source check: `curl https://cine-updates.talaali.workers.dev/updates.json`
  returned HTTP 200 with the schema-1 manifest.
- Update check against the live source was exercised in code review and by
  the fetch validation path; the "new version available" download and
  install flows are implemented but cannot be exercised until the manifest
  publishes a real package.

### Known limits

- No device/emulator run in this environment: the Android install hand-off,
  pause/resume on a real download, and TV behaviour remain unverified on
  hardware.
- SHA-256 validation runs where the runtime provides `crypto.subtle`
  (web/Tauri build); on native Hermes the byte-size check against the
  manifest is the verification in place until a native digest is added.
- The Tauri updater plugin is still unconfigured; desktop updates are
  installer hand-offs only.

## Player controls: circular containers removed (2026-12-13)

All circular decoration around player buttons is gone. The double-tap seek
feedback no longer draws its circular ring (border + dark fill removed);
the feedback remains as the clean `-10s`/`+10s` text fading at the tap
point. `ControlButton` no longer carries a capsule radius — play/pause,
rewind, forward, speed, subtitles, audio, settings, quality and fullscreen
render as bare white icons on the dark player background with no frame, no
background and no outline. The settings-sheet back control lost its
capsule radius as well. Everything functional is untouched: press actions,
seeking, long-press, focus scale, accessibility labels, hit slop, control
positions and layout, the timeline, buffered track, thumb and time text.
Interaction stays the subtle opacity change (`glass.pressedOpacity`).
Portrait and landscape share the same styles, so both orientations are
consistent.

Tests run: `npm run typecheck` passed; `npm run lint` shows only the same
13 pre-existing PlayerScreen errors (verified identical on the stashed
baseline); `npx expo export --platform web` passed. Player controls could
not be rendered in this environment (the preview catalogue exposes no video
sources), so the visual result on device is pending the owner's check;
native hardware remains untested as before.

## Image loading simplified; poster cache removed (2026-12-13)

The persistent local poster/thumbnail cache was removed entirely. Posters,
backdrops and episode stills now load directly from their remote URLs; the
platform image pipeline (native image cache, browser HTTP cache) is the
only caching layer. No image files are written to the device by the app,
so there is no duplicate-image problem, no image index, no eviction
service and no image statistics to manage.

- Deleted `src/cache/images.ts` (download manager, hash index, LRU trim,
  stats, clear) and removed it from `cache/manager.ts`
  (`initializeCaches` no longer warms an image index; `CacheSummary` lost
  its image fields; `clearAllCaches` clears cache records only).
- `PosterArt` loads the active remote URL directly (auth headers still
  applied for API-hosted art), keeps the motif underneath and the fade-in,
  and keeps the primary → fallback → motif degradation chain. It no longer
  resolves local files.
- Settings → Storage & cache now shows the catalogue cache only; the
  posters row and its strings are gone. English and Arabic strings updated.
- Video downloads, offline playback, user data, settings and watch history
  are untouched; `src/cache/store.ts`, `catalogue.ts`, `details.ts` and
  `recent.ts` (JSON record caches, not images) remain.

Tests run: `npm run typecheck` passed; `npm run lint` clean of new
warnings (only the 13 pre-existing PlayerScreen errors); web export
passed. On-device behavior (network image caching warmth per platform)
not observed on hardware in this environment.

## Dynamic Latest Additions hero banner (2026-12-13)

The single fixed featured card is replaced by a full-bleed horizontal
hero carousel of the latest additions, driven only by real catalogue
data — nothing hardcoded.

- Data: `BuiltCatalogue.heroItems` merges `moviesWithTs` and
  `seriesWithTs` — the same real timestamps the Latest sections use
  (movies `added`, series `last_modified`/`added`) — sorts newest first,
  deduplicates titles and caps at 12 so the whole catalogue is never in
  the carousel. Exposed through the catalogue context as `heroItems`.
- `src/components/home/HeroBanner.tsx`: horizontal FlatList,
  `pagingEnabled` with fast deceleration and `getItemLayout` snapping,
  lazy rendering (`initialNumToRender` 1, batch 1, `windowSize` 3,
  `removeClippedSubviews`). Minimal pagination dots track the active
  slide. Replaced `FeaturedContent.tsx` (file deleted; `featured` stays
  in the data layer for any future use).
- Full-bleed design: the artwork spans the entire screen width with no
  rounded corners, margins, borders, card container or background frame.
  An SVG transparent-to-dark gradient overlay keeps text readable over
  the backdrop (the real backdrop URL when the source provides one;
  PosterArt degrades to motif when artwork is missing, so the slide never
  renders an empty black hole).
- Slide content: type label (Movie / TV Show), title, year, three-line
  overview when available, and a single View Details action routed to the
  existing details screens. No Watch action is shown because watch
  sources resolve asynchronously on the details screen, not from the
  catalogue list; no watchlist button, keeping the slide minimal.
- Responsive: slide size derives from `useWindowDimensions`; layout is
  identical on phone, tablet, desktop and TV, capped at 460px height.
- Performance: images load straight from their remote URLs (no local
  downloads, per the simplified image architecture); lazy mounting
  prevents offscreen network requests; fixed slide heights prevent
  layout jumps.

Tests run: `npm run typecheck` passed; `npm run lint` shows only the 13
pre-existing PlayerScreen errors; `npx expo export --platform web`
passed. The hero could not be visually exercised in this environment
(headless Chromium cannot reach the catalogue API), so swipe behaviour,
RTL and desktop rendering remain to be confirmed by the owner.

## Authentication UI redesign and keyboard visibility fix (2026-12-13)

The sign-in screen was rebuilt for clearer hierarchy and, critically, to
fix inputs staying hidden behind the keyboard.

### Keyboard fix (the core change)

- The form now lives in a `ScrollView` with
  `keyboardShouldPersistTaps="handled"` and a `flexGrow: 1` centered
  content container, so the focused field can always scroll above the
  keyboard on every platform; tapping inside inputs never dismisses the
  keyboard.
- iOS: `KeyboardAvoidingView` padding behavior with `keyboardVerticalOffset`
  0 (safe area already applied to the scroll insets).
- Android: `softwareKeyboardLayoutMode: "resize"` is now explicit in
  `app.json`, and with the scrollable form the focused input rises above
  the keyboard; no nested avoiding views.
- Desktop web: the same centered scroll, no mobile-only keyboard
  behavior, layout stays stable at any width; card is capped at 420.
- Landscape and small screens: content scrolls instead of clipping; the
  submit button is reachable by scrolling while the keyboard is open.

### UI redesign (same provider, same flow)

- Visual hierarchy: brand, centered title and subtitle, then labelled
  fields (uppercase micro-labels above capsule glass inputs), then the
  primary action. Labels improve alignment in both LTR and RTL.
- Validation: empty username or password shows a per-field
  "This field is required" message under the field (new bilingual
  string `fieldRequired`) that clears as soon as the user types; the
  provider error (`authError`) now renders in the error colour.
- Loading state: the submit button shows a spinner with the "Signing in…"
  label and disables itself; per-field errors keep their visibility with
  the keyboard open because the form scrolls, not jumps.
- Primary/secondary distinction: one primary capsule button; no
  redundant secondary buttons or decorative extras. Dark Black
  Monochrome and the existing GlassSurface system unchanged.
- The authentication provider (StarNet credentials), `signIn`,
  sessions and navigation are untouched.

### Tests actually run

- `npm run typecheck` passed; `npm run lint` shows only the 13
  pre-existing PlayerScreen errors; `npx expo config` resolves
  (`softwareKeyboardLayoutMode` accepted); web export passed.
- Keyboard behaviour was verified against the architecture (resize mode +
  scroll + iOS padding) but not on hardware: no Android/iOS device or
  emulator exists in this environment, so the on-device checklist
  (first/last input focus, Next between fields, validation with keyboard
  open, submit, layout restore, small/large phones, landscape) is
  pending the owner's run.

## Player, auth toggle, Settings organization, download animation (2026-12-13)

### Player: focus ring removed from transport buttons

`FocusPressable` gained a `focusRing` prop (default on, so every other
surface keeps its keyboard/TV focus outline). `ControlButton` passes
`focusRing={false}`, so the Play/Pause button — and rewind/forward and
the bottom actions — render as bare icons with no square outline, frame,
or background in any state (portrait, landscape, TV or desktop keyboard
focus). Play/pause functionality, sizing and positions unchanged.

### Authentication: password visibility toggle

The password field gained an inline Show/Hide toggle (`secureTextEntry`
bound to state, bilingual `showPassword`/`hidePassword` strings,
accessible as a button with a selected state). The input flexes so the
toggle never pushes it out of the capsule; the keyboard fixes from the
previous section are unchanged.

### Settings: organized, descriptive text removed

- Rows now carry monochrome icons (language, appearance) with short
  titles and trailing check marks; group structure (Language /
  Appearance / Storage & cache / App updates) and row heights are
  consistent.
- Removed filler copy: the storage section no longer shows the standing
  "what is cleared" paragraph (only a transient result notice after an
  action), and the updates section no longer shows the standing
  "up to date" sentence or the update-source URL footer. Error messages
  and real status values remain — they are functional feedback, not
  decoration. No settings were invented, removed, or rebehaved.

### Downloads: premium button animation

`DownloadButton` keeps exactly the same capsule, size, position and
label across all states; only the icon area animates:

- Idle: clean download glyph.
- Start: short downward arrow dip + subtle scale (140/160 ms), then the
  arc appears.
- Downloading: circular SVG stroke arc around the glyph. When the real
  byte counts expose a percent, the arc reflects it exactly
  (`strokeDasharray` from actual progress); before the total is known it
  runs a slow (1.1 s) indeterminate rotation — never a fake percentage.
- Paused: rotation stops, arc freezes at the real progress.
- Completed: brief restrained scale pulse with a check glyph.
- Failed: retry (history) glyph, ready for the existing retry action.
- All states are driven by the real download manager record; the
  pressing still pauses/resumes/cancels/retries as before and repeated
  taps cannot double-start a download (busy states route to pause).
- `AccessibilityInfo.isReduceMotionEnabled` disables the loop and
  one-shot animations (instant state changes). The per-title progress
  bar was removed in favour of the arc + percent label so nothing
  resizes around the button.

Tests run for all four changes: `npm run typecheck` passed; `npm run
lint` shows only the 13 pre-existing PlayerScreen refs errors; web
export passed. On-device animation feel, hardware haptics and keyboard
behaviour remain pending real hardware, as documented above.

### Release 0.2.0 published (2026-12-13)

- GitHub Actions run `49124737519` succeeded; artifact downloaded and published as GitHub Release `v0.2.0` (asset `CINE-0.2.0.apk`, 100,542,102 bytes, SHA-256 `c1af62e633b1e861d7eeace7bf972c0316940fb3a8a591cb44653ca97059d3c6`).
- R2 `manifest.json` updated to version 0.2.0 / build 2 with the release URL, SHA-256 and size; live worker check returned the new manifest (`updates.json` served 200, no-store). Retention rule intact (2 releases < 3).
- README rewritten: comprehensive English-only documentation (what CINE is, features, screens, update system, architecture, design identity, image loading, development, build & release, testing).

## Single-screen settings & automatic update system (2026-12-13)

### Settings (already single-screen, verified)
The settings screen (app/settings.tsx → ProfileSubpages `SettingsScreen`) already renders
every setting on one scrollable screen — Language, Appearance, Storage & cache, App
updates — with no subpage navigation to remove. Structure kept; only the manual
"Check for updates" button was removed (replaced by automatic detection; Settings
still forces one real check when opened so the status rows are honest).

### Automatic update detection (`src/updates/autoCheck.ts`)
- `useAutoUpdateWatcher` (root layout): one real check on mount and on every
  foreground return, throttled to one request per 6 hours (no tight timers, no
  repeated unnecessary requests). Uses the existing `checkForUpdates` against the
  official Cloudflare manifest; network failures are swallowed silently and never
  produce notifications or fake availability.
- Popup is offered at most once per available version: dismissal persists the
  version in AsyncStorage; a strictly newer version re-opens the dialog. No
  mandatory-update blocking: "Later" always works.
- OTA vs native: expo-updates is not installed, so only native binary updates are
  ever reported (documented distribution reality). Android uses the verified APK
  flow; iOS opens the official store URL when published; desktop opens the
  published installer. No silent installs anywhere.

### Update dialog (`src/components/settings/UpdateDialog.tsx`)
Premium Liquid Glass modal: app icon, CINE wordmark, "New update available",
version, release date/size when the manifest provides them, structured
what's-new notes, prominent Update Now running the real platform flow with
actual download progress (pause/resume preserved) and honest error notes, plus
a Later action. Subtle fade+drift entrance. Shown only when status is
'available' from a real response.

### Tests
typecheck 0 errors; lint only the 13 pre-existing PlayerScreen refs errors;
web export passed. Popup lifecycle (dismissed version, newer-version
re-notification, offline silence) verified by construction against the real
manifest source; on-device dialog feel and foreground timing need a real phone.
