import { useEvent, useEventListener } from 'expo';
import { router } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { StatusBar } from 'expo-status-bar';
import * as NavigationBar from 'expo-navigation-bar';
import { useVideoPlayer, VideoView, type AudioTrack, type SubtitleTrack } from 'expo-video';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  BackHandler,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getApiBase, getAuthHeaders, isHlsUri, saveProgressRemote } from '@/api/starnet';
import { FocusPressable } from '@/components/FocusPressable';
import {
  AudioIcon as AudioGlyph,
  CaptionsIcon as CaptionsGlyph,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ForwardIcon,
  FullscreenIcon as FullscreenBaseIcon,
  QualityIcon as QualityGlyph,
  RewindIcon,
  SlidersIcon as SlidersGlyph,
  SpeedIcon as SpeedGlyph,
} from '@/components/icons';
import { PauseIcon, PlayIcon } from '@/components/icons/PlayIcon';
import { GlassSurface } from '@/components/navigation/GlassSurface';
import { useLanguage } from '@/i18n/LanguageProvider';
import { loadProgress, resumePosition, saveProgress } from '@/player/progress';
import type { PlayerRequest } from '@/player/types';
import { isTVDevice } from '@/theme/responsive';
import { colors, glass, radii, spacing } from '@/theme/tokens';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
/** Controls auto-hide after ~4s of inactivity while playing. */
const HIDE_AFTER_MS = 4000;
/** Remote users need longer before controls vanish. */
const HIDE_AFTER_MS_TV = 6000;
/** Single-level pinch zoom: the only zoomed state is exactly 1.5x. */
const ZOOM_SCALE = 1.5;
/** Pinch-out gesture ratio that switches 1.0x → 1.5x. */
const ZOOM_IN_RATIO = 1.25;
/** Pinch-in gesture ratio that switches 1.5x → 1.0x. */
const ZOOM_OUT_RATIO = 0.8;
const LONG_PRESS_MS = 450;
/** Two taps within this window count as a double-tap seek. */
const DOUBLE_TAP_MS = 300;
const SEEK_STEP_S = 10;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}

function clampPan(
  x: number,
  y: number,
  scale: number,
  viewportWidth: number,
  viewportHeight: number,
): { x: number; y: number } {
  const maxX = Math.max(0, ((scale - 1) * viewportWidth) / 2);
  const maxY = Math.max(0, ((scale - 1) * viewportHeight) / 2);
  return {
    x: Math.min(maxX, Math.max(-maxX, x)),
    y: Math.min(maxY, Math.max(-maxY, y)),
  };
}

type Props = { request: PlayerRequest | null };

/**
 * Full-screen CINE player on expo-video. Native controls and native fullscreen
 * presentation are permanently disabled so rotation on Android/iOS never opens
 * Expo's raw FullscreenPlayerActivity or shows ExoPlayer controls. One stable
 * VideoView + VideoPlayer stays mounted across orientation changes with pure
 * icon-only controls, pinch-to-zoom, and long-press settings.
 */
export function PlayerScreen({ request }: Props) {
  const { t, isRTL } = useLanguage();
  const insets = useSafeAreaInsets();
  const screenRef = useRef<ComponentRef<typeof View>>(null);
  const { width, height } = useWindowDimensions();

  const isLandscape = width > height;

  const requestKey = `${request?.mediaId ?? ''}|${request?.source.uri ?? ''}`;
  const [fallbackState, setFallbackState] = useState<{ key: string; index: number }>({
    key: '',
    index: 0,
  });
  const fallbackIndex = fallbackState.key === requestKey ? fallbackState.index : 0;

  const initialContentType = request?.source.contentType ?? 'auto';
  const initialHeaders = request?.source.headers;
  const requestTitle = request?.title;
  const requestSubtitle = request?.subtitle;

  // Playback quality lives inside the player settings (not before entering
  // the player). A chosen height goes through the server's transcode route
  // (`?h=<height>&aac=1`), verified with a HEAD probe; 'auto' is the source
  // resolved on entry. Only the primary Starnet server offers it — Xtream
  // (am: prefixed) items serve one fixed file, so quality switching is not
  // offered for them at all.
  const qualityEligible = Boolean(
    request?.starnetRef && !request.starnetRef.rawId.startsWith('am:'),
  );
  const [qualityOverrideUri, setQualityOverrideUri] = useState<string | null>(null);
  const [qualityChoice, setQualityChoice] = useState<'auto' | 1080 | 720 | 480>('auto');
  const [qualityBusy, setQualityBusy] = useState(false);
  const [qualityUnavailable, setQualityUnavailable] = useState(false);
  const [settingsView, setSettingsView] = useState<SettingsView | null>(null);
  const pendingSeekRef = useRef<number | null>(null);

  const activeUri = useMemo(() => {
    if (!request) return '';
    if (qualityOverrideUri) return qualityOverrideUri;
    if (fallbackIndex === 0) return request.source.uri;
    return request.fallbackUris?.[fallbackIndex - 1] ?? request.source.uri;
  }, [fallbackIndex, qualityOverrideUri, request]);

  const source = useMemo(() => {
    if (!activeUri) return null;
    const contentType = isHlsUri(activeUri)
      ? 'hls'
      : qualityOverrideUri || fallbackIndex > 0
        ? 'auto'
        : initialContentType;
    const headers = qualityOverrideUri
      ? activeUri.startsWith(getApiBase())
        ? getAuthHeaders()
        : undefined
      : fallbackIndex === 0
        ? initialHeaders
        : activeUri.startsWith(getApiBase())
          ? getAuthHeaders()
          : undefined;
    return {
      uri: activeUri,
      headers,
      contentType,
      metadata: { title: requestTitle, artist: requestSubtitle },
    };
  }, [
    activeUri,
    fallbackIndex,
    initialContentType,
    initialHeaders,
    qualityOverrideUri,
    requestSubtitle,
    requestTitle,
  ]);

  const player = useVideoPlayer(source, (instance) => {
    instance.timeUpdateEventInterval = 0.5;
    instance.loop = false;
  });

  const { status, error } = useEvent(player, 'statusChange', { status: player.status });

  const applyQuality = useCallback(
    async (chosen: 'auto' | 1080 | 720 | 480): Promise<boolean> => {
      if (!request) return false;
      if (chosen === qualityChoice) return true;
      if (chosen === 'auto') {
        pendingSeekRef.current = player.currentTime;
        setQualityChoice('auto');
        setQualityUnavailable(false);
        setQualityOverrideUri(null);
        return true;
      }
      setQualityBusy(true);
      setQualityUnavailable(false);
      try {
        const base = request.source.uri;
        const candidate = `${base}${base.includes('?') ? '&' : '?'}h=${chosen}&aac=1`;
        const headers = candidate.startsWith(getApiBase()) ? getAuthHeaders() : undefined;
        const probe = await fetch(candidate, { method: 'HEAD', headers });
        const type = probe.headers.get('content-type') ?? '';
        if (!probe.ok || /mpegurl/i.test(type)) {
          setQualityUnavailable(true);
          return false;
        }
        pendingSeekRef.current = player.currentTime;
        setQualityChoice(chosen);
        setQualityOverrideUri(candidate);
        return true;
      } catch {
        setQualityUnavailable(true);
        return false;
      } finally {
        setQualityBusy(false);
      }
    },
    [player, qualityChoice, request],
  );

  const handleQuality = useCallback(
    (chosen: 'auto' | 1080 | 720 | 480) => {
      void applyQuality(chosen).then((applied) => {
        if (applied) setSettingsView(null);
      });
    },
    [applyQuality],
  );

  // After a quality switch the source reloads; restore the playback position
  // captured at switch time so the user continues exactly where they were.
  // eslint-disable-next-line react-hooks/immutability -- restoring position after source swap
  useEffect(() => {
    if (status === 'readyToPlay' && pendingSeekRef.current != null) {
      const seek = pendingSeekRef.current;
      pendingSeekRef.current = null;
      if (seek > 0.5) {
        // eslint-disable-next-line react-hooks/immutability -- expo-video player API
        player.currentTime = seek;
        player.play();
      }
    }
  }, [player, status]);
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const timeUpdate = useEvent(player, 'timeUpdate', {
    currentTime: 0,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
    bufferedPosition: -1,
  });
  const { playbackRate } = useEvent(player, 'playbackRateChange', {
    playbackRate: player.playbackRate,
    oldPlaybackRate: player.playbackRate,
  });
  const { availableSubtitleTracks } = useEvent(player, 'availableSubtitleTracksChange', {
    availableSubtitleTracks: player.availableSubtitleTracks,
  });
  const { availableAudioTracks } = useEvent(player, 'availableAudioTracksChange', {
    availableAudioTracks: player.availableAudioTracks,
  });
  const { subtitleTrack } = useEvent(player, 'subtitleTrackChange', {
    subtitleTrack: player.subtitleTrack,
  });
  const { audioTrack } = useEvent(player, 'audioTrackChange', {
    audioTrack: player.audioTrack,
  });

  const [controlsVisible, setControlsVisible] = useState(true);
  const settingsOpen = settingsView !== null;
  const [ended, setEnded] = useState(false);
  const [scrubRatio, setScrubRatio] = useState<number | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedRef = useRef(false);
  const lastSaveRef = useRef(0);
  const latestRef = useRef({ position: 0, duration: 0 });

  // Pinch-to-zoom and pan animations.
  const zoomAnim = useRef(new Animated.Value(1)).current;
  const panXAnim = useRef(new Animated.Value(0)).current;
  const panYAnim = useRef(new Animated.Value(0)).current;
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });

  const duration = player.duration > 0 ? player.duration : 0;
  const position = scrubRatio !== null && duration > 0 ? scrubRatio * duration : timeUpdate.currentTime;
  const buffered = timeUpdate.bufferedPosition;
  useEffect(() => {
    latestRef.current = { position: timeUpdate.currentTime, duration };
  }, [duration, timeUpdate.currentTime]);

  // Keep pan within screen bounds when dimensions change (e.g. rotation).
  // Pan is always re-centered here because the only zoom states are exactly
  // 1.0x (pan 0,0) and 1.5x, applied as whole states, never continuously.
  // Android immersive mode: hide the status bar and the navigation bar for
  // the whole player session, and restore them on unmount so the rest of the
  // app never stays immersive. Edge swipes still reveal the bars
  // transiently; Android's `sticky immersive` behavior re-hides them.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    let restored = false;
    const restore = async () => {
      if (restored) return;
      restored = true;
      try {
        await NavigationBar.setVisibilityAsync('visible');
      } catch {
        // Older devices without a software nav bar: nothing to restore.
      }
    };
    (async () => {
      try {
        await NavigationBar.setVisibilityAsync('hidden');
      } catch {
        // Same devices: hiding is also a no-op there.
      }
    })();
    return () => {
      void restore();
    };
  }, []);

  useEffect(() => {
    const clamped = clampPan(panRef.current.x, panRef.current.y, zoomRef.current, width, height);
    panRef.current = clamped;
    panXAnim.setValue(clamped.x);
    panYAnim.setValue(clamped.y);
  }, [height, panXAnim, panYAnim, width]);

  /**
   * Applies one of the two fixed zoom states with a smooth animation.
   * Zooming always re-centers the video; panning is available afterwards
   * only in the zoomed state and only within the clamped bounds.
   */
  const applyZoomState = useCallback(
    (zoomed: boolean) => {
      const target = zoomed ? ZOOM_SCALE : 1;
      zoomRef.current = target;
      panRef.current = { x: 0, y: 0 };
      const native = Platform.OS !== 'web';
      const spring = (value: Animated.Value, toValue: number) =>
        Animated.spring(value, { toValue, useNativeDriver: native, bounciness: 0, speed: 24 });
      Animated.parallel([spring(zoomAnim, target), spring(panXAnim, 0), spring(panYAnim, 0)]).start();
    },
    [panXAnim, panYAnim, zoomAnim],
  );

  // Automatically try the next stream candidate (e.g. aac=1 or direct proxy) before surfacing a fatal error.
  useEventListener(player, 'statusChange', ({ status: nextStatus }) => {
    if (nextStatus !== 'error' || !request?.fallbackUris?.length) return;
    setFallbackState((prev) => {
      const currentIdx = prev.key === requestKey ? prev.index : 0;
      if (currentIdx >= (request.fallbackUris?.length ?? 0)) return prev;
      startedRef.current = false;
      return { key: requestKey, index: currentIdx + 1 };
    });
  });

  const persist = useCallback(
    (completed: boolean) => {
      if (!request) return;
      const { position: pos, duration: dur } = latestRef.current;
      if (pos <= 0 && !completed) return;
      void saveProgress({
        mediaId: request.mediaId,
        position: pos,
        duration: dur,
        completed,
        title: request.title,
        kind: request.kind,
        subtitle: request.subtitle,
        year: request.year,
        mediaType: request.mediaType,
        posterPalette: request.posterPalette,
        posterMotif: request.posterMotif,
        posterUrl: request.posterUrl,
        // Artwork and TV identity travel with the history record, so the card
        // does not depend on the catalogue, the network or the image proxy.
        rawPosterUrl: request.artwork?.rawPosterUrl,
        stillUrl: request.artwork?.stillUrl,
        rawStillUrl: request.artwork?.rawStillUrl,
        seriesTitle: request.artwork?.seriesTitle,
        seasonNumber: request.artwork?.seasonNumber,
        episodeNumber: request.artwork?.episodeNumber,
        episodeTitle: request.artwork?.episodeTitle,
        episodeId: request.artwork?.episodeId,
        sourceUri: activeUri || request.source.uri,
        contentType: source?.contentType ?? request.source.contentType,
        starnetRef: request.starnetRef,
      });
      if (request.starnetRef && pos >= 8) {
        void saveProgressRemote({
          id: request.starnetRef.rawId,
          kind: request.starnetRef.kind,
          name: request.subtitle ? `${request.title} · ${request.subtitle}` : request.title,
          img: request.starnetRef.rawImg,
          ext: request.starnetRef.ext,
          position: pos,
          duration: dur,
        });
      }
    },
    [activeUri, request, source?.contentType],
  );

  // Resume, then autoplay once the source is ready.
  useEffect(() => {
    if (!request || startedRef.current || status !== 'readyToPlay') return;
    startedRef.current = true;
    void loadProgress(request.mediaId).then((progress) => {
      const resume = resumePosition(progress);
      if (resume !== null) player.currentTime = resume;
      player.play();
    });
  }, [player, request, status]);

  // Periodic progress save while playing; also on pause and unmount.
  useEffect(() => {
    if (!isPlaying) return;
    const now = Date.now();
    if (now - lastSaveRef.current > 5000) {
      lastSaveRef.current = now;
      persist(false);
    }
  }, [isPlaying, persist, timeUpdate.currentTime]);

  useEffect(() => {
    if (!isPlaying && startedRef.current) persist(false);
  }, [isPlaying, persist]);

  useEffect(() => () => persist(false), [persist]);

  useEventListener(player, 'playToEnd', () => {
    setEnded(true);
    setControlsVisible(true);
    persist(true);
  });

  const scheduleHide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(
      () => setControlsVisible(false),
      isTVDevice ? HIDE_AFTER_MS_TV : HIDE_AFTER_MS,
    );
  }, []);

  useEffect(() => {
    if (isPlaying && !settingsOpen && scrubRatio === null && !ended) scheduleHide();
    else if (hideTimer.current) clearTimeout(hideTimer.current);
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [ended, isPlaying, scheduleHide, scrubRatio, settingsOpen]);

  const toggleControls = useCallback(() => {
    if (settingsOpen) return;
    setControlsVisible((visible) => {
      const next = !visible;
      if (next && isPlaying) scheduleHide();
      return next;
    });
  }, [isPlaying, scheduleHide, settingsOpen]);

  const openSettings = useCallback(() => {
    setControlsVisible(true);
    setSettingsView('main');
  }, []);

  /** Bottom-row entry points open the settings panel directly on a view. */
  const openSettingsAt = useCallback((view: SettingsView) => {
    setControlsVisible(true);
    setSettingsView(view);
  }, []);

  // Double-tap seek zones on the video surface. Repeated double-taps
  // accumulate because each step starts from the player's live position,
  // and the target is clamped to the real duration.
  const [seekFeedback, setSeekFeedback] = useState<{
    id: number;
    side: 'back' | 'forward';
    x: number;
    y: number;
  } | null>(null);
  const feedbackIdRef = useRef(0);
  const seekByZone = useCallback(
    // eslint-disable-next-line react-hooks/immutability -- expo-video player API
    (side: 'back' | 'forward', x: number, y: number) => {
      const { position: pos, duration: dur } = latestRef.current;
      if (dur > 0) {
        const target = Math.min(Math.max(pos + (side === 'back' ? -SEEK_STEP_S : SEEK_STEP_S), 0), dur);
        setEnded(false);
        // eslint-disable-next-line react-hooks/immutability -- expo-video player API
        player.currentTime = target;
      }
      feedbackIdRef.current += 1;
      setSeekFeedback({ id: feedbackIdRef.current, side, x, y });
    },
    [player],
  );

  // Video surface gestures: single tap toggles controls, double-tap on the
  // left/right seeks -/+10s (center never seeks), long press opens Settings,
  // two-finger pinch toggles the single 1.5x zoom state, and single-finger
  // drag pans only while zoomed at exactly 1.5x.
  const gestureContextRef = useRef({
    width,
    height,
    toggleControls,
    openSettings,
    seekByZone,
  });
  useEffect(() => {
    gestureContextRef.current = { width, height, toggleControls, openSettings, seekByZone };
  }, [height, openSettings, seekByZone, toggleControls, width]);

  const gestureResponder = useMemo(() => {
    let startX = 0;
    let startY = 0;
    let moved = false;
    let longPressed = false;
    let longPressTimer: ReturnType<typeof setTimeout> | null = null;

    let pinching = false;
    let pinchStartDist = 0;
    let pinchBaseScale = 1;
    /** Null until this gesture has crossed a threshold and switched states. */
    let pinchStateApplied: boolean | null = null;

    let panStartX = 0;
    let panStartY = 0;
    let panBaseX = 0;
    let panBaseY = 0;

    let lastTapTime = 0;
    let tapToggleTimer: ReturnType<typeof setTimeout> | null = null;

    const clearTapTimer = () => {
      if (tapToggleTimer) {
        clearTimeout(tapToggleTimer);
        tapToggleTimer = null;
      }
    };

    /**
     * A clean single tap toggles controls (delayed so a second tap can turn
     * it into a double-tap seek). Second tap: left third rewinds, right
     * third forwards, center just toggles.
     */
    const handleTap = (pageX: number) => {
      // eslint-disable-next-line react-hooks/purity -- event timestamp, not render logic
      const now = Date.now();
      if (now - lastTapTime < DOUBLE_TAP_MS) {
        lastTapTime = 0;
        clearTapTimer();
        const ctx = gestureContextRef.current;
        const vw = ctx.width || 1;
        if (pageX < vw / 3) ctx.seekByZone('back', pageX, ctx.height / 2);
        else if (pageX > (2 * vw) / 3) ctx.seekByZone('forward', pageX, ctx.height / 2);
        else ctx.toggleControls();
        return;
      }
      lastTapTime = now;
      clearTapTimer();
      tapToggleTimer = setTimeout(() => {
        tapToggleTimer = null;
        gestureContextRef.current.toggleControls();
      }, DOUBLE_TAP_MS);
    };

    const clearLongPress = () => {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    };

    const startPinch = (t0: { pageX: number; pageY: number }, t1: { pageX: number; pageY: number }) => {
      pinching = true;
      moved = true;
      clearLongPress();
      pinchStartDist = Math.max(1, Math.hypot(t1.pageX - t0.pageX, t1.pageY - t0.pageY));
      pinchBaseScale = zoomRef.current;
      // Fresh gesture: no zoom state has been applied yet.
      pinchStateApplied = null;
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event) => {
        clearLongPress();
        const touches = event.nativeEvent.touches;
        moved = false;
        longPressed = false;
        pinching = false;

        if (touches.length >= 2) {
          startPinch(touches[0], touches[1]);
          return;
        }

        const t0 = touches[0];
        startX = t0?.pageX ?? 0;
        startY = t0?.pageY ?? 0;
        panStartX = startX;
        panStartY = startY;
        panBaseX = panRef.current.x;
        panBaseY = panRef.current.y;

        longPressTimer = setTimeout(() => {
          longPressTimer = null;
          if (!moved && !pinching) {
            longPressed = true;
            gestureContextRef.current.openSettings();
          }
        }, LONG_PRESS_MS);
      },
      onPanResponderMove: (event) => {
        const touches = event.nativeEvent.touches;
        const { width: vw, height: vh } = gestureContextRef.current;

        if (touches.length >= 2) {
          const t0 = touches[0];
          const t1 = touches[1];
          if (!pinching) {
            startPinch(t0, t1);
            return;
          }
          // Single fixed zoom level: the gesture only decides between the
          // two states, 1.0x and 1.5x. There is no continuous scaling and
          // the state can change at most once per pinch gesture.
          const dist = Math.max(1, Math.hypot(t1.pageX - t0.pageX, t1.pageY - t0.pageY));
          const ratio = dist / pinchStartDist;
          if (pinchStateApplied === null) {
            if (pinchBaseScale < 1.05 && ratio >= ZOOM_IN_RATIO) {
              pinchStateApplied = true;
              applyZoomState(true);
            } else if (pinchBaseScale > 1.05 && ratio <= ZOOM_OUT_RATIO) {
              pinchStateApplied = false;
              applyZoomState(false);
            }
          }
          return;
        }

        if (touches.length === 1) {
          const t0 = touches[0];
          if (pinching) {
            pinching = false;
            panStartX = t0.pageX;
            panStartY = t0.pageY;
            panBaseX = panRef.current.x;
            panBaseY = panRef.current.y;
            return;
          }

          const distFromStart = Math.hypot(t0.pageX - startX, t0.pageY - startY);
          if (distFromStart > 10) {
            moved = true;
            clearLongPress();
          }

          if (zoomRef.current > 1.02 && moved) {
            const nextPan = clampPan(
              panBaseX + (t0.pageX - panStartX),
              panBaseY + (t0.pageY - panStartY),
              zoomRef.current,
              vw,
              vh,
            );
            panRef.current = nextPan;
            panXAnim.setValue(nextPan.x);
            panYAnim.setValue(nextPan.y);
          }
        }
      },
      onPanResponderRelease: (event) => {
        clearLongPress();
        if (!pinching && !moved && !longPressed) {
          handleTap(event.nativeEvent.pageX ?? 0);
        }
        pinching = false;
      },
      onPanResponderTerminate: () => {
        clearLongPress();
        clearTapTimer();
        // Keep the current zoom state; it is always a valid whole state.
        // eslint-disable-next-line react-hooks/immutability -- PanResponder closure state
        pinching = false;
      },
    });
  }, [applyZoomState, panXAnim, panYAnim]);

  const togglePlay = useCallback(() => {
    if (ended) {
      setEnded(false);
      player.replay();
      return;
    }
    if (isPlaying) player.pause();
    else player.play();
    setControlsVisible(true);
    if (!isPlaying) scheduleHide();
  }, [ended, isPlaying, player, scheduleHide]);

  const toggleFullscreen = useCallback(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined);
        return;
      }
      const host = screenRef.current as unknown as { requestFullscreen?: () => Promise<void> } | null;
      if (host?.requestFullscreen) {
        void host.requestFullscreen().catch(() => undefined);
        return;
      }
    }
    if (Platform.OS === 'web' || isTVDevice) return;
    // Rotate MainActivity in-place inside CINE's PlayerScreen instead of calling
    // VideoView.enterFullscreen() (which launches Expo's raw FullscreenPlayerActivity).
    const targetLock = isLandscape
      ? ScreenOrientation.OrientationLock.PORTRAIT_UP
      : ScreenOrientation.OrientationLock.LANDSCAPE;
    void ScreenOrientation.lockAsync(targetLock).catch(() => undefined);
    setControlsVisible(true);
    scheduleHide();
  }, [isLandscape, scheduleHide]);

  // Restore system auto-rotation when leaving the player screen.
  useEffect(() => {
    if (Platform.OS === 'web' || isTVDevice) return;
    return () => {
      void ScreenOrientation.unlockAsync().catch(() => undefined);
    };
  }, []);

  const seekToRatio = useCallback(
    (ratio: number) => {
      if (duration <= 0) return;
      setEnded(false);
      // eslint-disable-next-line react-hooks/immutability -- expo-video player API
      player.currentTime = Math.min(Math.max(ratio, 0), 1) * duration;
    },
    [duration, player],
  );

  const retry = () => {
    if (!source) return;
    startedRef.current = false;
    setEnded(false);
    void player.replaceAsync(source).then(() => player.play());
  };

  // Desktop keyboard shortcuts (web/Tauri). Never hijack typing in inputs.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (settingsOpen) return; // Escape handled by the settings panel
      switch (event.key) {
        case ' ':
        case 'k':
          event.preventDefault();
          togglePlay();
          break;
        case 'ArrowLeft':
          player.seekBy(-10);
          setControlsVisible(true);
          break;
        case 'ArrowRight':
          player.seekBy(10);
          setControlsVisible(true);
          break;
        case 'f':
        case 'F':
          toggleFullscreen();
          break;
        case 'm':
        case 'M':
          player.muted = !player.muted;
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player, settingsOpen, toggleFullscreen, togglePlay]);

  const showControls =
    controlsVisible || !isPlaying || settingsOpen || ended || status === 'error' || scrubRatio !== null;
  const [controlsOpacity] = useState(() => new Animated.Value(1));
  const [controlsMounted, setControlsMounted] = useState(true);
  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (showControls) setControlsMounted(true);
      Animated.timing(controlsOpacity, {
        toValue: showControls ? 1 : 0,
        duration: reduce ? 0 : glass.fadeDurationMs,
        // React-native-web has no native animated module and warns on true.
        useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => {
        if (finished && !showControls) setControlsMounted(false);
      });
    });
    return () => {
      cancelled = true;
    };
  }, [showControls, controlsOpacity]);
  const loading = status === 'loading' || status === 'idle';

  if (!request) {
    return (
      <View style={styles.screen}>
        <StatusBar style="light" hidden={isLandscape || Platform.OS === 'android'} hideTransitionAnimation="fade" />
        <View style={styles.centerState}>
          <Text style={styles.stateText}>{t('playerNoSource')}</Text>
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('goBack')}
            onPress={() => router.back()}
            style={({ pressed }) => [styles.stateButton, pressed && styles.pressed]}>
            <Text style={styles.stateButtonText}>{t('back')}</Text>
          </FocusPressable>
        </View>
      </View>
    );
  }

  const horizontalInset = Math.max(insets.left, insets.right, spacing.lg);
  const topPadding = isLandscape ? Math.max(insets.top, spacing.md) : insets.top + spacing.md;
  const bottomPadding = isLandscape
    ? Math.max(insets.bottom, spacing.md)
    : insets.bottom + spacing.md;

  return (
    <View ref={screenRef} style={styles.screen}>
      <StatusBar style="light" hidden={isLandscape || Platform.OS === 'android'} hideTransitionAnimation="fade" />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.video,
          {
            transform: [
              { translateX: panXAnim },
              { translateY: panYAnim },
              { scale: zoomAnim },
            ],
          },
        ]}>
        <VideoView
          player={player}
          style={styles.video}
          surfaceType={Platform.OS === 'android' ? 'textureView' : undefined}
          contentFit="contain"
          nativeControls={false}
          controllerAutoShow={false}
          fullscreenOptions={{ enable: false }}
          allowsPictureInPicture={false}
          playsInline
        />
      </Animated.View>

      {/* Gesture layer: tap toggles controls, double-tap seeks, long press opens settings, pinch zooms. */}
      <View {...gestureResponder.panHandlers} style={StyleSheet.absoluteFill} />

      {seekFeedback ? (
        <SeekFeedback
          key={seekFeedback.id}
          side={seekFeedback.side}
          x={seekFeedback.x}
          y={height / 2}
          onDone={() => setSeekFeedback(null)}
        />
      ) : null}

      {loading ? (
        <View pointerEvents="none" style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>{t('playerLoading')}</Text>
        </View>
      ) : null}

      {status === 'error' ? (
        <View style={styles.centerState}>
          <Text style={styles.stateText}>{t('playerError')}</Text>
          {error?.message ? (
            <Text numberOfLines={2} style={styles.errorDetail}>
              {error.message}
            </Text>
          ) : null}
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('playerRetry')}
            onPress={retry}
            style={({ pressed }) => [styles.stateButton, pressed && styles.pressed]}>
            <Text style={styles.stateButtonText}>{t('playerRetry')}</Text>
          </FocusPressable>
        </View>
      ) : null}

      {ended && status !== 'error' ? (
        <View style={styles.centerState}>
          <Text style={styles.stateText}>{t('playerEnded')}</Text>
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('playerReplay')}
            onPress={togglePlay}
            style={({ pressed }) => [styles.stateButton, pressed && styles.pressed]}>
            <Text style={styles.stateButtonText}>{t('playerReplay')}</Text>
          </FocusPressable>
        </View>
      ) : null}

      {controlsMounted && status !== 'error' ? (
        <Animated.View
          pointerEvents={showControls ? 'box-none' : 'none'}
          style={[StyleSheet.absoluteFill, { opacity: controlsOpacity }]}>
          <View
            style={[
              styles.topBar,
              {
                paddingTop: topPadding,
                paddingHorizontal: horizontalInset,
              },
            ]}>
            <ControlButton label={t('goBack')} onPress={() => router.back()}>
              <ChevronIcon flipped={isRTL} />
            </ControlButton>
            <View style={styles.titleBlock}>
              <Text numberOfLines={1} style={styles.title}>
                {request.title}
              </Text>
              {request.subtitle ? (
                <Text numberOfLines={1} style={styles.subtitle}>
                  {request.subtitle}
                </Text>
              ) : null}
            </View>
          </View>

          <View {...LTR_DIR} style={[styles.centerControls, LTR_STYLE]}>
            <ControlButton
              large
              label={t('playerRewind')}
              onPress={() => {
                player.seekBy(-10);
                scheduleHide();
              }}>
              <SeekIcon direction="back" />
            </ControlButton>
            <ControlButton
              large
              primary
              label={isPlaying ? t('playerPause') : t('playerPlay')}
              onPress={togglePlay}>
              {isPlaying ? (
                <PauseIcon size={34} color={colors.textPrimary} filled />
              ) : (
                <PlayIcon size={34} color={colors.textPrimary} filled />
              )}
            </ControlButton>
            <ControlButton
              large
              label={t('playerForward')}
              onPress={() => {
                player.seekBy(10);
                scheduleHide();
              }}>
              <SeekIcon direction="forward" />
            </ControlButton>
          </View>

          <View
            {...LTR_DIR}
            style={[
              styles.bottomBar,
              LTR_STYLE,
              {
                paddingHorizontal: horizontalInset,
                paddingBottom: bottomPadding,
              },
            ]}>
            <SeekBar
              ratio={duration > 0 ? Math.min(position / duration, 1) : 0}
              bufferedRatio={duration > 0 && buffered > 0 ? Math.min(buffered / duration, 1) : 0}
              label={t('playerSeek')}
              onScrub={setScrubRatio}
              onSeek={(ratio) => {
                setScrubRatio(null);
                seekToRatio(ratio);
                scheduleHide();
              }}
            />
            <View style={styles.bottomRow}>
              <Text style={styles.timeText}>
                {formatTime(position)} / {formatTime(duration)}
              </Text>
              <View style={styles.bottomActions}>
                <ControlButton
                  label={t('playerSpeed')}
                  onPress={() => openSettingsAt('speed')}>
                  <SpeedGlyph color={iconColor} size={22} strokeWidth={2} />
                </ControlButton>
                {availableSubtitleTracks.length > 0 ? (
                  <ControlButton
                    label={t('playerSubtitles')}
                    onPress={() => openSettingsAt('subtitles')}>
                    <CaptionsGlyph color={iconColor} size={24} strokeWidth={2} />
                  </ControlButton>
                ) : null}
                {availableAudioTracks.length > 0 ? (
                  <ControlButton
                    label={t('playerAudio')}
                    onPress={() => openSettingsAt('audio')}>
                    <AudioGlyph color={iconColor} size={22} strokeWidth={2} />
                  </ControlButton>
                ) : null}
                <ControlButton
                  label={t('playerSettings')}
                  onPress={() => openSettingsAt('main')}>
                  <SlidersGlyph color={iconColor} size={22} strokeWidth={2} />
                </ControlButton>
                {qualityEligible ? (
                  <ControlButton
                    label={t('playerQuality')}
                    onPress={() => openSettingsAt('quality')}>
                    <QualityGlyph color={iconColor} size={22} strokeWidth={2} />
                  </ControlButton>
                ) : null}
                <ControlButton
                  label={t('playerFullscreen')}
                  onPress={toggleFullscreen}
                  onLongPress={openSettings}>
                  <FullscreenGlyph size={24} color={iconColor} />
                </ControlButton>
              </View>
            </View>
          </View>
        </Animated.View>
      ) : null}

      {settingsView ? (
        <SettingsPanel
          initialView={settingsView}
          rate={playbackRate}
          onRate={(rate) => {
            // eslint-disable-next-line react-hooks/immutability -- expo-video player API
            player.playbackRate = rate;
          }}
          qualityEligible={qualityEligible}
          qualityChoice={qualityChoice}
          qualityBusy={qualityBusy}
          qualityUnavailable={qualityUnavailable}
          onQuality={handleQuality}
          subtitleTracks={availableSubtitleTracks}
          subtitleTrack={subtitleTrack}
          onSubtitle={(track) => {
            // eslint-disable-next-line react-hooks/immutability -- expo-video player API
            player.subtitleTrack = track;
          }}
          audioTracks={availableAudioTracks}
          audioTrack={audioTrack}
          onAudio={(track) => {
            // eslint-disable-next-line react-hooks/immutability -- expo-video player API
            player.audioTrack = track;
          }}
          onClose={() => setSettingsView(null)}
          bottomInset={insets.bottom}
        />
      ) : null}
    </View>
  );
}

function ControlButton({
  label,
  onPress,
  onLongPress,
  large,
  primary,
  children,
}: {
  label: string;
  onPress: () => void;
  onLongPress?: () => void;
  large?: boolean;
  primary?: boolean;
  children: React.ReactNode;
}) {
  return (
    <FocusPressable
      tvPreferredFocus={primary}
      focusScale={1.1}
      focusRing={false}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onLongPress={onLongPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.control,
        large && styles.controlLarge,
        primary && styles.controlPrimary,
        pressed && styles.pressed,
      ]}>
      {children}
    </FocusPressable>
  );
}

function ratioAt(width: number, x: number): number {
  return width > 0 ? Math.min(Math.max(x / width, 0), 1) : 0;
}

function SeekBar({
  ratio,
  bufferedRatio,
  label,
  onScrub,
  onSeek,
}: {
  ratio: number;
  bufferedRatio: number;
  label: string;
  onScrub: (ratio: number | null) => void;
  onSeek: (ratio: number) => void;
}) {
  const widthRef = useRef(0);

  const onLayout = (event: LayoutChangeEvent) => {
    widthRef.current = event.nativeEvent.layout.width;
  };

  return (
    <View
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'increment') onSeek(Math.min(ratio + 0.05, 1));
        if (event.nativeEvent.actionName === 'decrement') onSeek(Math.max(ratio - 0.05, 0));
      }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onLayout={onLayout}
      style={styles.seekHit}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(event) => onScrub(ratioAt(widthRef.current, event.nativeEvent.locationX))}
      onResponderMove={(event) => onScrub(ratioAt(widthRef.current, event.nativeEvent.locationX))}
      onResponderRelease={(event) => onSeek(ratioAt(widthRef.current, event.nativeEvent.locationX))}
      onResponderTerminate={() => onScrub(null)}>
      <View style={styles.seekTrack}>
        <View style={[styles.seekBuffered, { width: `${bufferedRatio * 100}%` }]} />
        <View style={[styles.seekFill, { width: `${ratio * 100}%` }]} />
        <View style={[styles.seekThumb, { left: `${ratio * 100}%` }]} />
      </View>
    </View>
  );
}

type SettingsView = 'main' | 'speed' | 'subtitles' | 'audio' | 'quality';

/**
 * Player settings: a clean vertical list with no visible close button.
 * Opened by long-pressing the player screen. Each row opens a secondary
 * selection view inside the same panel.
 */
function SettingsPanel({
  initialView,
  rate,
  onRate,
  qualityEligible,
  qualityChoice,
  qualityBusy,
  qualityUnavailable,
  onQuality,
  subtitleTracks,
  subtitleTrack,
  onSubtitle,
  audioTracks,
  audioTrack,
  onAudio,
  onClose,
  bottomInset,
}: {
  initialView: SettingsView;
  rate: number;
  onRate: (rate: number) => void;
  qualityEligible: boolean;
  qualityChoice: 'auto' | 1080 | 720 | 480;
  qualityBusy: boolean;
  qualityUnavailable: boolean;
  onQuality: (chosen: 'auto' | 1080 | 720 | 480) => void;
  subtitleTracks: SubtitleTrack[];
  subtitleTrack: SubtitleTrack | null;
  onSubtitle: (track: SubtitleTrack | null) => void;
  audioTracks: AudioTrack[];
  audioTrack: AudioTrack | null;
  onAudio: (track: AudioTrack | null) => void;
  onClose: () => void;
  bottomInset: number;
}) {
  const { t, isRTL } = useLanguage();
  const { width, height } = useWindowDimensions();
  const floating = width >= 768;
  const compactLandscape = height < 500;
  const [view, setView] = useState<SettingsView>(initialView);
  const [dragY, setDragY] = useState(0);
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  const trackLabel = (track: SubtitleTrack | AudioTrack) =>
    track.label || track.name || track.language;
  const sameTrack = (a: SubtitleTrack | AudioTrack | null, b: SubtitleTrack | AudioTrack) =>
    a !== null && a.language === b.language && a.label === b.label;

  // Device Back / Escape: leave the selection view first, then the panel.
  useEffect(() => {
    const handleBack = () => {
      if (viewRef.current !== 'main') setView('main');
      else onClose();
      return true;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', handleBack);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleBack();
    };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('keydown', onKey);
    }
    return () => {
      subscription.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('keydown', onKey);
      }
    };
  }, [onClose]);

  // Swipe down on the header/grab area only, so scrolling a selection
  // list never dismisses the panel. Taps pass through (no start claim).
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          gesture.dy > 8 && gesture.dy > Math.abs(gesture.dx),
        onMoveShouldSetPanResponderCapture: (_event, gesture) =>
          gesture.dy > 8 && gesture.dy > Math.abs(gesture.dx),
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_event, gesture) => setDragY(Math.max(0, gesture.dy)),
        onPanResponderRelease: (_event, gesture) => {
          setDragY(0);
          if (gesture.dy > 64 || gesture.vy > 0.6) onClose();
        },
        onPanResponderTerminate: () => setDragY(0),
      }),
    [onClose],
  );

  const titles: Record<Exclude<SettingsView, 'main'>, string> = {
    speed: t('playerSpeed'),
    subtitles: t('playerSubtitles'),
    audio: t('playerAudio'),
    quality: t('playerQuality'),
  };

  const mainRows: {
    key: Exclude<SettingsView, 'main'>;
    label: string;
    value: string;
    icon: React.ReactNode;
  }[] = [
    { key: 'speed', label: t('playerSpeed'), value: `${rate}x`, icon: <SpeedIcon /> },
    {
      key: 'subtitles',
      label: t('playerSubtitles'),
      value: subtitleTrack ? trackLabel(subtitleTrack) : t('playerOff'),
      icon: <SubtitlesIcon />,
    },
    {
      key: 'audio',
      label: t('playerAudio'),
      value: audioTrack ? trackLabel(audioTrack) : '—',
      icon: <AudioIcon />,
    },
    {
      key: 'quality',
      label: t('playerQuality'),
      value: qualityChoice === 'auto' ? t('playerAuto') : `${qualityChoice}p`,
      icon: <QualityIcon />,
    },
  ];
  const visibleRows = qualityEligible
    ? mainRows
    : mainRows.filter((row) => row.key !== 'quality');

  const listMaxHeight = compactLandscape ? Math.max(160, height - 120) : 420;

  return (
    <View style={[styles.sheetWrap, floating && styles.sheetWrapFloating]}>
      <Pressable accessible={false} onPress={onClose} style={StyleSheet.absoluteFill} />
      <GlassSurface
        variant="sheet"
        style={{
          ...styles.sheet,
          ...(floating ? styles.sheetFloating : null),
          ...(compactLandscape ? styles.sheetCompactLandscape : null),
          paddingBottom: floating ? spacing.md : bottomInset + spacing.md,
          transform: [{ translateY: dragY }],
        }}>
        <View {...panResponder.panHandlers}>
          {!floating ? <View style={styles.grabHandle} /> : null}
          <View style={styles.sheetHeader}>
            {view === 'main' ? (
              <>
                <SlidersIcon />
                <Text style={styles.sheetTitle}>{t('playerSettings')}</Text>
              </>
            ) : (
              <>
                <FocusPressable
                  accessibilityRole="button"
                  accessibilityLabel={t('back')}
                  onPress={() => setView('main')}
                  hitSlop={8}
                  focusScale={1.08}
                  style={({ pressed }) => [styles.sheetBack, pressed && styles.pressed]}>
                  <ChevronIcon flipped={isRTL} />
                </FocusPressable>
                <Text style={styles.sheetTitle}>{titles[view]}</Text>
              </>
            )}
          </View>
        </View>

        {view === 'main' ? (
          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: listMaxHeight }}>
            {visibleRows.map((row, index) => (
              <FocusPressable
                key={row.key}
                accessibilityRole="button"
                accessibilityLabel={`${row.label}: ${row.value}`}
                onPress={() => setView(row.key)}
                focusScale={1}
                style={({ pressed }) => [
                  styles.settingRow,
                  index > 0 && styles.settingRowDivider,
                  pressed && styles.pressed,
                ]}>
                <View style={styles.settingRowIcon}>{row.icon}</View>
                <Text style={styles.settingRowLabel}>{row.label}</Text>
                <Text numberOfLines={1} style={styles.settingRowValue}>
                  {row.value}
                </Text>
                {isRTL ? (
                  <ChevronLeftIcon color={colors.textSecondary} size={18} />
                ) : (
                  <ChevronRightIcon color={colors.textSecondary} size={18} />
                )}
              </FocusPressable>
            ))}
          </ScrollView>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: listMaxHeight }}>
            {view === 'speed'
              ? SPEEDS.map((speed) => (
                  <SelectionRow
                    key={speed}
                    label={`${speed}x`}
                    selected={Math.abs(rate - speed) < 0.01}
                    onPress={() => {
                      onRate(speed);
                      setView('main');
                    }}
                  />
                ))
              : null}
            {view === 'subtitles' ? (
              <>
                <SelectionRow
                  label={t('playerOff')}
                  selected={subtitleTrack === null}
                  onPress={() => {
                    onSubtitle(null);
                    setView('main');
                  }}
                />
                {subtitleTracks.map((track, index) => (
                  <SelectionRow
                    key={`${track.language}-${track.label}-${index}`}
                    label={trackLabel(track)}
                    selected={sameTrack(subtitleTrack, track)}
                    onPress={() => {
                      onSubtitle(track);
                      setView('main');
                    }}
                  />
                ))}
                {subtitleTracks.length === 0 ? (
                  <Text style={styles.sheetEmpty}>{t('playerNoSubtitles')}</Text>
                ) : null}
              </>
            ) : null}
            {view === 'audio' ? (
              audioTracks.length === 0 ? (
                <Text style={styles.sheetEmpty}>{t('playerNoAudio')}</Text>
              ) : (
                audioTracks.map((track, index) => (
                  <SelectionRow
                    key={`${track.language}-${track.label}-${index}`}
                    label={trackLabel(track)}
                    selected={sameTrack(audioTrack, track)}
                    onPress={() => {
                      onAudio(track);
                      setView('main');
                    }}
                  />
                ))
              )
            ) : null}
            {view === 'quality' ? (
              <>
                <SelectionRow
                  label={t('playerAuto')}
                  selected={qualityChoice === 'auto'}
                  onPress={() => onQuality('auto')}
                />
                {([1080, 720, 480] as const).map((height) => (
                  <SelectionRow
                    key={height}
                    label={qualityBusy ? `${height}p…` : `${height}p`}
                    selected={qualityChoice === height}
                    onPress={() => onQuality(height)}
                  />
                ))}
                {qualityUnavailable ? (
                  <Text style={styles.sheetEmpty}>{t('playerQualityUnavailable')}</Text>
                ) : null}
              </>
            ) : null}
          </ScrollView>
        )}
      </GlassSurface>
    </View>
  );
}

function SelectionRow({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <FocusPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      focusScale={1}
      style={({ pressed }) => [styles.selectionRow, pressed && styles.pressed]}>
      <Text style={[styles.selectionLabel, selected && styles.selectionLabelSelected]}>
        {label}
      </Text>
      {selected ? <CheckIcon color={colors.textPrimary} size={20} /> : null}
    </FocusPressable>
  );
}

/* Icons: the shared Lucide set, never mirrored except the back chevron. */

const iconColor = colors.textPrimary;

function ChevronIcon({ flipped }: { flipped: boolean }) {
  return flipped ? (
    <ChevronRightIcon color={iconColor} size={26} />
  ) : (
    <ChevronLeftIcon color={iconColor} size={26} />
  );
}

function SeekIcon({ direction }: { direction: 'back' | 'forward' }) {
  // No numeric overlay: the arrow symbol alone, per owner order 2026-12-13.
  // Seeking stays fixed at 10 seconds per press.
  return direction === 'back' ? (
    <RewindIcon color={iconColor} size={32} strokeWidth={2} />
  ) : (
    <ForwardIcon color={iconColor} size={32} strokeWidth={2} />
  );
}

function SlidersIcon() {
  return <SlidersGlyph color={iconColor} size={22} strokeWidth={2} />;
}

function SubtitlesIcon() {
  return <CaptionsGlyph color={iconColor} size={24} strokeWidth={2} />;
}

function SpeedIcon() {
  return <SpeedGlyph color={iconColor} size={22} strokeWidth={2} />;
}

function AudioIcon() {
  return <AudioGlyph color={iconColor} size={22} strokeWidth={2} />;
}

function QualityIcon() {
  return <QualityGlyph color={iconColor} size={22} strokeWidth={2} />;
}

function FullscreenGlyph({ size, color }: { size?: number; color?: string }) {
  return <FullscreenBaseIcon color={color ?? iconColor} size={size ?? 24} strokeWidth={2} />;
}

/**
 * Circular +/-10s feedback shown where the user double-tapped. Ripples once
 * and removes itself; nothing to dismiss.
 */
function SeekFeedback({
  side,
  x,
  y,
  onDone,
}: {
  side: 'back' | 'forward';
  x: number;
  y: number;
  onDone: () => void;
}) {
  // useState keeps the Animated values out of the refs rule; they never
  // change identity for the lifetime of this one-shot feedback view.
  const [scaleAnim] = useState(() => new Animated.Value(0.6));
  const [opacityAnim] = useState(() => new Animated.Value(0.85));
  useEffect(() => {
    Animated.parallel([
      Animated.timing(scaleAnim, { toValue: 1.3, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(opacityAnim, { toValue: 0, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
    ]).start(({ finished }) => {
      if (finished) onDone();
    });
  }, [onDone, opacityAnim, scaleAnim]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.seekFeedback, { left: x - 72, top: y - 72, opacity: opacityAnim, transform: [{ scale: scaleAnim }] }]}>
      <Text style={styles.seekFeedbackText}>{side === 'back' ? '-10s' : '+10s'}</Text>
    </Animated.View>
  );
}

/**
 * Transport controls read left to right in both languages. Web takes a `dir`
 * prop (react-native-web rejects `direction` in styles); native takes the
 * `direction` style.
 */
const LTR_DIR = Platform.OS === 'web' ? { dir: 'ltr' as const } : {};
const LTR_STYLE = Platform.OS === 'web' ? null : ({ direction: 'ltr' } as const);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  video: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    // Explicit size: on web the underlying <video> otherwise keeps its
    // intrinsic dimensions and overflows instead of letterboxing.
    width: '100%',
    height: '100%',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  centerControls: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    pointerEvents: 'box-none',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  bottomActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  seekFeedback: {
    position: 'absolute',
    width: 144,
    height: 144,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seekFeedbackText: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  timeText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  control: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  controlLarge: {
    width: 56,
    height: 56,
  },
  controlPrimary: {
    width: 68,
    height: 68,
  },
  seekHit: {
    height: 28,
    justifyContent: 'center',
  },
  seekTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    overflow: 'visible',
    justifyContent: 'center',
  },
  seekBuffered: {
    position: 'absolute',
    left: 0,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  seekFill: {
    position: 'absolute',
    left: 0,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  seekThumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    backgroundColor: colors.textPrimary,
  },
  centerState: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  stateText: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  errorDetail: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  stateButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.capsule,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  stateButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.onAccent,
  },
  sheetWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  sheetWrapFloating: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    maxHeight: '78%',
  },
  sheetFloating: {
    maxWidth: 480,
    borderRadius: radii.lg,
    paddingTop: spacing.lg,
  },
  sheetCompactLandscape: {
    maxHeight: '88%',
  },
  grabHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    marginBottom: spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sheetBack: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginStart: -spacing.sm,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 58,
    paddingVertical: spacing.md,
  },
  settingRowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.separator ?? colors.border,
  },
  settingRowIcon: {
    width: 28,
    alignItems: 'center',
  },
  settingRowLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  settingRowValue: {
    maxWidth: '40%',
    fontSize: 15,
    color: colors.textSecondary,
  },
  selectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 54,
    paddingVertical: spacing.md,
  },
  selectionLabel: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
  },
  selectionLabelSelected: {
    fontWeight: '700',
    color: colors.accentText,
  },
  sheetEmpty: {
    fontSize: 15,
    color: colors.textSecondary,
    paddingVertical: spacing.md,
  },
  pressed: {
    opacity: glass.pressedOpacity,
  },
});
