/** The current theSVG mark, outlined in the surrounding text colour. The core follows the stage accent unless `orange` pins it to brand orange. */
export function BrandMark({ className, orange = false }: Readonly<{ className?: string; orange?: boolean }>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M7 7 L17 7 L17 17 L7 17 Z" className={orange ? "fill-[#f97316]" : "fill-[var(--accent,#f97316)]"} />
      <path
        d="M3 5 A2 2 0 0 1 5 3 L15 3 A2 2 0 0 1 17 5 L17 7 L19 7 A2 2 0 0 1 21 9 L21 19 A2 2 0 0 1 19 21 L9 21 A2 2 0 0 1 7 19 L7 17 L5 17 A2 2 0 0 1 3 15 Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
