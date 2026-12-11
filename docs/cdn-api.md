# CDN, API and mirrors

Serve icons from a CDN or consume the static manifest.

Back to the [README](../README.md).

## CDN

Use any icon directly without installing:

```html
<!-- From thesvg.org -->
<img src="https://thesvg.org/icons/github/default.svg" width="32" height="32" alt="GitHub" />

<!-- From jsDelivr -->
<img src="https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/github/default.svg" width="32" height="32" alt="GitHub" />
```

Use the `path` from `/api/variant-meta.json` to build a URL for other variants. A variant key can differ from its filename, as with `wordmarkDark` and `wordmark-dark.svg`.

## API

thesvg serves pre-built JSON manifests from a CDN. Search, filtering, and pagination happen on the client.

Base URL: `https://thesvg.org`

| Endpoint | Description |
|----------|-------------|
| `GET /api/registry.json` | Full icon manifest (slug, title, aliases, categories, hex, url, variant keys) |
| `GET /api/categories.json` | Category list with counts |
| `GET /api/variant-meta.json` | Variant paths, dimensions and curated artwork types, keyed by slug and variant |
| `GET /icons/{slug}/{filename}.svg` | Raw SVG file (e.g. `/icons/openai/default.svg`) |

```bash
# Fetch the manifest once, filter client-side
curl "https://thesvg.org/api/registry.json" | jq '.icons[] | select(.slug | contains("openai"))'

# Then pull the SVG you want
curl "https://thesvg.org/icons/openai/default.svg"
```

### Mirrors

For high-traffic apps, use jsDelivr (free, GitHub-backed) instead of hitting `thesvg.org` directly:

```
https://cdn.jsdelivr.net/gh/glincker/thesvg@main/src/data/icons.json
https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/{slug}/{filename}.svg
```

`src/data/icons.json` is the source-of-truth manifest (the same data that builds `/api/registry.json`, with full per-icon fields including `license` and `dateAdded`).

You can also clone the repo (~30 MB) and self-host. The codebase is MIT-licensed; individual brand icons remain trademarks of their respective owners (see [LEGAL.md](./LEGAL.md)).

> A gated, token-based API is on the roadmap at `api.thesvg.org` for advanced features (search relevance, usage analytics, webhooks). Until then, the static manifest above is the supported integration path.

## Variant dimensions

`/api/variant-meta.json` reports each variant's root-relative SVG `path` and dimensions (`width`, `height`, `viewBox`, `aspectRatio`), keyed by slug and variant under `icons`. `total` counts icons with metadata. Reviewed variants also have an `artworkType` field.

```bash
curl -s "https://thesvg.org/api/variant-meta.json" | jq '.icons.vercel.wordmark'
# { "width": 262, "height": 52, "viewBox": "0 0 262 52", "aspectRatio": 5.038, "path": "/icons/vercel/wordmark.svg", "artworkType": "combination" }
```

Sizes use viewBox units. `artworkType` can be `symbol` for a standalone brand mark (including a monogram), `wordmark` for a text logo, or `combination` for a symbol paired with text. The field is omitted until the variant is reviewed. A variant's label and canvas proportions are independent of its artwork type.

For a square icon slot, this query returns SVG URLs for reviewed symbols with equal width and height.

```bash
curl -s "https://thesvg.org/api/variant-meta.json" \
  | jq -r '.icons.coinbase[] | select(.artworkType == "symbol" and .width == .height) | "https://thesvg.org" + .path'
```


## Verifying the registry

Official builds publish `/api/registry.json.sig` (base64 Ed25519 over the exact served bytes) and `/api/icons-full.json.sig`. The public key is `/.well-known/thesvg-registry.pub`. Verify with `pnpm exec tsx scripts/verify-registry.ts <registry url|path>` (fetches `<registry>.sig`; pass a third argument for a key path), or with openssl 3:

```bash
base64 -d registry.json.sig > sig.bin
openssl pkeyutl -verify -pubin -inkey thesvg-registry.pub -rawin -in registry.json -sigfile sig.bin
```

Maintainers: `scripts/gen-registry-keys.ts` creates the keypair. `THESVG_REGISTRY_SIGNING_KEY` takes a PEM or base64 PKCS8 private key; `THESVG_CANARY_SECRET` enables copy-detection markers (`scripts/check-canary.ts`).


## Self-hosting

You can also clone the repo (~30 MB) and self-host for your own use. The icon library and tooling are MIT-licensed; the website's design and code fall under the [thesvg Site License](./licenses/thesvg-site-license.md), which allows a public mirror or fork only if the thesvg logo stays visible in the main navigation and links back to thesvg.org. Individual brand icons remain trademarks of their respective owners (see [LEGAL.md](./LEGAL.md)).

> A gated, token-based API is on the roadmap at `api.thesvg.org` for advanced features (search relevance, usage analytics, webhooks). Until then, the static manifest above is the supported integration path.
