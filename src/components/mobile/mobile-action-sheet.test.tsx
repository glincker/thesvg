// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MobileActionSheet } from "@/components/mobile/mobile-action-sheet";
import { useMobileShellStore } from "@/lib/stores/mobile-shell-store";

afterEach(() => {
  cleanup();
  useMobileShellStore.getState().closeSheet();
  vi.unstubAllGlobals();
});

it("keeps the long-press menu's full page link available after catalog failure", async () => {
  const fetch = vi.fn().mockRejectedValue(new TypeError("Catalog unavailable"));
  vi.stubGlobal("fetch", fetch);
  render(<MobileActionSheet />);
  await act(async () => { useMobileShellStore.getState().openAction("github"); });

  const menu = within(screen.getByRole("dialog"));
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(menu.getByRole("link", { name: "Open full page" }).getAttribute("href")).toBe("/icon/github");
  expect(menu.getByRole("button", { name: "Copy SVG" }).hasAttribute("disabled")).toBe(true);
});
