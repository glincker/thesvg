/**
 * theSVG dots (future @thesvg/dots): brand-coloured dots that assemble into a mark, flow along its outline, orbit it
 * inside an energy orb, and drift as ambient confetti. Everything here is canvas-only and depends on
 * nothing outside this folder, so it can move into its own package unchanged.
 *
 * - dot-field: one dot per colour, layouts (cloud, mark, spiral, ring, clusters), river flow, held anchors.
 * - orb: the additive shell, rings, outline streams and sparkles around a mark.
 * - drift-dots: a React strip or card of drifting dots with constellation lines and pointer pull.
 */
export { createDotField, drawMarkVector, markPoint, markOutlineAt } from "./dot-field";
export type { DotFrame, DotInput, Layout } from "./dot-field";
export { createOrb } from "./orb";
export { DriftDots } from "./drift-dots";
