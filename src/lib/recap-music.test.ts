import { describe, expect, it } from "vitest";
import { MUSIC_DEFAULT_VOLUME, SCENE_MIX, clampVolume, mixFor, pointFor } from "./recap-music";

describe("recap music", () => {
  it("keeps volume between 0 and 1 and falls back to the quiet default", () => {
    expect(clampVolume(2)).toBe(1);
    expect(clampVolume(-1)).toBe(0);
    expect(clampVolume(Number.NaN)).toBe(MUSIC_DEFAULT_VOLUME);
  });
  it("points further into the track as the story goes on, never to the very end", () => {
    expect(pointFor(0)).toBe(0);
    expect(pointFor(SCENE_MIX.length - 1)).toBeLessThan(1);
    expect(pointFor(7)).toBeGreaterThan(pointFor(3));
  });
  it("mixes every scene and falls back to full for an unknown one", () => {
    expect(mixFor(7)).toBeGreaterThan(mixFor(0));
    expect(mixFor(99)).toBe(1);
  });
});
