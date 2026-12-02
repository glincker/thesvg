# UI icons

Interface icons we draw ourselves, in seven looks. Browse them at [thesvg.org/ui](https://thesvg.org/ui).

```bash
npm install @thesvg/ui-react
```

```tsx
import { BellIcon, BellGlassIcon } from "@thesvg/ui-react";

// Outline is the plain name, every other look adds its name.
<BellIcon size={24} aria-label="Notifications" />
<BellGlassIcon size={32} />
```

One export per look means a look you do not import never reaches your bundle. Vue, Svelte and React Native packages follow the same naming (`@thesvg/ui-vue`, `@thesvg/ui-svelte`, `@thesvg/ui-react-native`).

| What | Where |
|------|-------|
| One icon file | `https://thesvg.org/ui/{slug}/{look}.svg` |
| Every icon in one look | `https://cdn.jsdelivr.net/gh/glincker/thesvg@main/src/data/ui/looks/{look}.json` |
| Manifest (slugs, tags, categories, quality) | `https://cdn.jsdelivr.net/gh/glincker/thesvg@main/src/data/ui-icons.json` |
| CLI | `npx @thesvg/cli add ui:bell --look glass` |

Looks: `outline`, `glass`, `duotone`, `offset`, `fill`, `glass-outline`, `depth`. The UI icons are original drawings released under the [thesvg UI Icons License](./licenses/thesvg-ui-icons-license.md): free to use, and a mirror or republication is allowed if the thesvg logo stays visible in your main navigation and links back to thesvg.org. To add or change icons, see [Contributing to UI icons](./CONTRIBUTING.md#ui-icons).


Back to the [README](../README.md).
