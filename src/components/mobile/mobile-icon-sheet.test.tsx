// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MobileIconSheet } from "@/components/mobile/mobile-icon-sheet";
import { getIconBySlug } from "@/lib/icons";
import { useMobileShellStore } from "@/lib/stores/mobile-shell-store";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => {
  cleanup();
  useMobileShellStore.getState().closeSheet();
  vi.unstubAllGlobals();
});

it("offers the current icon page when the catalog fails or omits the icon", async () => {
  let rejectFailure!: (error: Error) => void;
  const failure = new Promise<Response>((_, reject) => { rejectFailure = reject; });
  let resolveRetry!: (response: Response) => void;
  const retry = new Promise<Response>((resolve) => { resolveRetry = resolve; });
  const unavailable = new TypeError("Catalog unavailable");
  vi.stubGlobal("fetch", vi.fn()
    .mockReturnValueOnce(failure)
    .mockRejectedValueOnce(unavailable)
    .mockReturnValueOnce(retry));
  const { openIcon, closeSheet } = useMobileShellStore.getState();
  render(<MobileIconSheet />);

  act(() => openIcon("github"));
  act(() => openIcon("apple"));
  expect(screen.getByText("Loading icon...")).toBeTruthy();
  await act(async () => { rejectFailure(unavailable); });

  const fullPage = () => within(screen.getByRole("dialog")).getByRole("link", { name: "Open full details" });
  expect(fullPage().getAttribute("href")).toBe("/icon/apple");
  expect(screen.queryByText("Loading icon...")).toBeNull();

  act(() => closeSheet());
  expect(screen.queryByRole("dialog")).toBeNull();
  act(() => openIcon("apple"));
  expect(screen.getByText("Loading icon...")).toBeTruthy();
  await act(async () => { resolveRetry(Response.json([getIconBySlug("github")])); });
  expect(fullPage().getAttribute("href")).toBe("/icon/apple");

  await act(async () => { openIcon("github"); });
  expect(screen.getByRole("img", { name: "GitHub icon preview" })).toBeTruthy();
});
