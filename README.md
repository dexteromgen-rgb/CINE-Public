# CINE 🎬

<div align="center">

**CINE** — a movie & series discovery and organisation app.

Expo SDK 58 · React Native 0.88 · React 19.3 · TypeScript · Expo Router · Tauri Desktop

</div>

---

## What is CINE?

CINE is **not** a streaming platform. It is a movie & series discovery and
organisation app: it connects to your own catalogue source, presents content
in a cinematic dark-black monochrome interface, plays video in-app, and lets
you download movies and episodes for offline viewing. Fully bilingual
(Arabic RTL / English), running on Android, Android TV, iOS, web and desktop
(Windows / macOS / Linux).

---

## Key Features

| Feature | Description |
|---|---|
| 🏠 **Dynamic Hero** | Full-bleed carousel of the latest additions (newest movies + TV shows, ordered by real catalog timestamps) with smooth snapping and minimal pagination dots |
| 🔍 **Search** | Instant local search across movies and TV together, relevance-ranked, with recent searches |
| 📚 **Library** | Genre discovery (18 genres) with filters: sort, minimum rating, decade |
| 🎞️ **Details** | Cinematic title pages: backdrop, genres, overview, seasons & episodes, related titles |
| ▶️ **Player** | Cinematic player: 0.5×–2× speeds, subtitles & audio tracks, single-level pinch zoom (1× ↔ 1.5×), double-tap seek, frame-free icon buttons |
| ⬇️ **Downloads** | Real resumable downloads with notifications and verified offline playback |
| 🕘 **Watch History** | Resume where you left off, episode thumbnails, remove and manage |
| 🔄 **App Updates** | Real update system via Cloudflare: live check, release notes, SHA-256 verified APK install |
| 🌐 **Bilingual** | Arabic (full RTL) and English with instant switching |
| 📳 **Haptics** | Subtle selection tick on tab switch, touch devices only |

---

## Screens

```
┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│   Home 🏠   │  │  Search 🔍  │  │  Library 📚 │  │  Profile 👤 │
│ Hero banner │  │  Instant +  │  │   Genres +  │  │  History /  │
│ + sections  │  │   recents   │  │   filters   │  │  Settings   │
└─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘
        Floating Liquid Glass capsule tab bar (4 tabs)
```

- **Sign-in:** clean gate with labelled fields, per-field validation, a
  password visibility toggle, and complete keyboard handling — the focused
  field is never hidden behind the keyboard.
- **Settings:** language, appearance (Dark Black), storage & cache, and app
  updates — icon rows, short titles, no filler copy.

---

## Update System (100% real, no simulation)

1. **Official source:** `https://cine-updates.talaali.workers.dev/updates.json`
   — a Cloudflare Worker that reads `manifest.json` from an R2 bucket. The
   version number is fully dynamic: publishing a new release means replacing
   that JSON object — no worker code changes, no hardcoded versions.
2. **Release packages:** stored in the `cine-releases` R2 bucket with a
   permanent HTTPS URL.
3. **In the app:** Settings → App updates → Check for updates:
   - Compares the installed version with the latest (semver + build number).
   - When newer: a card shows version, release date, size and structured
     release notes (features / improvements / fixes / notices).
   - Android: resumable APK download with SHA-256 + size validation, then
     the standard Android installer hand-off.
   - iOS: opens the official App Store page. Desktop: opens the published
     installer.
   - **No fake states:** connection failures surface honestly; there is no
     silent install and no invented progress.
4. **Publishing a new release = two steps:** upload the APK to R2 and update
   `manifest.json`. Older releases are pruned — only the **last 3** are kept.

---

## Architecture

```
app/                    Expo Router (screens & routes)
src/
  api/starnet.ts        Catalogue API client (cookie-authenticated)
  cache/                JSON record caches only (catalogue/details/history) — no image cache
  components/
    home/               Home screen, HeroBanner, poster artwork
    player/             Cinematic video player
    downloads/          Download buttons & state animation
    settings/           App updates section
    auth/               Sign-in screen
  data/catalogue.tsx    Central catalogue state (Context)
  downloads/            Real download manager (pause/resume/cancel)
  feedback/haptics.ts   Tab haptics (touch devices only)
  i18n/                 Arabic / English strings
  theme/tokens.ts       Central design tokens
  updates/              Update check + secure APK install
src-tauri/              Desktop shell (Tauri 2)
```

### Design identity

**Dark Black Monochrome + Liquid Glass.** Layered blacks
(#050505 → #1A1A1A), off-white text (#F5F5F5), grey accent (#B8B8B8).
Glass via `expo-glass-effect` (iOS 26), `expo-blur` (Android / older iOS)
and `backdrop-filter` (web). Every component reads from
`src/theme/tokens.ts` — no hardcoded colors outside artwork.

### Image loading

Posters, backdrops and episode stills load **directly from their remote
URLs** through the platform's own image cache. The app never writes image
files, keeps no image index and runs no eviction service. Video downloads
are a completely separate system and are untouched.

---

## Development

```bash
npm install          # install dependencies
npm start            # Expo dev server
npm run android      # Android
npm run ios          # iOS
npm run web          # Web (also the Tauri frontend)
npm run proxy        # Local dev proxy for the catalogue API (:8787)
npm run typecheck    # tsc --noEmit
npm run lint         # expo lint
npm run export:web   # export web bundle
```

- **TV variant:** `CINE_TV=1` builds a separate landscape Android TV app
  (`com.cine.tv`) with D-pad support.
- **Desktop:** `src-tauri` builds NSIS/MSI (Windows), DMG (macOS) and
  AppImage/deb (Linux).

---

## Build & Release

- **GitHub Actions:** three workflows — `Build CINE Android APK`
  (debug-signed for sideload testing), `Build CINE TV APK`,
  `Build CINE Desktop`.
- **Releases:** published to GitHub Releases (e.g. `v0.2.0`) with packages
  mirrored to R2.
- **Retention:** only the **last 3 releases** stay in R2; older ones are
  deleted when a new release is published.

---

## Testing

Run and documented on every change in `CINE_MASTER_PLAN.md`:

- `npm run typecheck` (strict) — ✅ zero errors
- `npm run lint` — ✅ no new warnings (13 pre-existing PlayerScreen errors, documented)
- `npx expo export --platform web` — ✅
- Live update-source check (HTTP 200) — ✅
- ⚠️ On-device feel (haptics, keyboard, animations) requires the owner's
  real-device run, as documented in the master plan.

---

## Source of Truth

📄 **`CINE_MASTER_PLAN.md`** — the single file for specifications, decisions
and phase status. No other specification file may be created.

---

<div align="center">
Made with a projectionist's care 🎞️ — CINE
</div>
