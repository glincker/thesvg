# The theSVG standard

## Why we built it

theSVG started with a pull request. We tried to add the logo of our own product, [AskVerdict](https://www.askverdict.ai), to an existing open source logo library, and it was declined as outside that project's scope, which is a fair call for a curated set. That made us want a catalog where any real brand, large or small, can be added through a simple review. theSVG now holds over 7,900 icons, sourced from official brand assets and checked before each one is merged.

**A HOME FOR EVERY BRAND.**

## The standard

What every icon in the catalog is held to, and what we want a brand SVG to mean everywhere:

| Principle | What it means in practice |
| --- | --- |
| **Official, unmodified** | Taken from the brand's own kit or site, with a license and a guidelines link on every entry. No redraws. |
| **Complete variants** | `default`, `mono`, `light`, `dark` and `wordmark` under one predictable naming scheme, with the exact file path for each variant listed in the `variants` map of `/api/icons-full.json`. |
| **Truly clean** | A validator runs in CI on every changed file: no scripts, no embedded rasters, no `null` or `NaN` values, mono files really are single color, `viewBox` always present. |
| **Rebrands keep history** | When a brand changes its logo, the new mark becomes current and the old one is kept as a `-legacy` entry, linked both ways. Nothing silently disappears. |
| **Machine readable** | A static manifest, `llms.txt`, an MCP server and stable CDN URLs, so tools and AI assistants can use logos as reliably as people do. |
| **Open to everyone** | MIT code, no accounts, no API keys, no gatekeeping. If a brand is real, it belongs here. |


## Built for designers and developers

<table>
  <tr>
    <td width="50%" valign="top">
      <h4><img src="https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/figma/default.svg" height="20" alt="" /> If you design</h4>
      <ul>
        <li>Drop official logos into Figma as <b>editable vectors</b> with the <a href="https://www.figma.com/community/plugin/1612997159050367763">Figma plugin</a>.</li>
        <li>Pick the right variant for the background: color, mono, light, dark or wordmark.</li>
        <li>No redrawing, no recoloring guesswork. Every mark is the brand's own, with a guidelines link.</li>
        <li>Diagramming? Use the <a href="https://icon-sets.iconify.design/thesvg-color/">Iconify sets</a> in Mermaid, plus draw.io and Excalidraw libraries, and the AWS, Azure and Google Cloud architecture icons.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h4><img src="https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/visual-studio-code/default.svg" height="20" alt="" /> If you build</h4>
      <ul>
        <li>Import one icon and ship one icon: <code>thesvg/github</code> is tree-shakeable and fully typed.</li>
        <li>Use <a href="https://www.npmjs.com/package/@thesvg/react">React</a>, <a href="https://www.npmjs.com/package/@thesvg/vue">Vue</a> or <a href="https://www.npmjs.com/package/@thesvg/svelte">Svelte</a> components, or a plain <code>&lt;img&gt;</code> from the CDN.</li>
        <li>Add icons from the terminal with the <a href="https://www.npmjs.com/package/@thesvg/cli">CLI</a>, or let your AI editor fetch them through the <a href="https://www.npmjs.com/package/@thesvg/mcp-server">MCP server</a>.</li>
        <li>Stable URLs and a static JSON manifest, so you can build on it without keys or sign-ups.</li>
      </ul>
    </td>
  </tr>
</table>

Back to the [README](../README.md).
