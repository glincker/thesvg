# @thesvg/ui-react-native

<p align="center">
  <a href="https://github.com/glincker/thesvg">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/glincker/thesvg/main/public/og-image.png" />
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/glincker/thesvg/main/public/og-image-light.png" />
      <img src="https://raw.githubusercontent.com/glincker/thesvg/main/public/og-image-light.png" alt="theSVG - 8,000+ Brand SVG Icons" width="700" />
    </picture>
  </a>
</p>

[![npm](https://img.shields.io/npm/v/@thesvg/ui-react-native?color=F97316&label=npm)](https://www.npmjs.com/package/@thesvg/ui-react-native)
[![downloads](https://img.shields.io/npm/dm/@thesvg/ui-react-native?color=F97316&label=downloads)](https://www.npmjs.com/package/@thesvg/ui-react-native)
[![license](https://img.shields.io/npm/l/@thesvg/ui-react-native?color=F97316)](https://github.com/glincker/thesvg/blob/main/LICENSE)

React Native components for the theSVG UI icons: 1,243 own icons in seven looks (outline, glass, duotone, offset, fill, glass outline, depth), typed and tree-shakeable, drawn with `react-native-svg`.

Part of [thesvg.org/ui](https://thesvg.org/ui), the open UI icon set for iOS and Android apps built with React Native and Expo.

## Features

- 1,243 own UI icons in ten sets (core interface, waves 2 to 5, AI agents, space and robotics, robot bench, social, theme), more every release
- Seven looks for every icon, so one drawing serves outline, glass, duotone, offset, fill, glass outline and depth designs
- `currentColor` everywhere: icons follow your text color and work in light and dark themes with no extra files
- Tree-shakeable, one file per icon, typed
- Free for personal and commercial use under CC BY 4.0, with credit to thesvg. See the license and the [FAQ](https://thesvg.org/legal#ui-license)

## Install

```sh
npm install @thesvg/ui-react-native
```

```sh
pnpm add @thesvg/ui-react-native
```

```sh
yarn add @thesvg/ui-react-native
```

```sh
bun add @thesvg/ui-react-native
```
React Native 0.72 or later and `react-native-svg` 13 or later are peer dependencies (`npx expo install react-native-svg` in Expo projects).


## Usage

```tsx
import { BellIcon, BellGlassIcon, BellFillIcon } from "@thesvg/ui-react-native";

export function Header() {
  return (
    <>
      <BellIcon size={24} color="#111111" />
      <BellGlassIcon size={32} color="#27272a" />
      <BellFillIcon size={24} color="#f97316" />
    </>
  );
}
```

Pass `color` to set the ink. Unused looks are dropped by your bundler.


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

The lift `shadow` prop is not available in React Native, which has no CSS filters. Use your platform's shadow styles on the wrapping view.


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
