// @vitest-environment jsdom
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SvgViewer } from "@/components/viewer/svg-viewer";

let query = new URLSearchParams();
vi.mock("next/navigation", () => ({ useSearchParams: () => query }));
vi.mock("@/components/viewer/quick-import", () => ({ QuickImport: () => null }));
vi.mock("@/lib/icons-manifest", async () => {
  const { getIconBySlug } = await import("@/lib/icons");
  return {
    loadIconsManifest: vi.fn().mockResolvedValue([]),
    getIconBySlugFromManifest: getIconBySlug,
  };
});

const githubSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h2v2H0Z"/></svg>';
const appleSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle r="2" cx="3" cy="3"/></svg>';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  query = new URLSearchParams();
});

it("loads the latest source link, ignores stale responses, and leaves the editor empty after Clear", async () => {
  const github = Promise.withResolvers<Response>();
  const fetch = vi.fn<typeof globalThis.fetch>()
    .mockReturnValueOnce(github.promise)
    .mockResolvedValueOnce(new Response(appleSvg));
  vi.stubGlobal("fetch", fetch);
  query = new URLSearchParams("from=github");
  const { rerender } = render(<StrictMode><SvgViewer /></StrictMode>);
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  const githubSignal = fetch.mock.calls[0][1]?.signal;
  expect(githubSignal).toBeInstanceOf(AbortSignal);
  expect(githubSignal?.aborted).toBe(false);

  query = new URLSearchParams("from=apple");
  rerender(<StrictMode><SvgViewer /></StrictMode>);
  expect(githubSignal?.aborted).toBe(true);
  await screen.findByDisplayValue(appleSvg);
  await act(async () => { github.resolve(new Response(githubSvg)); });
  expect(screen.getByDisplayValue(appleSvg)).toBeTruthy();
  expect(screen.queryByDisplayValue(githubSvg)).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  query = new URLSearchParams("from=apple&campaign=docs");
  rerender(<StrictMode><SvgViewer /></StrictMode>);
  expect(screen.getByRole<HTMLTextAreaElement>("textbox").value).toBe("");
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("can remove a pending source and retry a failed source by restoring the query", async () => {
  const pending = Promise.withResolvers<Response>();
  const fetch = vi.fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(new Response("Unavailable", { status: 503 }))
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(new Response(githubSvg));
  vi.stubGlobal("fetch", fetch);
  query = new URLSearchParams("from=github");
  const { rerender } = render(<SvgViewer />);
  await screen.findByText("Could not auto-load that icon.");

  query = new URLSearchParams();
  rerender(<SvgViewer />);
  expect(screen.queryByText("Could not auto-load that icon.")).toBeNull();
  query = new URLSearchParams("from=github");
  rerender(<SvgViewer />);
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  expect(screen.getByText(/^Loading .*from library/)).toBeTruthy();
  const pendingSignal = fetch.mock.calls[1][1]?.signal;
  expect(pendingSignal).toBeInstanceOf(AbortSignal);
  expect(pendingSignal?.aborted).toBe(false);

  query = new URLSearchParams();
  rerender(<SvgViewer />);
  expect(pendingSignal?.aborted).toBe(true);
  await act(async () => { pending.resolve(new Response(githubSvg)); });
  expect(screen.getByRole<HTMLTextAreaElement>("textbox").value).toBe("");
  expect(screen.queryByText(/^Loading .*from library/)).toBeNull();

  query = new URLSearchParams("from=github");
  rerender(<SvgViewer />);
  await screen.findByDisplayValue(githubSvg);
});
