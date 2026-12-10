import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it("collects by default, and a dismissed notice is not a refusal", async () => {
  const gtag = vi.fn();
  const store = new Map<string, string>();
  const localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) };
  vi.stubGlobal("window", { gtag, location: { hostname: "thesvg.org" }, localStorage });
  vi.stubGlobal("document", { cookie: "" });
  const c = await import("@/lib/consent");
  const defaults = () => {
    const dataLayer: IArguments[] = [];
    new Function("window", "dataLayer", "localStorage", c.CONSENT_DEFAULT_SCRIPT)({ dataLayer }, dataLayer, localStorage);
    return dataLayer[0][2];
  };
  expect(c.getConsentView()).toBe("collapsed");
  expect(defaults()).toMatchObject({ analytics_storage: "granted", ad_storage: "granted" });
  c.dismissConsentBanner();
  expect(c.getConsentView()).toBe("hidden");
  expect(c.getConsent()).toBe(null);

  c.setConsent("denied");
  expect(gtag.mock.calls.at(-1)?.[2]).toMatchObject({ analytics_storage: "denied", ad_storage: "denied" });
  expect(defaults()).toMatchObject({ analytics_storage: "denied", ad_storage: "denied" });
});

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
