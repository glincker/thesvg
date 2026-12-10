# Accessibility

thesvg aims to meet WCAG 2.2 level AA on thesvg.org. The site has not had a formal third-party audit yet, so treat this page as our intent and our known gaps, not a certificate.

## What the site does today

- Semantic landmarks: a single `main` region, `lang="en"` on the document, headings in order.
- Keyboard use: interactive controls are reachable by keyboard and show a `:focus-visible` ring.
- Motion: animation respects `prefers-reduced-motion`.
- Screen readers: status changes (copy confirmations, search results) are announced through live regions, and decorative glyphs are hidden from assistive technology.
- Themes: dark and light themes, following the system preference.

## Known gaps

- There is no "skip to content" link yet.
- Brand logos are third-party artwork. We cannot change their colors, so contrast inside a logo is whatever the brand chose. The icon grid shows each logo with its brand name as the accessible name.
- The icon grid is large. Keyboard users move through it one icon at a time, and we have not tuned that further.
- Translations of the README are community maintained and may lag the English text.

## Using the icons accessibly

- A logo next to its name is decorative: use `alt=""` (or `aria-hidden="true"` on an inline SVG).
- A logo that stands alone is meaningful: give it the brand name as its accessible name (`alt="GitHub"`, or `role="img"` with `aria-label`).
- Never rely on a flag alone to pick a language. Show the language name next to it.
- Check contrast of the variant you pick on your own background. The `light` and `dark` variants exist for this reason.

## Report a problem

Email hello@thesvg.org or support@glinr.com or open an issue at https://github.com/glincker/thesvg/issues with the page, the browser and assistive technology you used, and what went wrong. Accessibility reports are treated as bugs and get a reply within 5 business days.
