"use client";

import { useEffect, useState } from "react";

const NOUNS = ["designers", "engineers", "makers", "founders", "students", "teams"];
const TYPE_MS = 60;
const ERASE_MS = 32;
const HOLD_MS = 1300;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** Types a word, holds it, erases it and moves on, so the count reads as people of every kind rather than one crowd. */
export function TypewriterNoun({ className }: Readonly<{ className?: string }>) {
  const [word, setWord] = useState(0);
  const [length, setLength] = useState(NOUNS[0].length);
  const [still, setStill] = useState(true);

  useEffect(() => {
    setStill(window.matchMedia(REDUCED_MOTION).matches);
  }, []);

  useEffect(() => {
    if (still) return;
    let typing = true;
    let w = 0;
    let len = 0;
    let timer = 0;
    setLength(0);
    const step = () => {
      const text = NOUNS[w];
      if (typing) {
        len += 1;
        setLength(len);
        if (len >= text.length) {
          typing = false;
          timer = window.setTimeout(step, HOLD_MS);
          return;
        }
        timer = window.setTimeout(step, TYPE_MS);
      } else {
        len -= 1;
        setLength(len);
        if (len <= 0) {
          typing = true;
          w = (w + 1) % NOUNS.length;
          setWord(w);
        }
        timer = window.setTimeout(step, ERASE_MS);
      }
    };
    timer = window.setTimeout(step, TYPE_MS);
    return () => window.clearTimeout(timer);
  }, [still]);

  const text = still ? "designers, engineers and makers" : NOUNS[word].slice(0, length);
  return (
    <span className={className}>
      <span aria-hidden={!still}>{text}</span>
      {still ? null : <span aria-hidden="true" className="ml-px inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-orange-500 align-baseline" />}
      {still ? null : <span className="sr-only">designers, engineers and makers</span>}
    </span>
  );
}
