// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MobileBottomDock } from "@/components/mobile/mobile-bottom-dock";

let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ prefetch: vi.fn() }),
  useSearchParams: () => searchParams,
}));

afterEach(cleanup);

it.each([
  { query: "favorites=true", current: "Favorites", other: "Browse" },
  { query: "notfavorites=true", current: "Browse", other: "Favorites" },
  { query: "favorites=trueish", current: "Browse", other: "Favorites" },
  { query: "favorites=false&favorites=true", current: "Browse", other: "Favorites" },
])("selects $current for ?$query", ({ query, current, other }) => {
  searchParams = new URLSearchParams(query);
  render(<MobileBottomDock />);
  expect(screen.getByRole("link", { name: current }).getAttribute("aria-current")).toBe("page");
  expect(screen.getByRole("link", { name: other }).hasAttribute("aria-current")).toBe(false);
});
