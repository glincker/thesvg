export type ConsentChoice = "granted" | "denied";
export type ConsentView = "hidden" | "collapsed" | "expanded";

const STORAGE_KEY = "thesvg-consent";
const DISMISSED_KEY = "thesvg-consent-dismissed";

let memory: ConsentChoice | null = null;
let reopened = false;
let dismissed = false;
const listeners = new Set<() => void>();

// Runs before gtag.js. Everything is on unless the visitor declined, which leaves Google with cookieless pings.
export const CONSENT_DEFAULT_SCRIPT = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
var value = 'granted';
try { if (localStorage.getItem('${STORAGE_KEY}') === 'denied') value = 'denied'; } catch (e) {}
gtag('consent', 'default', { ad_storage: value, ad_user_data: value, ad_personalization: value, analytics_storage: value });
if (value === 'denied') gtag('set', 'ads_data_redaction', true);
`;

export function getConsent(): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  // A choice made on this page wins, in case writing it to storage failed.
  if (memory) return memory;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "granted" || stored === "denied") return stored;
  } catch {
    // storage blocked, the choice lasts for this page only
  }
  return null;
}

function isDismissed(): boolean {
  if (dismissed) return true;
  try {
    return window.localStorage.getItem(DISMISSED_KEY) !== null;
  } catch {
    return false;
  }
}

export function getConsentView(): ConsentView {
  if (reopened) return "expanded";
  return getConsent() === null && !isDismissed() ? "collapsed" : "hidden";
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

function updateGtag(choice: ConsentChoice | null): void {
  const value = choice === "denied" ? "denied" : "granted";
  const w = window as Window & { gtag?: (...args: unknown[]) => void };
  w.gtag?.("consent", "update", {
    ad_storage: value,
    ad_user_data: value,
    ad_personalization: value,
    analytics_storage: value,
  });
  if (choice === "denied") clearAnalyticsCookies();
}

// A choice made in another tab has to apply to this one too.
function onStorage(event: StorageEvent): void {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  // Events can arrive late, so trust what storage holds now over the event payload.
  let current: string | null = null;
  try {
    current = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // storage blocked, fall back to the default
  }
  memory = current === "granted" || current === "denied" ? current : null;
  updateGtag(memory);
  notify();
}

export function subscribeConsent(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function openConsentBanner(): void {
  reopened = true;
  notify();
}

// Consent mode stops using existing GA cookies but leaves them behind.
function clearAnalyticsCookies(): void {
  const parts = window.location.hostname.split(".");
  const domains = ["", ...parts.map((_, i) => `; domain=.${parts.slice(i).join(".")}`)];
  for (const name of document.cookie.split(";").map((c) => c.split("=")[0].trim())) {
    if (!name.startsWith("_ga") && !name.startsWith("_gcl")) continue;
    for (const domain of domains) document.cookie = `${name}=; path=/; max-age=0${domain}`;
  }
}

// Closing the notice is not a refusal, it only stops the notice from coming back.
export function dismissConsentBanner(): void {
  reopened = false;
  dismissed = true;
  try {
    window.localStorage.setItem(DISMISSED_KEY, "1");
  } catch {
    // storage blocked
  }
  notify();
}

export function setConsent(choice: ConsentChoice): void {
  memory = choice;
  reopened = false;
  try {
    window.localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // storage blocked
  }
  updateGtag(choice);
  notify();
}
