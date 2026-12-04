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
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "granted" || stored === "denied") return stored;
  } catch {
    // storage blocked, the choice lasts for this page only
  }
  return memory;
}

export function getConsentView(): ConsentView {
  if (reopened) return "expanded";
  return getConsent() === null ? "collapsed" : "hidden";
}

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function openConsentBanner(): void {
  reopened = true;
  listeners.forEach((listener) => listener());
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
  listeners.forEach((listener) => listener());
}

export function setConsent(choice: ConsentChoice): void {
  memory = choice;
  reopened = false;
  try {
    window.localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // storage blocked
  }
  const w = window as Window & { gtag?: (...args: unknown[]) => void };
  w.gtag?.("consent", "update", {
    ad_storage: choice,
    ad_user_data: choice,
    ad_personalization: choice,
    analytics_storage: choice,
  });
  if (choice === "denied") clearAnalyticsCookies();
  listeners.forEach((listener) => listener());
}
