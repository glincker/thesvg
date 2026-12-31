import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Shield, Database, Globe, Clipboard, BarChart3, Mail } from "@/components/own-icons";
import { getCategoryCounts } from "@/lib/icons";
import { SidebarShell } from "@/components/layout/sidebar-shell";
import { withUtm } from "@/lib/external-link";
import { ConsentSettingsButton } from "@/components/consent/consent-settings-button";
import { ExternalPolicyLink, Section } from "@/components/legal/policy";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How thesvg.org handles personal data, and the privacy policy for the thesvg browser extension.",
  alternates: {
    canonical: "https://thesvg.org/privacy",
  },
};

export default function PrivacyPage() {
  const categoryCounts = getCategoryCounts();

  return (
    <Suspense>
      <SidebarShell categoryCounts={categoryCounts}>
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="mb-10">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-border/50 bg-muted/30 px-3 py-1 text-xs font-medium text-muted-foreground dark:border-white/[0.08] dark:bg-white/[0.04]">
              <Shield className="h-3.5 w-3.5" />
              Privacy
            </div>
            <h1 className="mb-2 text-2xl font-bold sm:text-3xl">Privacy Policy</h1>
            <p className="text-muted-foreground">
              Covers the thesvg.org website and the thesvg browser extension.
            </p>
            <p className="mt-2 text-xs text-muted-foreground/70">
              Effective date: 2026-12-30
            </p>
          </div>

          <div className="space-y-10">
            <Section id="who-we-are" icon={Shield} title="Who we are">
              <p>
                thesvg.org is published by GLINR Studios, which is responsible for
                the personal data described here. Contact us at{" "}
                <a href="mailto:support@glinr.com" className="text-foreground underline underline-offset-2">
                  support@glinr.com
                </a>
                .
              </p>
            </Section>

            <Section id="website" icon={BarChart3} title="Website analytics">
              <p>
                We use Google Analytics and PostHog to understand how the site is
                used and to fix errors. They collect pages viewed, actions such as
                searches (including the search text), copies, downloads and
                feedback, device and browser details, approximate location,
                referring page and error reports.
              </p>
              <p>
                Analytics cookies are set when you visit the site. If you decline, we
                stop setting them, and PostHog and Google Analytics still receive
                anonymous usage data without cookies. See the{" "}
                <Link href="/cookies" className="text-foreground underline underline-offset-2">
                  Cookie Policy
                </Link>
                .
              </p>
              <p>
                We have enabled Google signals and user-provided data features. Unless
                you decline, Google may associate visit data with signed-in Google
                users who have consented to this, and may receive contact details
                you enter on the site in hashed form for measurement and
                advertising features.
              </p>
              <ConsentSettingsButton />
            </Section>

            <Section id="advertising" icon={Globe} title="Advertising">
              <p>
                Icon pages show one ad from Carbon, run by BuySellAds, to help fund
                the project. Loading it sends Carbon your IP address, browser details
                and the page address. Carbon and its advertisers may use cookies and
                measurement pixels. See the{" "}
                <ExternalPolicyLink href="https://www.carbonads.net/privacy">Carbon privacy policy</ExternalPolicyLink>.
              </p>
            </Section>

            <Section id="you-send" icon={Mail} title="Information you send us">
              <p>
                If you email us, we receive your address and message and use them to
                reply. Icons, issues and comments you submit through GitHub are
                public and handled under GitHub&apos;s terms.
              </p>
            </Section>

            <Section id="legal-basis" icon={Shield} title="Why we may process it">
              <ul className="list-inside list-disc space-y-1">
                <li>Legitimate interests, for analytics, advertising measurement, serving and securing the site and answering you</li>
                <li>Legal obligations, such as handling takedown and data requests</li>
              </ul>
              <p>You can decline analytics cookies and advertising features at any time. We do not sell personal data for money.</p>
            </Section>

            <Section id="providers" icon={Globe} title="Service providers">
              <ul className="list-inside list-disc space-y-1">
                <li>
                  <ExternalPolicyLink href="https://policies.google.com/privacy">Google</ExternalPolicyLink>: analytics
                </li>
                <li>
                  <ExternalPolicyLink href="https://www.carbonads.net/privacy">Carbon (BuySellAds)</ExternalPolicyLink>: advertising
                </li>
                <li>
                  <ExternalPolicyLink href="https://posthog.com/privacy">PostHog</ExternalPolicyLink>: product analytics and error reports
                </li>
                <li>
                  <ExternalPolicyLink href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub</ExternalPolicyLink>: website hosting, which logs visitor IP addresses
                </li>
                <li>
                  <ExternalPolicyLink href="https://www.jsdelivr.com/privacy-policy-jsdelivr-net">jsDelivr</ExternalPolicyLink>: icon delivery
                </li>
              </ul>
              <p>
                These providers may process data in the United States and other
                countries, under their own transfer safeguards. Data is kept for the
                retention period set with each provider, or as long as needed for the
                purpose above.
              </p>
            </Section>

            <Section id="rights" icon={Shield} title="Your rights">
              <p>
                Depending on where you live, you can ask to access, correct, delete
                or export your data, object to or limit its use, and complain to your
                data protection authority. Email{" "}
                <a href="mailto:support@glinr.com" className="text-foreground underline underline-offset-2">
                  support@glinr.com
                </a>{" "}
                to make a request. Declining under the cookie settings removes analytics
                cookies and keeps what we collect anonymous. To block Google Analytics
                entirely you can also use the{" "}
                <ExternalPolicyLink href="https://tools.google.com/dlpage/gaoptout">
                  Google Analytics opt-out add-on
                </ExternalPolicyLink>
                .
              </p>
            </Section>

            <Section id="summary" icon={Shield} title="Browser extension">
              <p>
                The thesvg browser extension collects no personal data. It does not
                track you, does not phone home, and does not share anything with
                anyone. Your search history, copy actions, and preferences stay on
                your device.
              </p>
            </Section>

            <Section id="what-it-does" icon={Globe} title="What the extension does">
              <p>
                The thesvg extension lets you search and copy brand SVG icons
                directly from your browser toolbar. When you open the popup, you can
                search for a brand by name, preview icon variants, and copy the SVG
                code, a CDN URL, or a markdown snippet to your clipboard.
              </p>
            </Section>

            <Section id="data-collected" icon={Database} title="Extension: data collected">
              <p>
                <strong>None.</strong> The extension does not collect, store
                remotely, or transmit any personally identifiable information.
              </p>
            </Section>

            <Section id="local-storage" icon={Database} title="Extension: local storage">
              <p>
                The extension uses the browser&apos;s built-in{" "}
                <code className="rounded bg-muted/50 px-1.5 py-0.5 font-mono text-[11px] dark:bg-white/[0.04]">
                  storage.local
                </code>{" "}
                API to save:
              </p>
              <ul className="list-inside list-disc space-y-1">
                <li>Your recently viewed icons, stored as icon slugs such as &quot;github&quot;</li>
                <li>Your preferred copy format (SVG, CDN URL, or Markdown)</li>
                <li>Your preferred display mode if you toggle light or dark</li>
              </ul>
              <p>
                This data lives only in your browser&apos;s local storage on your
                device. It is never synced to any server, never included in any
                network request, and is deleted when you uninstall the extension.
              </p>
            </Section>

            <Section id="network" icon={Globe} title="Extension: network requests">
              <p>
                The extension fetches SVG files from the jsDelivr public CDN (
                <code className="rounded bg-muted/50 px-1.5 py-0.5 font-mono text-[11px] dark:bg-white/[0.04]">
                  https://cdn.jsdelivr.net/
                </code>
                ) when you preview or copy an icon. This is a standard public HTTP
                request to retrieve a publicly available file. No cookies,
                authentication tokens, or user identifiers are included in these
                requests.
              </p>
              <p>
                jsDelivr&apos;s own privacy policy applies to requests made to their
                CDN:{" "}
                <a
                  href={withUtm("https://www.jsdelivr.com/privacy-policy-jsdelivr-net", "privacy_page")}
                  className="text-foreground underline underline-offset-2"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  jsdelivr.com/privacy-policy-jsdelivr-net
                </a>
              </p>
              <p>The extension makes no other network requests.</p>
            </Section>

            <Section id="clipboard" icon={Clipboard} title="Extension: clipboard access">
              <p>
                The extension uses the browser{" "}
                <code className="rounded bg-muted/50 px-1.5 py-0.5 font-mono text-[11px] dark:bg-white/[0.04]">
                  clipboardWrite
                </code>{" "}
                permission to copy content to your clipboard when you click a copy
                button. The extension never reads from your clipboard.
              </p>
            </Section>

            <Section id="analytics" icon={BarChart3} title="Extension: analytics and tracking">
              <p>
                None. The extension contains no analytics SDK, no error reporting
                service, no tracking pixels, and no remote logging.
              </p>
            </Section>

            <Section id="remote-code" icon={Shield} title="Extension: remote code">
              <p>
                None. All extension logic is bundled locally and reviewed as part of
                the open-source codebase at{" "}
                <a
                  href={withUtm("https://github.com/GLINCKER/thesvg", "privacy_page")}
                  className="text-foreground underline underline-offset-2"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  github.com/GLINCKER/thesvg
                </a>
                . The extension does not load or execute any code from remote
                servers.
              </p>
            </Section>

            <Section id="third-parties" icon={Globe} title="Extension: third-party services">
              <p>
                The only third-party service the extension interacts with is the
                jsDelivr CDN for fetching SVG files, as described above.
              </p>
            </Section>

            <Section id="children" icon={Shield} title="Children's privacy">
              <p>
                thesvg is a developer tool and is not directed at children under
                13.
              </p>
            </Section>

            <Section id="changes" icon={Shield} title="Changes to this policy">
              <p>
                If this policy changes materially, the updated version will be
                published at this URL with a new effective date.
              </p>
            </Section>

            <Section id="contact" icon={Mail} title="Contact">
              <p>
                Questions about privacy:{" "}
                <a
                  href="mailto:support@glinr.com"
                  className="text-foreground underline underline-offset-2"
                >
                  support@glinr.com
                </a>
              </p>
            </Section>
          </div>

          <div className="mt-12 flex flex-wrap gap-3 border-t border-border/30 pt-6 dark:border-white/[0.04]">
            <Link
              href="/"
              className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              Home
            </Link>
            <span className="text-muted-foreground/30">|</span>
            <Link
              href="/legal"
              className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              Legal Notice
            </Link>
            <span className="text-muted-foreground/30">|</span>
            <Link
              href="/cookies"
              className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              Cookie Policy
            </Link>
            <span className="text-muted-foreground/30">|</span>
            <a
              href={withUtm("https://github.com/GLINCKER/thesvg", "privacy_page")}
              className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          </div>
        </div>
      </SidebarShell>
    </Suspense>
  );
}
