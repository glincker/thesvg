// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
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

  fireEvent.click(screen.getByRole("tab", { name: /^AWS\s*\d/ }));
  const awsPopular = screen.getByRole("heading", { name: /popular.*AWS/i }).closest("section")!;
  expect(awsPopular.querySelector("a[href='/icon/aws-aws-lambda']")).toBeTruthy();
  expect(fetch).not.toHaveBeenCalledWith("/api/icons-full.json", expect.anything());

  const allIcons = screen.getByRole("heading", { name: /^All AWS.*Icons$/i }).closest("section")!;
  await act(async () => { showInViewport.get(allIcons)?.(); });
  expect(fetch).toHaveBeenCalledExactlyOnceWith("/api/icons-full.json", expect.anything());
  expect(allIcons.querySelector("a[href='/icon/aws-aws-lambda']")).toBeTruthy();
});
