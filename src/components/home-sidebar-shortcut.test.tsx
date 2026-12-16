// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { HomeContent } from "@/components/home-content";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useSidebarStore } from "@/lib/stores/sidebar-store";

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
  useSidebarStore.getState().setCollapsed(false);
  vi.unstubAllGlobals();
});

it("toggles the home sidebar with its advertised keyboard shortcut", () => {
  let desktop = true;
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: desktop && query === "(min-width: 768px)",
    addEventListener() {},
    removeEventListener() {},
  }));
  render(
    <TooltipProvider>
      <HomeContent categoryCounts={[]} collections={[]} count={0}>
        <input aria-label="Test editor" />
      </HomeContent>
    </TooltipProvider>,
  );
  const shortcut = { key: "\\", metaKey: true };
  const rail = screen.getByRole("button", { name: /^Collapse sidebar/ });

  expect(fireEvent.keyDown(window, shortcut)).toBe(false);
  expect(rail.getAttribute("aria-expanded")).toBe("false");

  const editor = screen.getByRole("textbox", { name: "Test editor" });
  editor.focus();
  expect(fireEvent.keyDown(editor, shortcut)).toBe(true);
  expect(rail.getAttribute("aria-expanded")).toBe("false");

  editor.blur();
  desktop = false;
  expect(fireEvent.keyDown(window, shortcut)).toBe(true);
  expect(rail.getAttribute("aria-expanded")).toBe("false");

  desktop = true;
  expect(fireEvent.keyDown(window, shortcut)).toBe(false);
  expect(rail.getAttribute("aria-expanded")).toBe("true");
});
