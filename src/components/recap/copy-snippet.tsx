"use client";

import { useEffect, useRef, useState } from "react";

const RESET_MS = 1600;

/** A code line with a copy button, like the install box on a product page. */
export function CopySnippet({ label, code }: Readonly<{ label: string; code: string }>) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      return; // clipboard blocked: leave the button unchanged
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), RESET_MS);
  };
  return (
    <div className="rounded-xl bg-neutral-900 p-4 font-mono text-sm text-neutral-200">
      <div className="flex items-center justify-between gap-4">
        <span className="text-xs tracking-wider text-neutral-500 uppercase">{label}</span>
        <button type="button" onClick={copy} className="rounded-md border border-neutral-700 px-2.5 py-1 text-xs text-neutral-300 hover:border-orange-500 hover:text-orange-400">
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="mt-3 break-all"><span className="text-orange-400">$ </span>{code}</p>
    </div>
  );
}
