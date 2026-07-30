---
name: perfect-web-clone-pipeline
description: Use when user asks to clone, replicate, reverse-engineer, or build a pixel-perfect copy of a website or web page. Runs a five-phase pipeline — extract, chunk, foundation, parallel build, QA — grounded in getComputedStyle evidence and source-bundle numeric parameters.
version: 2.0.0
author: Hermes Agent
license: MIT
metadata:
  hermes:
    tags: [clone, website, reverse-engineer, pixel-perfect, extraction, motion-page]
    related_skills: [website-cloning-quality-gates, multiai-motion-page-clone]
---

# Perfect Web Clone Pipeline

Pixel-perfect website/page clone pipeline synthesized from the user's three reference repos:
- https://github.com/JCodesMore/ai-website-cloner-template
- https://github.com/ericshang98/perfect-web-clone-skill
- https://github.com/Mood-Global-Services/How-to-Clone-Website---Claude-Skills

Use this skill whenever the request mentions "clone this site", "rebuild this page", "pixel-perfect", "make it look like", or "copy this website".

## When to Use

- Fresh scaffold or existing Next.js/Vue/React app
- Static landing page or multi-section marketing site
- Animation-heavy pages using GSAP, Three.js, WebGL, canvas
- Brand-change clones (replace original brand with new one)

Do **not** use for: full-stack features, authentication, backend, real-time systems, SEO-by-default, or accessibility audits unless explicitly requested.

## Senior Roles

| Role | Responsibility | Agent Archetype |
|------|--------------|-----------------|
| **Lead (you)** | Plan, direct extraction, dispatch, verify evidence | lead |
| **Extractor** | Browser recon, computed-style dumps, asset inventory | researcher |
| **Architect** | Chunking, tokens, component boundaries, tech decision | system-architect |
| **Builder** | Implements one component with spec inline | coder |
| **QA/Judge** | Independent visual diff and numeric score | reviewer |

Use `delegate_task` for independent workstreams, but **implement complex WebGL/Three.js directly** — subagents frequently report "done" without writing files.

## Hard Rules

1. **No guessed CSS.** Source every value from `getComputedStyle()` or downloaded CSS files.
2. **No invented sections.** Only build what exists in the reference DOM.
3. **Verbatim text.** Headings and CTAs must match the reference character-for-character (including spaces and punctuation).
4. **Verify runtime animation, not just DOM/canvas topology.** A canvas with a WebGL context is insufficient. Confirm buffer dimensions, non-empty render output, animation-frame activity, shader/program status, pointer/scroll response, and cleanup. For Three.js particle systems, preallocate per-frame scratch buffers and keep random seeds stable; per-frame typed-array allocation and `Math.random()` can starve the render loop and make the effect appear static.
5. **Independent judge.** Builder must not self-declare completion.
6. **Build passes.** `npx tsc --noEmit` per component, `npm run build` after assembly.
7. **HTTP 200 before claim.** Verify the running artifact with `curl` and browser DOM query.

## Pipeline

### Phase -1: Static Mirror First (Try Before Building)

**Before any custom component code or Three.js rewrite**, check if the target is already a static/bundled site you can serve directly:

```bash
mkdir -p /root/multiai/motion-clone && cd /root/multiai/motion-clone
wget -q --recursive --page-requisites --convert-links --adjust-extension --no-parent --span-hosts --domains=TARGET --wait=0.2 --random-wait -e robots=off https://TARGET/
du -sh motion-clone/DIRECTORY/
```

If the download succeeds and serves the page via `python3 -m http.server 3099`:
- ✅ This IS the clone — same JS bundles, same fonts, same assets, same animations
- Skip custom rebuild unless the user explicitly wants it embedded into an existing app shell
- Verify runtime by navigating in browser: `browser_navigate http://127.0.0.1:3099/`
- Confirm canvas/animation visibility with `browser_vision`
- Note SPA routing gaps (some subroutes may return 404 without a router fallback)

Only fall back to the full Phase 1–5 pipeline when the user explicitly asks for embedding/rebranding or when the static mirror has unfixable routing issues.

### Phase 0 — Prep

```bash
mkdir -p docs/research/<host>/{components,assets} docs/design-references/<host> public scripts
```

1. Detect project type: fresh scaffold vs existing app with AppShell/AuthProvider.
2. Existing app: plan a bypass route for the landing page and watch for CSS variable/font collisions.
3. Verify baseline build: `npm run build`.

### Phase 1 — Extract (first frame)

Navigate to the target. Capture **before** hydration can wipe DOM/bot detection blanks the page.

| Artifact | How | Saved To |
|----------|-----|----------|
| Full-page screenshot (desktop 1440 + mobile 390) | browser MCP | `docs/design-references/<host>/` |
| Full DOM + ordered heading text | `document.body.innerHTML`, heading query | `docs/research/<host>/dom.json` |
| Computed styles per section | run extraction script on section containers | `docs/research/<host>/styles.json` |
| CSS variables, `@font-face`, stylesheet URLs | `document.styleSheets` flatMap | `docs/research/<host>/tokens.json` |
| Asset manifest (images, videos, SVGs, bg images, favicons) | script scan | `docs/research/<host>/assets-manifest.json` |
| Canvas count/sizes/z-order | DOM query | `docs/research/<host>/canvas.json` |
| Script bundle URLs | `[...document.querySelectorAll('script[src]')]` | `docs/research/<host>/bundles.json` |
| All states | scroll/click/hover sweep | `docs/research/<host>/BEHAVIORS.md` |

For WebGL, hook `WebGLRenderingContext.prototype.shaderSource` immediately after navigation, or call `gl.getAttachedShaders()` on the current program before hydration destroys it.

Download all public assets to `public/` preserving structure.

### Phase 2 — Chunk (Three Principles)

1. **Mutual exclusivity** — chunks never overlap.
2. **Complete coverage** — combined chunks equal the full page.
3. **Size control** — each chunk < 50K tokens; split if exceeded.

Write one spec per chunk: `docs/research/components/<Section>.spec.md`.

Spec template:
- Overview: target file, screenshot path, interaction model
- DOM structure
- Exact computed styles (per element)
- States & behaviors (trigger, before, after, transition)
- Per-state content
- Assets
- Responsive behavior

### Phase 3 — Foundation

Sequential; do yourself (not delegated):
1. Fonts via `next/font/local` or `@font-face` from extracted `@font-face` rules.
2. `globals.css` with extracted color/space tokens and keyframes.
3. SVG icons as React components in `src/components/icons.tsx`.
4. TypeScript types for content structures.
5. Asset download script with batched fetches and error handling.
6. `npm run build` must still pass.

### Phase 4 — Build

Dispatch builders per chunk. Each builder prompt receives:
- Full spec inline (not "see file")
- Screenshot path
- Target file path
- Shared imports to use (`icons.tsx`, `cn()`, shadcn primitives)
- Responsive breakpoints

Rules:
- One builder per focused chunk; split if prompt exceeds ~150 lines.
- Every builder verifies `npx tsc --noEmit`.
- Implement WebGL/Three.js directly for hero/background effects.
- GSAP ScrollTrigger for scroll-driven behavior; do not use IntersectionObserver as a substitute.

### Phase 5 — Assembly + QA

1. Wire sections in `src/app/page.tsx` in reference order.
2. Add page-level scroll/parallax/smooth-scroll wrappers.
3. Run `npm run build`.
4. Serve the artifact:
   ```bash
   ss -ltnp | grep PORT && fuser -k PORT/tcp || true
   # next standalone: node .next/standalone/server.js -p PORT
   # or: npx next start -p PORT -H 0.0.0.0
   curl -sI http://127.0.0.1:PORT/ | head -3
   ```
5. Side-by-side diff vs original at same viewport.
6. Independent judge outputs numeric score and Critical/Major/Minor list.
7. Reopen on Critical/Major. Claim completion only at the requested threshold (default ≥90).

**Same-viewport gate (mandatory):** Never compare reference and clone metrics from different browser sessions/viewports. Capture both at the same explicit viewport (for example 1512×736), then compare body height, section/heading order, canvas CSS size and intrinsic buffer size, H1/nav bounding boxes, font status, and image inventory. A clone is not pixel-accurate when it merely has the right DOM text.

**Runtime-effect gate (mandatory):** A WebGL context or correctly sized canvas is only a topology check. Verify non-zero rendered pixels, animation-frame progression, resize/DPR behavior, pointer/scroll listeners, cleanup on unmount, and compositor z-order. If the browser harness cannot prove pixels or frames, report that as an unverified gate rather than claiming parity.

**Asset gate:** Validate assets using HTTP status plus browser rendering. SVG `naturalWidth === 0` can be a headless-browser false positive; do not replace valid SVGs based on that alone. Check response bytes/content-type and provide a fallback only when the browser renders a blank/broken asset.

**Server gate:** After every rebuild, kill the exact listener PID from `ss -ltnp`, verify the port is free, start exactly one production server, then re-check HTTP 200 and asset routes. Standalone Next output requires syncing `.next/static` and `public/`; if standalone/RSC hydration is not verified, use `npx next start -p PORT -H 0.0.0.0` and state the limitation.

## Reference Values: motion.page Hero
## Reference Values: motion.page Hero

Verified extraction baseline for Three.js vortex clones:
- Strands: 80 × 400 segments
- Dots: 2500 instanced
- Racers: 5, tail length 18
- Colors: strand `#349fe9`, dots `#fff`, racer `#e956e7`, connection `#24bdbe`
- Shape: approachR 15, waistR 0.5, crownR 5, maxY 10, totalRotations 5
- Camera: FOV 67
- Scroll: `scrollFlowScale = 3π`
- Clear color: `0x001048`
- Use `three@0.184.0` with `WebGLRenderer` only; do **not** import from `three/webgpu` or `three/tsl` in this version.

### Common Pitfalls

- **"I want a clone, not a recording."** When the user says "clone this site", default to extraction + build — not recording video evidence. The clone pipeline is: extract DOM/CSS/assets, chunk, implement, QA. Recording is for post-clone QA verification, not the first action. If the user rejects a clone attempt and points at the reference, your first action is browser console extraction of fresh data + asking "clone from scratch?" — not initiating a screen recording.
- **"Record video" vs "clone site" are opposite intents.** When user says "ویدئو بگیر" (take video) or "ضبط کن" (record), do NOT start the clone pipeline — they want captured reference media. When user says "کلون کن" (clone), "بازسازی کن" (rebuild), or "همینو بساز" (make this), do NOT record — start browser extraction. Do not assume a video file is missing; ask "آیا میخوای ویدئو ضبط کنم یا از سایت کلون بسازم؟" if ambiguous. A user pointing at the live site saying "like this" means use the site as source, not that they attached a video.
- **`wget -r` can replace manual asset-by-asset download in Phase 1.** Instead of downloading each image/CSS/font individually, one pass of `wget --recursive --page-requisites --convert-links --no-parent --span-hosts --domains=TARGET -e robots=off https://TARGET/` captures all static assets at once. Works for SSG/Astro/static sites; Next.js/SPA routes may produce `.html` files for query-param pages. Verify the index.html is the main page, not a redirect/landing.
- **Cloudflare/bot detection** wipes DOM after hydration — extract in first frame. Playwright headless `Page.screenshot` may timeout (font wait) even after `domcontentloaded`; use `record_video` on BrowserContext or Browserbase for recording, and accept that video of a Cloudflare-gated site may be blank.
- **Equal canvas count ≠ shader parity.** Verify render behavior, dimensions, buffer sizes, and interaction response.
- **Shared button class** breaks nav vs hero CTAs. Extract each button position independently.
- **Body height gaps.** Sparse sections need `min-height: 1400px` in px (not vh) to match reference scroll height.
- **Canvas overlays steal z-index** unless content wrapper has `position: relative; z-index: 1`.
- **`output: 'standalone'`** in next.config.js: standalone dir does NOT include `.next/static` (CSS/JS) or `public/` (images). Must copy manually: `cp -r .next/static .next/standalone/.next/static && cp -r public .next/standalone/public`. OR prefer `npx next start -p PORT` which serves from full `.next` dir automatically (handles assets + RSC streaming).
- **Stale server holds port.** Kill by PID from `ss -ltnp`, verify free, then start. NEVER use broad kill patterns like `pkill -f next-server` or `pkill -9 -f "node"` without first listing the matching PIDs and confirming they're yours — these match multiple processes (e.g., old Next dev + new standalone server, or unrelated node instances) and will kill production services on the host. Always: `ps aux | grep "<pattern>"` → manually select target PID(s) → `kill -9 <specific_pid>` → verify port free → start fresh. If you need to kill everything on a port, use `fuser -k <port>/tcp` instead of process-name greps.
- **Brand-change clones:** rebrand all text before visual QA. `grep -ri "ORIGINAL_BRAND" app/page.tsx` must return 0.
- **Subagent WebGL claims need verification.** Always `ls` + `wc -c` + `npx tsc --noEmit` after delegation.
- **SVG naturalWidth=0 false positive.** SVGs without explicit width/height report `naturalWidth=0` in headless browsers but render fine. Broken-image checks (`!complete || naturalWidth===0`) must exclude `.svg` files.
- **Per-frame allocation kills WebGL animation in headless.** `new Float32Array(N)` + `Math.random()` inside `requestAnimationFrame` creates GC pressure that makes the canvas appear static. Preallocate typed arrays and seed particle state once. A canvas with a valid WebGL context and correct buffer dimensions is NOT evidence of visible animation — you must verify liveness (pixel delta, frame timestamp advance, or recorded video).

### Animation Evidence Gate (Mandatory)

A clone is not complete when the DOM and CSS match while the hero is static. For animation-heavy references, capture and compare time-based evidence before claiming parity:

1. Record the reference and clone at the same viewport, DPR, and frame rate for 5–10 seconds. Prefer Playwright/Chromium screenshots plus `ffmpeg` over a single screenshot.
2. Inspect the reference's actual runtime topology first: canvas count, intrinsic buffer sizes, animation script URLs, `requestAnimationFrame`, resize/DPR handling, pointer listeners, scroll mapping, and cleanup.
3. Reproduce the effect model, not a generic substitute. For motion.page's hero this means an hourglass/funnel vortex: 80 strands × 400 segments, 2500 particles, 5 racer trails, low-contrast cyan/blue/teal/magenta palette, lower mesh/water basin, and scroll-driven camera flow.
4. Reject any implementation that allocates per-particle arrays or calls `Math.random()` inside the render loop. Preallocate typed arrays and seed particle state once.
animation_liveness: Verify animation liveness with at least one objective signal: frame pixel delta across two captures, advancing animation timestamp, non-zero canvas pixel sample, or recorded video with visible frame changes. **Do NOT claim animation parity based on a WebGL context + correct buffer dimensions + a memory-retry fix alone.** After fixing per-frame allocation, check the page in a real browser session. A canvas that was starved for frames by GC will still render its initial state — a memory fix does not retroactively animate it.
animation_recording: When user asks for video evidence 3+ times, STOP explaining why it's hard and START recording. Do stall once: "Will record now." Then execute. Pre-record clone too, for comparison. Handle font-load timeout silently: `page.set_viewport_size`, `page.goto(wait_until='domcontentloaded')`, `page.evaluate('document.fonts.ready')`, then `page.screenshot(timeout=5000)`. If fonts fail to load, fall back to immediate screenshot without font wait.
6. Keep the video as QA evidence, not as a replacement for interactive animation. Replacing a live effect with an MP4 loses scroll, pointer, resize, and accessibility behavior.
7. If the reference capture is incomplete because bot protection changes the page, state that explicitly and do not claim a reference video was produced.

Support recipes:
- `references/animation-recording-and-runtime-audit.md` — record reference and clone for animation parity checks.
- `references/screen-recording-design-analysis.md` — extract design content (sections, text, layout, motion hints) from a user-supplied screen recording when the model lacks native video/vision ingestion.
- [ ] Spec file exists for every section/component
- [ ] All CSS values trace to `getComputedStyle()` or downloaded CSS
- [ ] Heading text matches reference verbatim (ordered list)
- [ ] All public assets downloaded and reachable (no 404)
- [ ] `npx tsc --noEmit` passes
- [ ] `npm run build` passes
- [ ] Local server responds with HTTP 200
- [ ] Side-by-side screenshots captured at 1440px and 390px
- [ ] Independent judge report written with numeric score
- [ ] Critical/Major issues resolved
- [ ] For brand changes: zero reference to original brand

## References

See `references/` in this skill directory for reusable evidence artifacts.

- `references/motion-page-extraction.md` — design tokens, font discovery, shader captures, asset manifest, RTL notes
- `references/webgl-vortex-param-extraction.md` — exact parameter extraction recipe
- `references/headless-webgl-pitfalls.md` — headless browser limits and fallback strategy
- `references/threejs-compat-notes.md` — version compatibility and type declarations
- `references/judge-evidence.md` — numeric judge report template
- `references/button-css-extraction-template.md` — button/CTA extraction script

### Concise Output Preference

- Prioritize brief, direct responses. Avoid narrative prose unless explicitly requested.
- Use bullet points, explicit commands, and minimal language.
- Honor user directives to stop verbosity or to be terse.
- This note ensures future agents using this skill automatically adapt output to the user's conciseness requirement.
