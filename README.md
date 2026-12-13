# CINE

Movie and series discovery and organisation app. Expo SDK 58, React Native
0.88, React 19.3, TypeScript, Expo Router, plus a Tauri desktop shell.

## Update system

The app ships with a real, non-simulated update system.

- **Official update source:** the `cine-updates` Cloudflare Worker, serving
  the version manifest over HTTPS:
  `https://cine-updates.talaali.workers.dev/updates.json`
- **Release files:** stored in the owner's Cloudflare R2 bucket
  `cine-releases`, served publicly over HTTPS at
  `https://pub-2e0c4e7cccba4d31865b9fcc4c90809a.r2.dev/<file>`
- **Retention policy:** the last **3** releases are kept; older release
  files are deleted from the bucket when a new one is published.
- **In-app surface:** Settings → App updates. Shows installed version,
  latest version, build number, last check and status, plus a working
  "Check for updates" action against the live manifest.
- **Platforms:** Android and Android TV use the sideload APK channel
  (download is resumable, the package is validated by SHA-256/size and
  handed to the standard Android installer); iOS opens the official App
  Store page when published; desktop (Tauri) opens the published installer.
  No simulated update states, no silent installs, no secrets in the client.

### Manifest schema (v1)

```json
{
  "schema": 1,
  "app": "CINE",
  "latest": {
    "version": "0.1.0",
    "buildNumber": 1,
    "releaseDate": "2026-12-12T00:00:00Z",
    "sizeBytes": null,
    "notes": { "features": [], "improvements": [], "fixes": [], "notices": [] }
  },
  "platforms": {
    "android":    { "channel": "sideload-apk", "file": null, "sha256": null, "sizeBytes": null },
    "android-tv": { "channel": "sideload-apk", "file": null, "sha256": null, "sizeBytes": null },
    "ios":        { "channel": "app-store", "appStoreUrl": null },
    "desktop":    { "channel": "installer", "files": {} }
  }
}
```

## Development

```bash
npm install
npm run start        # Expo dev server
npm run android      # Android
npm run ios          # iOS
npm run web          # Web / Tauri frontend
npm run proxy        # Local dev proxy for the catalogue API
npm run typecheck    # tsc --noEmit
npm run lint         # expo lint
```

`CINE_MASTER_PLAN.md` is the single source of truth for specifications,
decisions and phase status.
