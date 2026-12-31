// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

async function load(serve: string) {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_CARBON_SERVE", serve);
  vi.stubEnv("NEXT_PUBLIC_CARBON_PLACEMENT", "thesvgorg");
  return (await import("./carbon-ad")).CarbonAd;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("CarbonAd", () => {
  it("renders nothing without a zone id", async () => {
    const CarbonAd = await load("");
    const { container } = render(<CarbonAd />);
    expect(container.innerHTML).toBe("");
  });

  it("adds one script and collapses when it is blocked", async () => {
    const CarbonAd = await load("ABC123");
    vi.useFakeTimers();
    render(<CarbonAd />);
    act(() => vi.runAllTimers());
    const scripts = screen.getByTestId("carbon-slot").querySelectorAll("script#_carbonads_js");
    expect(scripts).toHaveLength(1);
    fireEvent.error(scripts[0]);
    expect(screen.queryByTestId("carbon-slot")).toBeNull();
  });

  it("never requests an ad in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const CarbonAd = await load("ABC123");
    vi.useFakeTimers();
    render(<CarbonAd />);
    act(() => vi.runAllTimers());
    expect(screen.getByTestId("carbon-slot").querySelector("script")).toBeNull();
  });

  it("loads in development only when switched on, up to the cap", async () => {
    window.localStorage.clear();
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_CARBON_DEV", "1");
    vi.stubEnv("NEXT_PUBLIC_CARBON_DEV_HOURLY_LIMIT", "1");
    const CarbonAd = await load("ABC123");
    vi.useFakeTimers();
    for (const expected of [1, 0]) {
      // A new page each time, since one page reuses its unit.
      window.history.pushState({}, "", `/cap-${expected}`);
      render(<CarbonAd />);
      act(() => vi.runAllTimers());
      expect(screen.getByTestId("carbon-slot").querySelectorAll("script")).toHaveLength(expected);
      cleanup();
    }
  });

  it("asks once when it is remounted before the unit arrives", async () => {
    const CarbonAd = await load("ABC123");
    vi.useFakeTimers();
    const first = render(<CarbonAd />);
    act(() => vi.runAllTimers());
    const script = screen.getByTestId("carbon-slot").querySelector("script");
    first.unmount();
    render(<CarbonAd />);
    act(() => vi.runAllTimers());
    const scripts = screen.getByTestId("carbon-slot").querySelectorAll("script");
    expect(scripts).toHaveLength(1);
    expect(scripts[0]).toBe(script);
  });

  it("keeps the newer unit when an earlier page's request fails late", async () => {
    const CarbonAd = await load("ABC123");
    vi.useFakeTimers();
    window.history.pushState({}, "", "/slow");
    const first = render(<CarbonAd />);
    act(() => vi.runAllTimers());
    const stale = screen.getByTestId("carbon-slot").querySelector("script");
    first.unmount();
    window.history.pushState({}, "", "/next");
    const second = render(<CarbonAd />);
    act(() => vi.runAllTimers());
    const current = screen.getByTestId("carbon-slot").querySelector("script");
    if (stale) fireEvent.error(stale);
    second.unmount();
    render(<CarbonAd />);
    act(() => vi.runAllTimers());
    expect(screen.getByTestId("carbon-slot").querySelector("script")).toBe(current);
  });

  it("shows the development preview without zone ids", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const CarbonAd = await load("");
    render(<CarbonAd />);
    expect(screen.getByTestId("carbon-slot").textContent).toContain("Preview");
  });
});
