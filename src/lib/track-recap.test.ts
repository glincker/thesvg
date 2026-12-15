import { afterEach, beforeEach, expect, it, vi } from "vitest";

const capture = vi.fn();
vi.mock("@/lib/analytics", () => ({ capture }));

beforeEach(() => {
  capture.mockClear();
  const store = new Map<string, string>();
  vi.stubGlobal("window", {
    location: { host: "thesvg.org" },
    sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
  });
  vi.stubGlobal("document", { referrer: "https://thesvg.org/" });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("sends a view event once per session and never repeats it", async () => {
  const { trackRecapViewed, trackRecapScene } = await import("./track-recap");
  trackRecapViewed();
  trackRecapViewed();
  trackRecapScene(2, "Marks that moved");
  trackRecapScene(2, "Marks that moved");
  expect(capture).toHaveBeenCalledTimes(2);
  expect(capture).toHaveBeenCalledWith("recap_viewed", { from_site: true });
  expect(capture).toHaveBeenCalledWith("recap_scene_reached", { index: 2, label: "Marks that moved" });
});

it("sends tool picks and a name flag, never the name itself", async () => {
  const { trackRecapPicks } = await import("./track-recap");
  trackRecapPicks(["react", "stripe"], true);
  expect(capture).toHaveBeenCalledWith("recap_picks_started", { tools: ["react", "stripe"], tool_count: 2, has_name: true });
});

it("tags entry point clicks with their surface and target", async () => {
  const { trackRecapSurface, trackRecapShare } = await import("./track-recap");
  trackRecapSurface("announcement_bar", "clicked", "watch_button");
  trackRecapShare("post", "Reddit");
  expect(capture).toHaveBeenCalledWith("recap_entry_point", { surface: "announcement_bar", action: "clicked", target: "watch_button" });
  expect(capture).toHaveBeenCalledWith("recap_share", { action: "post", platform: "Reddit" });
});
