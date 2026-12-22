---
"@thesvg/cli": patch
"@thesvg/mcp-server": patch
---

Serve brand SVGs and UI data from the npm packages on jsDelivr (`@thesvg/static`, `@thesvg/flags`, `@thesvg/ui`) instead of the git repo, which jsDelivr rejects once a release passes its 50 MB limit.
