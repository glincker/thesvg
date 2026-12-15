"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const STORAGE_KEY = "thesvg-recap-2026";
const CHANGE_EVENT = "thesvg-recap-change";
const MAX_NAME = 32;

interface Stored {
  tools: string[];
  name: string;
}

const EMPTY = "";

function read(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}

function subscribe(notify: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(CHANGE_EVENT, notify);
    window.removeEventListener("storage", notify);
  };
}

function parse(raw: string): Stored {
  try {
    const data: unknown = JSON.parse(raw);
    if (data && typeof data === "object") {
      const { tools, name } = data as { tools?: unknown; name?: unknown };
      return {
        tools: Array.isArray(tools) ? tools.filter((t): t is string => typeof t === "string") : [],
        name: typeof name === "string" ? name.slice(0, MAX_NAME) : "",
      };
    }
  } catch {
    /* fall through to empty */
  }
  return { tools: [], name: "" };
}

function write(next: Stored): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage can be blocked, the story still works without it */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** What the visitor told us: the tools they build with and an optional name. Stays in their browser. */
export function usePicks() {
  const raw = useSyncExternalStore(subscribe, read, () => EMPTY);
  const stored = useMemo(() => parse(raw), [raw]);
  const toggle = useCallback(
    (slug: string) => {
      const has = stored.tools.includes(slug);
      write({ ...stored, tools: has ? stored.tools.filter((t) => t !== slug) : [...stored.tools, slug] });
    },
    [stored],
  );
  const setName = useCallback((name: string) => write({ ...stored, name: name.slice(0, MAX_NAME) }), [stored]);
  return { tools: stored.tools, name: stored.name, toggle, setName };
}
