export const RECAP_MUSIC_SRC = "/audio/recap-2026-sealed-deep.mp3";
export const MUSIC_TITLE = "Sealed Deep";
export const MUSIC_ARTIST = "drmseq";
export const MUSIC_CREDIT = `${MUSIC_TITLE} by ${MUSIC_ARTIST}, via Pixabay`;
/** Quiet by default so nothing surprises the visitor, they can raise it. */
export const MUSIC_DEFAULT_VOLUME = 0.18;
/**
 * How loud the music sits in each scene, as a share of the visitor's volume, in SCENES order.
 * Soft under the intro and quiet screens, fuller through the numbers and the zoom out, and rising for the ring.
 */
export const SCENE_MIX = [0.7, 0.8, 0.9, 0.9, 0.8, 1, 1, 1.25, 1.15, 1, 0.8, 0.8, 0.7, 1.2];
/** Music that starts by itself waits this long on the opening screen, so a quick glance stays silent. */
export const HERO_DWELL_MS = 5000;

/** Scenes this far from the last music point make the track cross fade to the matching spot instead of just playing on. */
export const MUSIC_JUMP_SCENES = 3;
/** The share of the track a scene points at, kept clear of the very end. */
export function pointFor(scene: number): number {
  return Math.min(1, Math.max(0, scene / (SCENE_MIX.length - 1))) * 0.85;
}

export function mixFor(scene: number): number {
  return SCENE_MIX[scene] ?? 1;
}

const KEY_VOLUME = "thesvg-recap-music-volume";
const KEY_MUTED = "thesvg-recap-music-muted";

export function clampVolume(v: number): number {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : MUSIC_DEFAULT_VOLUME;
}

export function readMusicPrefs(): { volume: number; muted: boolean } {
  try {
    const raw = window.localStorage.getItem(KEY_VOLUME);
    return { volume: raw === null ? MUSIC_DEFAULT_VOLUME : clampVolume(Number(raw)), muted: window.localStorage.getItem(KEY_MUTED) === "1" };
  } catch {
    return { volume: MUSIC_DEFAULT_VOLUME, muted: false };
  }
}

export function saveMusicPrefs(volume: number, muted: boolean): void {
  try {
    window.localStorage.setItem(KEY_VOLUME, String(volume));
    window.localStorage.setItem(KEY_MUTED, muted ? "1" : "0");
  } catch {
    // Private windows can refuse storage, the choice just lasts for this visit.
  }
}
