# @thesvg/ui-svelte

<p align="center">
  <a href="https://github.com/glincker/thesvg">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/glincker/thesvg/main/public/og-image.png" />
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/glincker/thesvg/main/public/og-image-light.png" />
      <img src="https://raw.githubusercontent.com/glincker/thesvg/main/public/og-image-light.png" alt="theSVG - 8,000+ Brand SVG Icons" width="700" />
    </picture>
  </a>
</p>

[![npm](https://img.shields.io/npm/v/@thesvg/ui-svelte?color=F97316&label=npm)](https://www.npmjs.com/package/@thesvg/ui-svelte)
[![downloads](https://img.shields.io/npm/dm/@thesvg/ui-svelte?color=F97316&label=downloads)](https://www.npmjs.com/package/@thesvg/ui-svelte)
[![license](https://img.shields.io/npm/l/@thesvg/ui-svelte?color=F97316)](https://github.com/glincker/thesvg/blob/main/LICENSE)

Svelte components for the theSVG UI icons: 1,243 own icons in seven looks (outline, glass, duotone, offset, fill, glass outline, depth), typed, tree-shakeable and themeable with `currentColor`.

Part of [thesvg.org/ui](https://thesvg.org/ui), the open UI icon set for Svelte and SvelteKit apps.

## Features

- 1,243 own UI icons in ten sets (core interface, waves 2 to 5, AI agents, space and robotics, robot bench, social, theme), more every release
- Seven looks for every icon, so one drawing serves outline, glass, duotone, offset, fill, glass outline and depth designs
- `currentColor` everywhere: icons follow your text color and work in light and dark themes with no extra files
- Optional soft `shadow` that lifts any look
- Tree-shakeable, one file per icon, typed
- Free for personal and commercial use under CC BY 4.0, with credit to thesvg. See the license and the [FAQ](https://thesvg.org/legal#ui-license)

## Install

```sh
npm install @thesvg/ui-svelte
```

```sh
pnpm add @thesvg/ui-svelte
```

```sh
yarn add @thesvg/ui-svelte
```

```sh
bun add @thesvg/ui-svelte
```
Svelte 4 or later is a peer dependency.


## Usage

```svelte
<script>
  import { BellIcon, BellGlassIcon, BellFillIcon } from "@thesvg/ui-svelte";
</script>

<nav class="flex items-center gap-3">
  <BellIcon size={20} />
  <BellGlassIcon size={32} shadow />
  <BellFillIcon size={20} aria-label="Notifications" />
</nav>
```

Any svg attribute passes through. Icons without an `aria-label` are hidden from screen readers. Each icon and look is also its own file, which keeps imports minimal: outline is `bell`, other looks add the look name.

```svelte
<script>
  import Bell from "@thesvg/ui-svelte/bell";
  import BellGlass from "@thesvg/ui-svelte/bell-glass";
</script>
```


## Motion

Add `animated` to give an icon motion. It works on every look.

```svelte
<SunIcon animated />
<LoaderCircleIcon animated="spin" />
<BellIcon animated="ring" />
```

| `animated` | Motion |
| --- | --- |
| `true` or `"draw"` | Pops in with a spring and draws the strokes one after another, once |
| `"pop"` | The spring only, once |
| `"bounce"` | A short hop, once |
| `"ring"` | A swing from the top, once. Made for a bell |
| `"spin"` | Turns forever. Made for loaders |
| `"pulse"` | Breathes forever. Made for a heart |

It is plain CSS inside the SVG: no animation library, and it stands still for people who prefer reduced motion. Import only the icons you use, for example `import Bell from "@thesvg/ui-svelte/bell"`. The motion code is one small helper (about 1.6 KB gzipped) shared by every icon, and an icon you never animate carries no motion CSS.

## Looks

Every icon ships in all seven looks. Outline is the plain name, every other look adds its name to the export.

| Look | Export | What it is |
| --- | --- | --- |
| Outline | `BellIcon` | Clean stroke, the default |
| Glass | `BellGlassIcon` | Frosted pane that thins towards the lower right |
| Duotone | `BellDuotoneIcon` | Stroke over a soft back layer |
| Offset | `BellOffsetIcon` | Back layer shifted for a layered feel |
| Fill | `BellFillIcon` | Solid silhouette for active states |
| Glass outline | `BellGlassOutlineIcon` | Crisp outline, translucent pane, thin highlight |
| Depth | `BellDepthIcon` | Extruded, for hero spots |

Preview every icon in every look, change weight and corners live, and copy the code at [thesvg.org/ui](https://thesvg.org/ui).

## Lift shadow

Add `shadow` to lift any look off the page with a soft shadow that follows the icon color: `shadow` for the default strength, or a number from 0 to 1 for the opacity.

```svelte
<BellGlassIcon size={48} shadow />
<BellFillIcon size={48} shadow={0.5} />
```


## Icon sets

| Set | Icons | Covers |
| --- | --- | --- |
| Launch | 121 | The most used interface icons: arrows, status, files, search, settings |
| Wave 2 | 171 | The next most used icons: charts, devices, layout, nature, tools |
| Wave 3 | 495 | Space, robotics, agents, infrastructure and interface staples |
| Wave 4 | 265 | Interface patterns, developer workflow, cloud, data and agents |
| Wave 5 | 48 | Text editing, AI input, health, travel, commerce, finance and delivery |
| Social | 56 | Network marks and social interactions |
| Agents | 40 | Agent runs, tools, memory, guardrails and evals |
| Space and robotics | 40 | Telemetry, orbit, actuators and sensors |
| Robot bench | 6 | Servos, driver boards, dev boards and signals |
| Theme | 1 | The system icon, next to sun and moon, with motion |

Search by name or tag at [thesvg.org/ui](https://thesvg.org/ui). Missing an icon? [Submit one](https://thesvg.org/submit).

## Related packages

- [@thesvg/ui](https://www.npmjs.com/package/@thesvg/ui): raw SVG files and a JSON manifest for every look
- [@thesvg/ui-react](https://www.npmjs.com/package/@thesvg/ui-react), [@thesvg/ui-vue](https://www.npmjs.com/package/@thesvg/ui-vue), [@thesvg/ui-svelte](https://www.npmjs.com/package/@thesvg/ui-svelte), [@thesvg/ui-react-native](https://www.npmjs.com/package/@thesvg/ui-react-native): components for each framework
- [theSVG brand icons](https://thesvg.org): 8,000+ brand logos and flags as SVG, React, Vue, Svelte, CDN, CLI and MCP
- [Docs](https://thesvg.org/docs), [GitHub](https://github.com/glincker/thesvg), [report an issue](https://github.com/glincker/thesvg/issues)

## License

Icons: [CC BY 4.0](https://github.com/glincker/thesvg/blob/main/licenses/thesvg-ui-icons-license.md) by [GLINR Studios](https://thesvg.org). Free to use, change and share, including commercially, with credit: `Icons by thesvg (https://thesvg.org), CC BY 4.0`. Component code: MIT.
