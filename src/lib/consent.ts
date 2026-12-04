export type ConsentChoice = "granted" | "denied";
export type ConsentView = "hidden" | "collapsed" | "expanded";

const STORAGE_KEY = "thesvg-consent";

let memory: ConsentChoice | null = null;
let reopened = false;
const listeners = new Set<() => void>();

// Runs before gtag.js so the denied default is in place before any hit is sent.
export const CONSENT_DEFAULT_SCRIPT = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
gtag('set', 'ads_data_redaction', true);
try {
  if (localStorage.getItem('${STORAGE_KEY}') === 'granted') {
    gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' });
  }
} catch (e) {}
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

export function getConsentView(): ConsentView {
  if (reopened) return "expanded";
  return getConsent() === null ? "collapsed" : "hidden";
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

function updateGtag(choice: ConsentChoice): void {
  const w = window as Window & { gtag?: (...args: unknown[]) => void };
  w.gtag?.("consent", "update", {
    ad_storage: choice,
    ad_user_data: choice,
    ad_personalization: choice,
    analytics_storage: choice,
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
    // storage blocked, fall back to denied
  }
  memory = current === "granted" || current === "denied" ? current : null;
  updateGtag(memory ?? "denied");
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

// Dismissing never grants anything, and an earlier choice is left as it was.
export function dismissConsentBanner(): void {
  if (getConsent() === null) {
    setConsent("denied");
    return;
  }
  reopened = false;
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
