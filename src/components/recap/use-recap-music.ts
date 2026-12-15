"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HERO_DWELL_MS, MUSIC_DEFAULT_VOLUME, MUSIC_JUMP_SCENES, RECAP_MUSIC_SRC, clampVolume, mixFor, pointFor, readMusicPrefs, saveMusicPrefs } from "@/lib/recap-music";
import { trackRecapMusic } from "@/lib/track-recap";

const FADE_MS = 1400;
/** Scroll distance, in screens, that also starts the music. */
const AUTOSTART_SCREENS = 0.6;

interface Voice {
  el: HTMLAudioElement;
  raf: number;
}

export type MusicStatus = "waiting" | "blocked" | "playing" | "off" | "unavailable";

export interface RecapMusic {
  status: MusicStatus;
  /** Whole seconds until the music starts by itself, while waiting. */
  secondsLeft: number;
  playing: boolean;
  volume: number;
  toggle: () => void;
  setVolume: (v: number) => void;
}

function fadeVoice(v: Voice, to: number, then?: () => void): void {
  cancelAnimationFrame(v.raf);
  const from = v.el.volume;
  const began = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - began) / FADE_MS);
    v.el.volume = clampVolume(from + (to - from) * t);
    if (t < 1) v.raf = requestAnimationFrame(step);
    else then?.();
  };
  v.raf = requestAnimationFrame(step);
}

function newVoice(): Voice {
  const el = new Audio(RECAP_MUSIC_SRC);
  el.loop = true;
  el.preload = "none";
  el.volume = 0;
  return { el, raf: 0 };
}

/** Moves a voice to a share of the track once its length is known. */
function seekVoice(v: Voice, share: number): void {
  const go = () => {
    if (Number.isFinite(v.el.duration)) v.el.currentTime = v.el.duration * share;
  };
  if (v.el.readyState >= 1) go();
  else v.el.addEventListener("loadedmetadata", go, { once: true });
}

/**
 * Ambient loop for the recap, quiet by default and always under the visitor's control. It starts by itself after a short stay
 * on the opening screen or on the first scroll down, at the point of the track that matches where they are, and its level follows
 * the scene. A long jump cross fades to the matching point so the music keeps pace with the page. Browsers only allow sound after
 * a tap or key press, so when the automatic start is refused it waits for the first one.
 */
export function useRecapMusic(scene: number): RecapMusic {
  const voices = useRef<Voice[]>([]);
  const current = useRef(0);
  const wanted = useRef(true);
  const level = useRef(MUSIC_DEFAULT_VOLUME);
  const mix = useRef(1);
  const sceneRef = useRef(scene);
  const pointScene = useRef(scene);
  const [volume, setVolumeState] = useState(MUSIC_DEFAULT_VOLUME);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [muted, setMuted] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(HERO_DWELL_MS / 1000));

  const target = useCallback(() => clampVolume(level.current * mix.current), []);
  const active = useCallback((): Voice | undefined => voices.current[current.current], []);

  const start = useCallback(async (): Promise<boolean> => {
    if (!voices.current.length) voices.current = [newVoice(), newVoice()];
    const voice = voices.current[current.current];
    seekVoice(voice, pointFor(sceneRef.current));
    try {
      await voice.el.play();
    } catch (error) {
      // A refused start waits for a tap, but a file that cannot load means there is no music to offer.
      if (!(error instanceof DOMException && error.name === "NotAllowedError")) setUnavailable(true);
      return false;
    }
    pointScene.current = sceneRef.current;
    setPlaying(true);
    setBlocked(false);
    fadeVoice(voice, target());
    return true;
  }, [target]);

  const stop = useCallback(() => {
    setPlaying(false);
    voices.current.forEach((v) => fadeVoice(v, 0, () => v.el.pause()));
  }, []);

  // A long jump brings in the other voice at the matching point while the first fades out.
  const crossTo = useCallback(
    (to: number) => {
      const from = voices.current[current.current];
      const next = voices.current[1 - current.current];
      if (!from || !next) return;
      seekVoice(next, pointFor(to));
      void next.el.play().then(() => {
        fadeVoice(next, target());
        fadeVoice(from, 0, () => from.el.pause());
        current.current = 1 - current.current;
        pointScene.current = to;
      }, () => undefined);
    },
    [target],
  );

  useEffect(() => {
    const prefs = readMusicPrefs();
    level.current = prefs.volume;
    wanted.current = !prefs.muted;
    setMuted(prefs.muted);
    setVolumeState(prefs.volume);
  }, []);

  // Each scene sets its own level, and a far jump moves the music to the matching point.
  useEffect(() => {
    sceneRef.current = scene;
    mix.current = mixFor(scene);
    const voice = active();
    if (!voice || voice.el.paused) return;
    if (Math.abs(scene - pointScene.current) >= MUSIC_JUMP_SCENES) crossTo(scene);
    else fadeVoice(voice, target());
  }, [scene, active, crossTo, target]);

  // Starts by itself after a stay on the opening screen or a scroll down. A refused try waits for the first tap or key press.
  useEffect(() => {
    let done = false;
    const attempt = async () => {
      if (done || !wanted.current) return;
      if (await start()) {
        done = true;
        trackRecapMusic("start");
      }
    };
    const onScroll = () => {
      if (window.scrollY > window.innerHeight * AUTOSTART_SCREENS) void attempt();
    };
    const onGesture = () => void attempt();
    const dwell = window.setTimeout(async () => {
      await attempt();
      if (!done && wanted.current) setBlocked(true);
    }, HERO_DWELL_MS);
    const tick = window.setInterval(() => setSecondsLeft((n) => Math.max(0, n - 1)), 1000);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointerdown", onGesture, { passive: true });
    window.addEventListener("pointerup", onGesture, { passive: true });
    window.addEventListener("keydown", onGesture);
    return () => {
      done = true;
      window.clearTimeout(dwell);
      window.clearInterval(tick);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("pointerup", onGesture);
      window.removeEventListener("keydown", onGesture);
    };
  }, [start]);

  // Silent while the tab is in the background.
  useEffect(() => {
    const onHide = () => {
      const voice = active();
      if (!voice) return;
      if (document.hidden) voice.el.pause();
      else if (wanted.current && playing) void voice.el.play().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [playing, active]);

  useEffect(
    () => () => {
      voices.current.forEach((v) => {
        cancelAnimationFrame(v.raf);
        v.el.pause();
      });
    },
    [],
  );

  const toggle = useCallback(() => {
    if (playing) {
      wanted.current = false;
      setMuted(true);
      saveMusicPrefs(level.current, true);
      stop();
      trackRecapMusic("mute");
    } else {
      wanted.current = true;
      setMuted(false);
      saveMusicPrefs(level.current, false);
      void start();
      trackRecapMusic("start");
    }
  }, [playing, start, stop]);

  const setVolume = useCallback(
    (v: number) => {
      level.current = clampVolume(v);
      setVolumeState(level.current);
      saveMusicPrefs(level.current, !wanted.current);
      const voice = active();
      if (voice && !voice.el.paused) {
        cancelAnimationFrame(voice.raf);
        voice.el.volume = target();
      }
    },
    [active, target],
  );

  const status: MusicStatus = unavailable ? "unavailable" : playing ? "playing" : muted ? "off" : blocked ? "blocked" : "waiting";
  return { status, secondsLeft, playing, volume, toggle, setVolume };
}
