// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import CollectionPage from "@/app/collection/[name]/page";
import Home from "@/app/page";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getIconBySlug } from "@/lib/icons";

vi.mock("next/navigation", () => {
  const router = { prefetch: vi.fn(), push: vi.fn(), replace: vi.fn() };
  const searchParams = new URLSearchParams();
  return {
    usePathname: () => "/",
    useRouter: () => router,
    useSearchParams: () => searchParams,
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("renders hero collections before fetching the catalog when the browse grid nears the viewport", async () => {
  const fetch = vi.fn(async () => Response.json([getIconBySlug("aws-aws-lambda")]));
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const showInViewport = new Map<Element, () => void>();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(private readonly notify: (entries: { isIntersecting: boolean }[]) => void) {}
    observe(target: Element) { showInViewport.set(target, () => this.notify([{ isIntersecting: true }])); }
    disconnect() {}
  });

  await act(async () => { render(<TooltipProvider><Home /></TooltipProvider>); });

  expect(fetch).not.toHaveBeenCalledWith("/api/icons-full.json", expect.anything());
  const popular = screen.getByRole("heading", { name: "Popular" }).closest("section")!;
  expect(popular.querySelector("a[href='/icon/github']")).toBeTruthy();

  expect(screen.getByRole("link", { name: /^AWS\s*\d/ }).getAttribute("href")).toBe("/collection/aws");
  cleanup();
  const awsPage = await CollectionPage({ params: Promise.resolve({ name: "aws" }) });
  await act(async () => { render(<TooltipProvider>{awsPage}</TooltipProvider>); });
  const awsPopular = screen.getByRole("heading", { name: /popular.*AWS/i }).closest("section")!;
  expect(awsPopular.querySelector("a[href='/icon/aws-aws-lambda']")).toBeTruthy();
  expect(fetch).not.toHaveBeenCalledWith("/api/icons-full.json", expect.anything());

  const categories = screen.getByRole("heading", { name: "Browse by Category" }).closest("section");
  expect(document.querySelector('a[href="#popular"]')).not.toBeNull();
  expect(document.getElementById("popular")).toBe(awsPopular);
  expect(document.querySelector('a[href="#categories"]')).not.toBeNull();
  expect(document.getElementById("categories")).toBe(categories);

  fireEvent.click(screen.getByRole("button", { name: "Go to slide 2" }));
  const allIcons = screen.getByRole("heading", { name: /^All AWS.*Icons$/i }).closest("section")!;
  expect(document.querySelector('a[href="#all"]')).not.toBeNull();
  expect(document.getElementById("all")).toBe(allIcons);
  await act(async () => { showInViewport.get(allIcons)?.(); });
  expect(fetch).toHaveBeenCalledExactlyOnceWith("/api/icons-full.json", expect.anything());
  expect(allIcons.querySelector("a[href='/icon/aws-aws-lambda']")).toBeTruthy();
});
