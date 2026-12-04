import { afterEach, expect, it, vi } from "vitest";

afterEach(() => vi.unstubAllGlobals());

it("honours withdrawal when storage writes fail, and follows other tabs", async () => {
  let onStorage: (e: unknown) => void = () => {};
  const gtag = vi.fn();
  let stored = "granted";
  vi.stubGlobal("window", {
    gtag,
    location: { hostname: "thesvg.org" },
    localStorage: { getItem: () => stored, setItem: () => { throw new Error("full"); } },
    addEventListener: (_: string, fn: (e: unknown) => void) => { onStorage = fn; },
    removeEventListener: () => {},
  });
  vi.stubGlobal("document", { cookie: "" });
  const c = await import("@/lib/consent");
  c.subscribeConsent(() => {});
  c.setConsent("denied");
  expect(c.getConsent()).toBe("denied");
  onStorage({ key: "thesvg-consent" });
  expect(c.getConsent()).toBe("granted");
  stored = "denied";
  // A late grant event must not override the denial now in storage.
  onStorage({ key: "thesvg-consent", newValue: "granted" });
  expect(c.getConsent()).toBe("denied");
  expect(gtag.mock.calls.at(-1)?.[2].analytics_storage).toBe("denied");
});
