// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { RecentsPage } from "@/components/recents/recents-page";
import { getIconBySlug } from "@/lib/icons";
import { useRecentsStore } from "@/lib/stores/recents-store";

afterEach(() => {
  cleanup();
  useRecentsStore.getState().clearAll();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("leaves clipboard and history alone on an SVG request failure and can retry", async () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"/>';
  const icon = getIconBySlug("github");
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json([icon]))
    .mockResolvedValueOnce(new Response("Unavailable", { status: 503 }))
    .mockResolvedValueOnce(new Response(svg));
  vi.stubGlobal("fetch", fetch);
  const user = userEvent.setup();
  const writeText = vi.spyOn(navigator.clipboard, "writeText");
  useRecentsStore.getState().recordView("github");

  render(<RecentsPage />);
  const copy = await screen.findByRole("button", { name: "Copy SVG", exact: true });
  await user.click(copy);
  await screen.findByText("Copy failed");
  expect(writeText).not.toHaveBeenCalled();
  expect(useRecentsStore.getState().copied).toEqual([]);

  await user.click(copy);
  await screen.findByText("GitHub copied");
  expect(writeText).toHaveBeenCalledExactlyOnceWith(svg);
  expect(useRecentsStore.getState().copied).toMatchObject([
    { slug: "github", format: "svg", count: 1 },
  ]);
});
