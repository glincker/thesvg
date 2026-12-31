import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Tag } from "@/components/own-icons";
import { ShareButtons } from "@/components/blog/share-buttons";
import { GithubStarCard } from "@/components/blog/github-star-card";
import { SidebarShell } from "@/components/layout/sidebar-shell";
import { getCategoryCounts } from "@/lib/icons";
import { CarbonAd } from "@/components/ads/carbon-ad";
import postsData from "@/data/posts.json";
import { withUtm } from "@/lib/external-link";

interface Post {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  author: string;
  tags: string[];
  image?: string;
  imageLight?: string;
  body: string;
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

const posts = postsData as Post[];

// Posts without their own cover fall back to the site card so the page always has og:image.
const DEFAULT_COVER = "/og-image.png";
const SIDE_POSTS = 4;

export function generateStaticParams() {
  return posts.map((post) => ({ slug: post.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = posts.find((p) => p.slug === slug);
  if (!post) return {};

  return {
    title: post.title,
    description: post.excerpt,
    keywords: [
      ...post.tags,
      "theSVG blog",
      "SVG icon library",
      "open source icons",
      "developer tools",
    ],
    openGraph: {
      title: `${post.title} | theSVG Blog`,
      description: post.excerpt,
      url: `https://thesvg.org/blog/${slug}`,
      type: "article",
      publishedTime: post.date,
      authors: [post.author],
      siteName: "theSVG",
      section: post.tags[0],
      tags: post.tags,
      images: [{ url: post.image ?? DEFAULT_COVER, width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: [post.image ?? DEFAULT_COVER],
    },
    alternates: {
      canonical: `https://thesvg.org/blog/${slug}`,
    },
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function processInline(text: string): string {
  // Code spans are set aside first: their HTML carries bracketed class names that the link
  // step below would otherwise match across ("[11px] ... [0.06]").
  const codeSpans: string[] = [];
  const held = escapeHtml(text).replace(/`(.+?)`/g, (_match, code: string) => {
    codeSpans.push(`<code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] dark:bg-white/[0.06]">${code}</code>`);
    return `\u0000${codeSpans.length - 1}\u0000`;
  });
  const html = held
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-foreground">$1</strong>')
    // Same-site images only: a path starting with a single slash, never a full URL.
    .replace(
      /!\[(.*?)\]\((\/(?!\/)[^\s)]*)\)/g,
      (_match, alt: string, src: string) =>
        `<img src="${src}" alt="${alt}" width="32" height="32" loading="lazy" decoding="async" class="me-2 inline-block size-8 align-middle" />`,
    )
    .replace(
      /\[(.+?)\]\((.+?)\)/g,
      (_match, label: string, href: string) => {
        const unescapedHref = href.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

        // The browser will decode numeric character references in href attribute.
        // Decode them and strip control characters to prevent bypasses like &#106;avascript:
        // Out-of-range code points (invalid per Unicode) are dropped rather than
        // passed to String.fromCodePoint, which throws RangeError on them.
        const decodeCodePoint = (code: number) => (code <= 0x10ffff ? String.fromCodePoint(code) : "");
        const fullyDecoded = unescapedHref
          .replace(/&#(\d{1,7});?/g, (_, dec) => decodeCodePoint(parseInt(dec, 10)))
          .replace(/&#x([0-9a-fA-F]{1,6});?/g, (_, hex) => decodeCodePoint(parseInt(hex, 16)));
        const stripped = fullyDecoded.replace(/[\x00-\x1F\x7F]/g, '').trim();

        const normalizedHref = stripped.toLowerCase();

        // Prevent javascript/data URIs (XSS vectors) by requiring an explicit allowlist
        if (
          !normalizedHref.startsWith("http://") &&
          !normalizedHref.startsWith("https://") &&
          !normalizedHref.startsWith("mailto:") &&
          !normalizedHref.startsWith("/") &&
          !normalizedHref.startsWith("#")
        ) {
          return label;
        }

        // Render the same fully-decoded href that was just validated, not the
        // still entity-encoded original -- otherwise the emitted href doesn't
        // match what was checked and can resolve somewhere else once the
        // browser performs its own entity decoding on the attribute value.
        const isExternal = normalizedHref.startsWith("http");
        const taggedHref = escapeHtml(withUtm(stripped, "blog_post"));
        const extraAttrs = isExternal
          ? ' target="_blank" rel="noopener noreferrer"'
          : "";
        return `<a href="${taggedHref}" class="text-orange-500 underline underline-offset-2 hover:text-orange-400"${extraAttrs}>${label}</a>`;
      }
    );
  return html.replace(/\u0000(\d+)\u0000/g, (_match, i: string) => codeSpans[Number(i)] ?? "");
}

function renderMarkdown(body: string): string {
  // Fenced code blocks can contain blank lines (e.g. between a variable
  // declaration and a function), which would otherwise get cut in half by
  // the paragraph split below, before the fence is ever recognized. Pull
  // every fenced block out up front (matched across the whole body, not
  // per-paragraph) and swap in a placeholder that can't itself contain a
  // blank line, so splitting the remainder into paragraphs can't slice
  // through a fence. The extracted code is escaped and rendered here, then
  // spliced back in after the paragraph pass.
  const codeBlocks: string[] = [];
  const withPlaceholders = body.replace(/```[a-z]*\n([\s\S]*?)\n```/g, (_match, code: string) => {
    const html = `<pre class="my-4 overflow-x-auto rounded-xl border border-border/40 bg-muted/30 p-4 font-mono text-xs text-foreground dark:border-white/[0.06] dark:bg-white/[0.03]"><code>${escapeHtml(code)}</code></pre>`;
    codeBlocks.push(html);
    return ` CODEBLOCK${codeBlocks.length - 1} `;
  });

  return withPlaceholders
    .split("\n\n")
    .map((block) => {
      if (block.startsWith("## ")) {
        return `<h2 class="mt-8 mb-3 text-xl font-bold tracking-tight text-foreground">${processInline(block.slice(3))}</h2>`;
      }
      const codeBlockMatch = block.match(/^ CODEBLOCK(\d+) $/);
      if (codeBlockMatch) {
        return codeBlocks[Number(codeBlockMatch[1])];
      }
      // A diagram on its own line renders full width; inline images stay icon sized.
      const figureMatch = block.match(/^!\[([^\]]*)\]\((\/blog\/[\w-]+\.(?:svg|png))\)$/);
      if (figureMatch) {
        return `<a href="${figureMatch[2]}" class="my-4 block"><img src="${figureMatch[2]}" alt="${escapeHtml(figureMatch[1])}" width="960" height="884" loading="lazy" decoding="async" class="h-auto w-full rounded-xl border border-border/40 bg-white dark:border-white/[0.06]" /></a>`;
      }
      if (block.includes("\n- ")) {
        const items = block.split("\n").filter((l) => l.startsWith("- "));
        const listHtml = items
          .map(
            (item) =>
              `<li class="ms-4 text-sm leading-relaxed text-muted-foreground">${processInline(item.slice(2))}</li>`
          )
          .join("");
        return `<ul class="my-3 list-disc space-y-1.5 ps-2">${listHtml}</ul>`;
      }
      if (block.includes("|") && block.includes("---")) {
        const rows = block.split("\n").filter((r) => r.includes("|") && !r.includes("---"));
        if (rows.length < 2) {
          return `<p class="my-3 text-sm leading-relaxed text-muted-foreground">${processInline(block)}</p>`;
        }
        const header = rows[0].split("|").filter(Boolean).map((c) => c.trim());
        const bodyRows = rows.slice(1);
        const headerHtml = header
          .map(
            (h) =>
              `<th class="border border-border/30 px-3 py-2 text-start text-xs font-semibold text-foreground dark:border-white/[0.06]">${processInline(h)}</th>`
          )
          .join("");
        const bodyHtml = bodyRows
          .map((row) => {
            const cells = row.split("|").filter(Boolean).map((c) => c.trim());
            return `<tr>${cells
              .map(
                (c) =>
                  `<td class="border border-border/30 px-3 py-2 text-xs text-muted-foreground dark:border-white/[0.06]">${processInline(c)}</td>`
              )
              .join("")}</tr>`;
          })
          .join("");
        return `<div class="my-4 overflow-x-auto rounded-xl border border-border/40 dark:border-white/[0.06]"><table class="w-full border-collapse"><thead><tr class="bg-muted/30 dark:bg-white/[0.03]">${headerHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`;
      }
      return `<p class="my-3 text-sm leading-relaxed text-muted-foreground">${processInline(block)}</p>`;
    })
    .join("");
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = posts.find((p) => p.slug === slug);
  if (!post) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    author: { "@type": "Organization", name: post.author },
    publisher: { "@type": "Organization", name: "theSVG", url: "https://thesvg.org" },
    image: `https://thesvg.org${post.image ?? DEFAULT_COVER}`,
    url: `https://thesvg.org/blog/${slug}`,
    isPartOf: { "@type": "WebSite", name: "theSVG", url: "https://thesvg.org" },
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <SidebarShell categoryCounts={getCategoryCounts()}>
        <div className="mx-auto grid max-w-2xl grid-cols-1 px-4 py-8 xl:max-w-none xl:grid-cols-[minmax(0,42rem)_15rem] xl:justify-center xl:gap-x-12 2xl:grid-cols-[minmax(0,42rem)_18rem]">
          <div className="min-w-0">
            <Link
              href="/blog"
              className="mb-6 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to blog
            </Link>

              <header className="mb-8">
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {new Date(post.date).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                  <span className="h-1 w-1 rounded-full bg-muted-foreground/30" />
                  <span>{post.author}</span>
                </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {post.title}
            </h1>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full bg-orange-500/10 px-2.5 py-0.5 text-[10px] font-medium text-orange-500"
                >
                  <Tag className="h-2.5 w-2.5" />
                  {tag}
                </span>
              ))}
            </div>
          </header>

          <img
            src={post.image ?? DEFAULT_COVER}
            alt={post.title}
            width={1200}
            height={630}
            className={`mb-8 w-full rounded-xl border border-border/40 dark:border-white/[0.06]${post.imageLight ? " hidden dark:block" : ""}`}
          />
          {post.imageLight ? (
            <img
              src={post.imageLight}
              alt={post.title}
              width={1200}
              height={630}
              className="mb-8 w-full rounded-xl border border-border/40 dark:hidden"
            />
          ) : null}

          </div>

          {/* Right column on wide screens; on smaller ones it sits between the cover and the text. */}
          <aside className="mb-8 min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:mb-0">
            <div className="flex flex-col gap-6 xl:sticky xl:top-24">
              <div className="w-full max-w-sm empty:hidden xl:max-w-none">
                <CarbonAd key={slug} />
              </div>
              <div className="hidden xl:block">
                <ShareButtons url={`https://thesvg.org/blog/${slug}`} title={post.title} tags={post.tags} />
              </div>
              <nav aria-label="More posts" className="hidden border-t border-border/40 pt-4 xl:block dark:border-white/[0.06]">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">More posts</h2>
                <ul className="space-y-3">
                  {posts
                    .filter((other) => other.slug !== slug)
                    .slice(0, SIDE_POSTS)
                    .map((other) => (
                      <li key={other.slug}>
                        <Link href={`/blog/${other.slug}`} className="line-clamp-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
                          {other.title}
                        </Link>
                      </li>
                    ))}
                </ul>
              </nav>
            </div>
          </aside>

          <article className="min-w-0 xl:col-start-1">
          {/* Body */}
          <div>
            <div dangerouslySetInnerHTML={{ __html: renderMarkdown(post.body) }} />

            <GithubStarCard />
          </div>

          <div className="mt-8 border-t border-border/40 pt-6 dark:border-white/[0.06]">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-500 transition-colors hover:text-orange-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All posts
            </Link>
          </div>

          {/* Mobile share bar */}
          <div className="mt-6 xl:hidden">
            <ShareButtons
              url={`https://thesvg.org/blog/${slug}`}
              title={post.title}
              tags={post.tags}
            />
          </div>
          </article>
        </div>
      </SidebarShell>
    </>
  );
}
