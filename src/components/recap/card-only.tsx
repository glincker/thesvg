"use client";

import { useEffect, useRef } from "react";
import { CARD_H, CARD_W, drawCard, loadCardAssets, type ShareFacts } from "./share-card";

/** The finished share card filling the whole viewport, used to capture the page's social image. */
export function CardOnly({ facts }: Readonly<{ facts: ShareFacts }>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    let alive = true;
    loadCardAssets(facts.tools).then((assets) => {
      if (alive) drawCard(ctx, facts, assets, "Built on", facts.defaultTools, 1);
    });
    return () => {
      alive = false;
    };
  }, [facts]);
  return <canvas ref={canvas} width={CARD_W} height={CARD_H} className="fixed inset-0 h-dvh w-dvw bg-black object-contain" />;
}
