# CINE (Public Edition) 🎬

A movie & series discovery and organisation app built with
Expo SDK 58 · React Native 0.88 · React 19.3 · TypeScript · Expo Router.

**No server is bundled.** On first launch you enter your own catalogue
server address on the sign-in screen (HTTPS, e.g. `https://your-server.example.com`),
together with your account credentials. The address is stored on the device
and reloaded automatically on the next launch.

## What's inside

- Cinematic dark-black monochrome "Liquid Glass" interface (Arabic RTL / English)
- Dynamic latest-additions hero, search, genre library with filters
- In-app player: speeds 0.5×–2×, subtitles/audio, pinch zoom, frame-free controls
- Real resumable downloads with offline playback
- Watch history with resume
- Automatic app updates (the official CINE release channel)

## Requirements

Your server must implement the expected JSON catalogue API (login, categories,
movies, series, library, playback sources). Point the dev proxy at it:

```bash
STARNET_UPSTREAM=https://your-server.example.com npm run proxy
```

## Development

```bash
npm install
npm start        # Expo dev server
npm run android  # Android
npm run ios      # iOS
npm run web      # Web (also the Tauri desktop frontend)
npm run typecheck
npm run lint
```

TV variant: `CINE_TV=1` builds a separate landscape Android TV app.

## Privacy

Credentials are stored locally on your device and sent only to the server
address you configure. The app contains no bundled API keys or endpoints.
