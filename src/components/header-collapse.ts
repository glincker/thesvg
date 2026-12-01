// Viewport widths (px) at which each navbar item stops being inline and moves into the overflow menu.
// Order as the window narrows: star count, star button, extensions, npm, docs, byline, tab labels.
// The class strings are literal so Tailwind sees them; keep each pair in sync with its px value.
export const COLLAPSE_AT = {
  starCount: 1500,
  star: 1430,
  extensions: 1390,
  npm: 1210,
  docs: 1160,
  byline: 1085,
  labels: 1055,
} as const;

export const SHOW = {
  starCount: "hidden min-[1500px]:inline-flex",
  star: "hidden min-[1430px]:inline-flex",
  extensions: "hidden min-[1390px]:inline-flex",
  npm: "hidden min-[1210px]:inline-flex",
  docs: "hidden min-[1160px]:inline-flex",
  byline: "hidden min-[1085px]:flex",
  labels: "hidden min-[1055px]:inline",
  // The overflow trigger is needed only while something is collapsed.
  overflowTrigger: "inline-flex min-[1430px]:hidden",
} as const;
