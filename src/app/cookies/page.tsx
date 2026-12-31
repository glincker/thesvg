import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { BarChart3, Database, Globe, Shield } from "@/components/own-icons";
import { ConsentSettingsButton } from "@/components/consent/consent-settings-button";
import { SidebarShell } from "@/components/layout/sidebar-shell";
import { Section } from "@/components/legal/policy";
import { getCategoryCounts } from "@/lib/icons";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "The cookies and browser storage thesvg.org uses, and how to change your choice.",
  alternates: { canonical: "https://thesvg.org/cookies" },
};

const ANALYTICS_COOKIES = [
  { name: "_ga, _ga_*", provider: "Google Analytics", purpose: "Tells visitors and sessions apart", duration: "Up to 2 years" },
  { name: "ph_*_posthog", provider: "PostHog", purpose: "Tells visitors and sessions apart (cookie and local storage)", duration: "Up to 1 year" },
];

export default function CookiesPage() {
  const categoryCounts = getCategoryCounts();

  return (
    <Suspense>
      <SidebarShell categoryCounts={categoryCounts}>
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="mb-10">
            <h1 className="mb-2 text-2xl font-bold sm:text-3xl">Cookie Policy</h1>
            <p className="text-muted-foreground">Cookies and browser storage on thesvg.org.</p>
            <p className="mt-2 text-xs text-muted-foreground/70">Effective date: 2026-12-30</p>
          </div>

          <div className="space-y-10">
            <Section id="choice" icon={Shield} title="Your choice">
              <p>
                Analytics cookies are set when you visit the site. You can decline
                them in the cookie notice, with the button below or under Cookie
                preferences in the footer. We then stop setting them and collect only
                anonymous usage data without cookies. The site works the same.
              </p>
              <ConsentSettingsButton />
            </Section>

            <Section id="analytics" icon={BarChart3} title="Analytics cookies">
              <div className="overflow-x-auto rounded-lg border border-border/40 dark:border-white/[0.06]">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border/30 bg-muted/20 text-start text-foreground">
                      {["Name", "Provider", "Purpose", "Duration"].map((heading) => (
                        <th key={heading} scope="col" className="px-4 py-2.5 font-medium">{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ANALYTICS_COOKIES.map((cookie) => (
                      <tr key={cookie.name} className="border-b border-border/10 last:border-0">
                        <td className="px-4 py-2.5 font-mono text-[11px]">{cookie.name}</td>
                        <td className="px-4 py-2.5">{cookie.provider}</td>
                        <td className="px-4 py-2.5">{cookie.purpose}</td>
                        <td className="px-4 py-2.5">{cookie.duration}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                Unless you decline, Google may also set advertising cookies for ads
                measurement and personalisation.
              </p>
            </Section>

            <Section id="advertising" icon={Globe} title="Advertising cookies">
              <p>
                Icon pages show one ad from Carbon. Carbon may set session cookies
                (_bsap_daycap, _bsap_lifecap) to limit how often you see the same ad,
                and may use cookies on its own domains. This ad does not depend on
                your analytics choice. You can block these cookies in your browser.
              </p>
            </Section>

            <Section id="storage" icon={Database} title="Browser storage the site needs">
              <p>
                We save your settings in local storage on your device: theme,
                language, layout, favorites, recently used icons, drafts, dismissed
                notices and your cookie choice. Clearing your browser data removes them.
              </p>
            </Section>
          </div>

          <div className="mt-12 flex flex-wrap gap-4 border-t border-border/30 pt-6 text-xs text-muted-foreground">
            <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">Privacy Policy</Link>
            <Link href="/legal" className="underline underline-offset-2 hover:text-foreground">Legal Notice</Link>
          </div>
        </div>
      </SidebarShell>
    </Suspense>
  );
}
