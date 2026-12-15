"use client";

import { useEffect, useState } from "react";
import { RECAP_VIEWS_HEADSTART, loadRecapViews } from "@/lib/recap-views";

/** The live view count, starting from the headstart so there is always a number to show. */
export function useRecapViews(): number {
  const [views, setViews] = useState(RECAP_VIEWS_HEADSTART);
  useEffect(() => {
    let live = true;
    void loadRecapViews().then((n) => live && setViews(n));
    return () => {
      live = false;
    };
  }, []);
  return views;
}
