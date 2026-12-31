import { flushSync } from "react-dom";

const REVEAL_MS = 650;
const REVEAL_CLASS = "theme-reveal";
/** A damped spring sampled into stops, for the control that was pressed. */
const SPRING = "linear(0, 0.36 10%, 0.85 22%, 1.1 35%, 1.05 46%, 0.98 62%, 1.01 80%, 1)";

/** Applies a theme change as one circle growing from the control, which springs. Instant without View Transitions or with reduced motion. */
export function revealTheme(origin: Element | null, apply: () => void): void {
  if (!document.startViewTransition || !origin || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply();
    return;
  }
  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const circle = (r: number): string => `circle(${r}px at ${x}px ${y}px)`;
  const root = document.documentElement;
  root.classList.add(REVEAL_CLASS);
  origin.animate({ transform: ["scale(0.6)", "scale(1)"] }, { duration: REVEAL_MS, easing: SPRING });
  // flushSync so the new theme class is on the page before the new snapshot is taken.
  const transition = document.startViewTransition(() => flushSync(apply));
  void transition.ready.then(() => {
    // One continuous curve over the page: any squeeze or zoom here reads as flicker. The bounce stays on the control.
    root.animate(
      { clipPath: [circle(0), circle(radius)] },
      { duration: REVEAL_MS, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "both", pseudoElement: "::view-transition-new(root)" },
    );
  });
  void transition.finished.finally(() => root.classList.remove(REVEAL_CLASS));
}
