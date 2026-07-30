---
name: nextjs-runtime-smoke
description: "Verify Next.js app actually runs in browser/runtime, not just build green."
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [nextjs, smoke-test, runtime, browser, deployment, react, webgl]
---

# Next.js Runtime Smoke

Use when a Next.js app builds but the real page still fails in browser or client bundle.

## Core rule

**Build green is not enough.**
For App Router apps, always verify:
- HTML returns 200
- required CSS/JS/font assets return 200
- browser console has no runtime errors
- pageerror is empty
- one visible content marker renders

## Tight loop

Prefer a tiny Playwright smoke script over manual checking.
A good smoke script should:
- navigate to the exact URL
- listen for `console`, `pageerror`, and `requestfailed`
- assert `status === 200`
- assert page title or heading text
- fail on any client runtime error

## Standalone deploy check

If using `.next/standalone`:
1. build
2. copy `.next/static` into `.next/standalone/.next/static`
3. copy `public` into `.next/standalone/public`
4. copy `.next/server/middleware-manifest.json` into `.next/standalone/.next/server/` when present
5. start standalone server with `PORT=... HOSTNAME=0.0.0.0 node .next/standalone/server.js`
6. verify emitted asset URLs from HTML return 200

## Stale bundle / phantom runtime error

If source no longer references a suspect component but the runtime still throws from `.next/server/app/page.js` or old chunks still appear:
- do a clean rebuild: `rm -rf .next && npm run build`
- resync standalone files from the fresh build before booting again
- re-run browser/runtime smoke, not `curl` only
- inspect emitted chunks in `.next/server` and `.next/static/chunks`, not just TSX source

## Smoke script

`scripts/smoke-3032.mjs` is the current minimal Playwright runtime check for the MultiAI landing page.

## Common pitfall

A page can render server HTML while client chunk still throws after hydration.
That shows up only in browser smoke, not in `curl`.

## Support files

- `scripts/smoke-3032.mjs` — current Playwright smoke script template for the MultiAI landing page.

## Minimal verification checklist

- [ ] `curl` home page returns 200
- [ ] `curl` at least one CSS, one JS chunk, one font asset returns 200
- [ ] Playwright smoke passes
- [ ] No `ReactCurrentBatchConfig` / hydration / requestfailed errors in browser
- [ ] If runtime fails, inspect emitted chunk, not only source TSX
