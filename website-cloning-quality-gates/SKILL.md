---
name: website-cloning-quality-gates
description: Evidence-first workflow for pixel-perfect, animation-heavy website clones in existing applications, including asset extraction, browser baselines, interaction verification, and independent judge loops. Use when the user says "pixel-perfect clone", "exactly like [target]", or "not a clone" on an existing app with a frontend shell to bypass.
tags: [clone, visual-audit, quality-gates, motion-page]
user-invocable: true
---

# Website Cloning Quality Gates

Use this class-level skill when rebuilding a live website into an existing app (Next.js, Astro, etc.) and fidelity matters more than a merely green build.

## Extraction-First Pipeline (Repo Methodology)

When cloning from scratch (no existing app shell), follow this pipeline adapted from [ai-website-cloner-template](https://github.com/JCodesMore/ai-website-cloner-template), [perfect-web-clone-skill](https://github.com/ericshang98/perfect-web-clone-skill):

### Phase 1: Extract (Playwright preferred)
Playwright captures: full DOM tree + computed styles (30+ properties), full-page screenshot, CSS variables, animations, transitions, theme, all assets. Falls back to `browser_console` extraction if Playwright unavailable. Save raw output as JSON for downstream phases.

### Phase 2: Chunk (Three Principles)
Split page into non-overlapping sections for parallel build:
1. **Mutual Exclusivity** — chunks never overlap (bounding-box validated).
2. **Complete Coverage** — all chunks combined cover the entire page (gap detection).
3. **Size Control** — each chunk under 50K tokens; recursive split if larger.

### Phase 3: Spec per chunk
Each chunk gets exact computed CSS values — font-size, padding, color, layout, spacing, border-radius, shadows. NO guessing from screenshots. The spec includes: HTML structure, CSS values, images, bounding box, interaction states.

### Phase 4: Parallel Build
Dispatch subagents (3–5 default) per section with inline specs. Prompt template:
```
Implement [SECTION_NAME]. Pixel-perfect. Use original image URLs. 
Tailwind/inline CSS from spec. Self-contained component. 
Write to: src/components/[SectionName].tsx
```

### Phase 5: Assembly + QA
Merge all sections into main page. Run visual diff vs original. Judge reports Critical/Major/Minor. Critical/Major reopens implementation.

## Workflow

1. **Inspect the live target immediately after navigation.** Record viewport, document height, section topology, canvases, fonts, assets, and exact computed styles. Animation-heavy sites may blank or strip WebGL after hydration — capture first-frame evidence quickly.
2. **Capture local baselines** at 1440×900, 768×900, and 390×844. Record document height, section count, canvas count, image count, console errors, and screenshot paths.
3. **Fix structure first:** section order, missing wrappers, target copy, real asset paths, and responsive topology. Do not polish micro-CSS while the document architecture is materially different.
4. **Download public target assets** into local `public/` paths when the clone is intended for research. Run a browser response/404 check and remove every expected missing-asset error before visual judgment.
5. **Implement every interactive state as behavior**, not decoration. Click each tab/button and verify content changes; test scroll-triggered, hover, accordion, nav, and responsive states.
6. **After each meaningful batch**, run `npx tsc --noEmit`, `npm run build`, and a smoke test that asserts HTTP 200, no page/console errors, and expected DOM/canvas metrics.
7. **Keep a separate judge pass.** The implementer must not self-declare completion. The judge reports Critical/Major/Minor discrepancies with evidence. Any Critical or Major issue reopens the implementation cycle.
8. **Use hard fidelity gates:** a green build does not imply visual parity; materially different document topology, page height, or canvas architecture is a FAIL.
9. **For WebGL/TSL targets**, distinguish interaction-contract parity from render-architecture parity. One manual WebGL pass is not equivalent to a multi-pass Three.js/TSL simulation/render/tonemap pipeline. If proprietary runtime shader source is unavailable, state the fidelity ceiling explicitly rather than claiming pixel-perfect equivalence.

### Section animation: GSAP ScrollTrigger, not just IntersectionObserver

Motion.page uses **GSAP ScrollTrigger** for all scroll-driven interactions — section reveals, parallax, camera scrub, count-up, marquee pause. An `IntersectionObserver` + CSS transition is structurally different and the user will notice the absence immediately.

Install GSAP early (`npm i gsap`) and use these patterns:

- **Scroll-driven hero camera progress** — `gsap.to({}, { scrollTrigger: ... scrub: 1 })` feeding `--scroll-progress` CSS var and canvas `setProgress()`.
- **Section reveal with stagger** — `gsap.from(el, { scrollTrigger: { start: 'top 88%' } }, { y: 42, opacity: 0, duration: 0.8 })` — each section gets its own trigger.
- **Parallax** — `gsap.to(el, { scrollTrigger: { scrub: 1 }, y: (self) => (self.progress - 0.5) * amount * 600 })`.
- **Stats count-up** — `gsap.from(el, { textContent: 0, duration: 1.2, snap: { textContent: 1 }, modifiers: {...} })`.
- **Marquee pause** — `ScrollTrigger.create({ onEnter/onLeave })` toggling `paused` class.

Import pattern:
```tsx
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
```
No `typeof window` guard needed — GSAP registers fine in Next.js 'use client' components.

### Body height matching

Target body height is a hard gate. `padding` alone does NOT expand sections with sparse content — use `min-height: 1400px` (not `vh` — too viewport-dependent) per `.motion-section`. Calculate: 10-12 sections × 1400px + hero (110vh) + stat/cta padding ≈ 18000-20000px. For 18571px reference, 1400px per section + canvas showcase 1800px + padding on stats/cta/footer closed the gap from 64% to 97%.

### Text Spacing Validation

Clone text must not have invisible space deletions (e.g., "completeanimation" instead of "complete animation"). Always compare rendered heading text against reference DOM directly via:

```js
[...document.querySelectorAll('h1,h2,h3')].map(h => ({tag: h.tagName, text: h.textContent.trim()}))
```

If any heading shows merged words that don't appear verbatim in the reference, it's a critical rejection signal.

### Content Hierarchy Validation

All headings must exactly match the reference text content verbatim — including punctuation (commas, periods, em-dashes) and capitalization. Section ordering in the clone must also follow reference order. Wrong content under a correct tag is just as bad as missing content.

Common pitfalls from motion.page clone:
- `"Build animations.No code required."` was wrong — should be `"You point and click. It writes real code."`
- `"Everything the builder does"` was wrong — should be `"Point. Click. Animate."`
- `"Visual Interface"`, `"Code Library"`, `"Shader Tool"` appeared in wrong section
- `"One engine.Three doors."` vs reference comma: `"One engine, three doors"`

Use full extracted heading lists from reference, not partial comparisons.

## Required host identification and rejection reset

Declare the delivery host/port independently from any local preview. If the user specifies a remote target such as S3, the remote container, published port, screenshots, judge, and final smoke test are the deliverable evidence; a local/S1 `HTTP 200` is only a development check and must be labeled non-deliverable. Discover the remote compose file and port mapping over SSH instead of assuming them. Verify container-local HTTP, host-local HTTP, and externally reachable HTTP as separate checks; host-local success does not prove public IP, UFW, cloud firewall, or upstream proxy access.

When the user says the page is not like the reference, acknowledge that the current result is not a clone and restart from fresh source extraction. Do not keep invented sections, guessed layout rhythm, or placeholder compositor canvases merely because they already exist. Rebaseline the original and clone before dispatching more implementation work.

### User rejection = immediate reset, not iteration

When the user explicitly says "this is not a clone" or "it doesn't look like the reference":

1. **STOP** — do not patch, tweak, or iterate on the existing file. The current result is a failed artifact.
2. **Acknowledge** — "You're right, this isn't a clone. Starting over with fresh extraction."
3. **Rebaseline** — re-navigate to the reference URL, re-extract ALL computed styles, fonts, CSS variables, canvas architecture, and exact heading text. Do NOT reuse any previously extracted data — the page may have changed.
4. **Delete invented content** — remove any sections, headings, or assets that were guessed or invented. Only use what was directly observed in the reference DOM.
5. **Extract real CSS** — download the actual CSS files from the reference site's `<link>` tags, not from memory or guesswork. The real CSS classes contain layout logic that cannot be reverse-engineered from screenshots.
6. **Extract real assets** — download actual images, logos, and illustrations from the reference URLs. Do not substitute placeholders.
7. **Verify structure before style** — confirm section order, heading text (verbatim), and DOM topology match before polishing visual details.

This pattern was validated when a user rejected a static HTML clone that used placeholder canvas elements. The fix was to re-extract the real CSS (75KB of actual classes), download all 19 logo SVGs, and rebuild with exact structure from the reference DOM.

- Save large runtime findings under `docs/research/<target>/`.
- Save full-page and viewport screenshots under `docs/design-references/`.
- Keep a progress log with measured metrics and test commands.
- See `references/motion-page-clone-evidence.md` for the reusable evidence loop and observed metrics from a real motion.page clone.
- See `references/motion-page-background-evidence.md` for the extracted Vortex/Water Trail contracts, fallback ceiling, and deploy verification loop.

## Iterative port, judge, and before/after gate

For user-requested progress loops, keep the clone running on the requested bind address and verify it instead of reporting a remembered port:

- `ss -ltnp | grep ':<port>'` must show the actual listener; for network access require `0.0.0.0:<port>`.
- Check the root with `curl` and record the HTTP status before reporting the URL.
- After each implementation batch, save a before/after screenshot pair at identical viewports and a metric snapshot (height, sections, canvases/sizes, images, errors).
- An independent judge must score the result and write `JUDGE-ITERATION-<n>.md`. A matching count is not visual equivalence: compositor layers are not captured shaders.
- Keep iterating until the user's hard threshold (for example, `>=90/100`) is met; below that gate, report FAIL and do not claim completion/deploy.
- If Next dev HMR produces a transient module/runtime error after edits, cleanly restart the server and rerun smoke tests before judging.

## Runtime Server Start Failover (Verified 2026-07-23)

**`node .next/standalone/server.js` can fail silently** — process starts but never binds the port. No stderr, no exit signal. Always try BOTH commands:

```bash
ss -ltnp | grep 3032 && fuser -k 3032/tcp || true
sleep 1
node .next/standalone/server.js -p 3032 &
sleep 3
if ! curl -sf http://127.0.0.1:3032/ >/dev/null; then
  npx next start -p 3032 -H 0.0.0.0 &
fi
sleep 4
curl -sI http://127.0.0.1:3032/ | head -3
```

`npx next start` works on the same build. Don't diagnose — fail over and move on. See `multiai-motion-page-clone/references/runtime-server-start.md`.

## Common Pitfalls

- **"Clone" means extract + build, not record.** When user says "clone this page", do not start recording video. First action: navigate to target, extract DOM/CSS/assets/variables via browser console, then build. Recording is for QA comparison after the clone exists, not the starting point.
- **`wget -r` for bulk asset download.** Instead of downloading each image/CSS/font individually, use `wget --recursive --page-requisites --convert-links --no-parent --span-hosts --domains=TARGET -e robots=off https://TARGET/` to grab all static assets. Saves time and preserves directory structure.
- **"I'll just use 2D canvas, it's close enough"** → Close enough is not a clone. The user pays attention.
- **"The build succeeds so it's done"** → Build success means nothing for visual accuracy.
- **"I can fix the vortex from memory"** → The shader parameters are complex (waist ratio, swirl speed, color ramp, particle count, scroll response). You WILL get them wrong. Capture the original.
- **"Equal canvas count = clone"** → Matching the number of `<canvas>` elements with composer placeholders does not establish WebGL parity. Shader/pass/interaction response matter.
- **"Text/topology is correct so it's basically done"** → It is not. On animation-heavy targets the hero/background effects ARE the product; a user who says "I want those cool animations, not a simple template" is rejecting the whole deliverable even if every heading and section matches verbatim. Never report >70% completion while signature visual effects are stubbed, static-image, or manual-WebGL substitutes for the real thing.
- **Extract exact effect params from the target's compiled JS, don't reverse-engineer from screenshots.** List `script[src]` tags via `browser_console`, filter for animation-sounding bundle names (e.g. `*Vortex*`, `*WaterTrail*`, `*Background*`), then `web_extract` those JS URLs directly — bundlers rarely minify away literal config objects, so exact numeric params (particle counts, colors, camera keyframes, damping factors) come straight out of the source instead of being guessed from what it looks like on screen.
- **"S1 localhost proves S3 deploy"** → A local `HTTP 200` on port 3032 does not prove the S3 container at port 3003 is healthy or serving the right page. Always SSH to the target host and inspect its docker/network state.
- **"Invented sections make it look complete"** → Adding sections that don't exist in the reference makes the clone worse, not better. Only add what was observed in the target.
- **"Text spacing doesn't matter"** → Heading strings like "completeanimation" instead of "complete animation" break fidelity. Validate all cloned text by comparing rendered heading strings against reference via DOM query.
- **"Nav CTA and hero buttons can share one CSS class"** → On real sites, the nav "Get Started" button and hero "Start animating" button almost always have DIFFERENT styling (nav = smaller font ~13px, semi-transparent bg, less padding; hero = larger ~18px, more prominent). Sharing one CSS class (e.g., `motion-btn-primary`) for both positions creates an instant visual mismatch. Create a dedicated class per position. Same for announcement bar pills — they have their own distinct small-font styling. Extract each interactive element's CSS independently by finding it via text content, not class name.
- **"Content hierarchy doesn't matter"** → Wrong heading under the wrong section tag is a structural bug even if the section exists. Compare ALL headings verbatim against reference.
- **"Partial text matches are good enough"** → A single mangled word (e.g., missing comma between "engine" and "three") signals the copy came from memory or incomplete extraction. Use exact extracted text.
- **"Subagent reported fixed, so it's fixed"** → Never relay a delegated fix as done without re-navigating and re-querying the DOM yourself. Subagents self-report; only your own `browser_console` heading/metric extraction is evidence.
- **"Dev server not responding, just restart it"** → Before restarting, check for duplicate `next dev` processes from earlier stale sessions (`ps aux | grep "next dev"`) — a stale process can hold the port and mask why your new server's output looks empty. Kill by pattern (`pgrep -f "next dev"`), not by guessed PID.
- **Deploy flow when target is docker-compose on a remote host**: build locally first (fail fast), then `rsync --delete` the source (excluding `node_modules`/`.next`/`.git`) to the remote path, then SSH in and run `docker compose build <service> && up -d <service>`. Confirm the compose **service name** from the yml — it's often `<project>_frontend` with underscore, not the bare word. Run the remote build in background (`terminal(background=true)` + `process wait`) since multi-stage Docker builds take minutes.
- **Subagent delegation for complex shader/Three.js work has high failure rate.** VortexBackground, WaterTrailBackground, and MeshGradientBackground delegated to 3 parallel subagents: all 3 reported "completed" but produced zero files. Root cause: complex shader files exceed subagent context limits or hit model rate limits (429). Mitigation: for files >200 lines involving WebGL/WebGPU/shader code, implement directly rather than delegating. If delegating, verify file existence (`ls -la` + byte count) and `npx tsc --noEmit` immediately after — never accept a subagent's self-report as truth.
- **Three.js `three/webgpu` and `three/tsl` subpaths have no types in `@types/three`.** Create `types/three-modules.d.ts` with ambient module declarations before writing any TSL/WebGPU component. Without it, `npx tsc --noEmit` fails on every import from these subpaths.
- **TypeScript null narrowing is lost inside nested function declarations.** Even after `if (!x) return` at the top of a `useEffect`, TypeScript re-widens `x` to `T | null` inside nested `function resize()` or `function draw()`. Fix: use non-null assertion at declaration (`const cvs = ref.current!`) instead of `if (!x) return`. This avoids the narrowing loss entirely.
- **CSS `patch` with `replace_all=true` is destructive.** It replaces ALL occurrences of the search string including JSX tags, CSS class names, and unrelated code. For example, replacing `canvas` with `cvs` via `replace_all` broke `<canvas>` elements into `<cvs>` in JSX. Always use targeted `patch` (without `replace_all`) or `terminal sed` with word-boundary anchors.
- **IntersectionObserver-based CSS reveals are not GSAP ScrollTrigger.** If the reference uses scroll-scrub, parallax, camera-flush animations, or per-element staggered reveals, IntersectionObserver + CSS transitions will NOT produce the same effect. The user WILL notice: smooth scroll-linked camera movement, scrub-pinned timelines, and per-character SplitText are not achievable with pure CSS. Install GSAP (`npm i gsap`) early in the workflow, not as a late patch.
- **Next.js `output: 'standalone'` changes the startup command.** When `output: 'standalone'` is set in `next.config.js`, `npx next start` serves stale/incorrect builds with a warning that's never a hard failure. The correct command is `node .next/standalone/server.js -p PORT`. Check `next.config.js` before choosing the startup command. The warning appearing every time but being ignored is a recurring trap.
- **Content rebranding must happen BEFORE visual QA (brand-change clones).** When cloning for a different brand, the agent must rebrand ALL text before checking visual quality. Verifying render quality while the page still says the original brand name wastes turns — the user rejects on content alone. Checkpoint: `grep -ri "ORIGINAL_BRAND" app/page.tsx` must return 0 matches before any visual gate runs.
- **Stale server processes survive `pkill`.** Next.js child processes hold ports after `pkill`. Always: `ss -ltnp | grep PORT` → `kill -9 PID` → verify port free → then start new server.
- **Body height gap from sparse content sections.** CSS `padding` on sections with little text (e.g., a single heading + paragraph) does not expand `document.body.scrollHeight` unless `min-height` forces the section to grow. Reference sites like motion.page have 18000+ px height because sections are spaced generously. Fix: set `min-height: 1400px` per section (not `Nvh` — vh is viewport-relative and breaks on small dev-server browser windows). Target the measured reference height as a hard gate.
- **Canvas stacking/z-order in the hero matters.** The hero has 4 canvases in a specific back-to-front order: mesh gradient (atmospheric back-layer, 2 instances) → vortex (center hero effect) → water trail (front mouse-trail). If z-index or render order is wrong, the atmospheric gradient sits in front of the vortex and the whole hero looks wrong. Implement the back layer first, then stack upward. Verify by checking canvas stacking order in the DOM.

- **Bot detection (Cloudflare) blocks video recording.** Sites with bot protection (motion.page, most e-commerce) may wipe DOM or show blank pages in headless browsers. `page.screenshot()` often times out waiting for fonts. For reference video, use `browser_context.record_video()` or external recording service; accept that reference video may be incomplete/blank due to bot protection.

- **Extract JS bundles for animation parameters, not screenshots.** For Three.js/WebGL effects, the real parameters live in compiled JS bundles (e.g. `*VortexBackground*.js`, `*WaterTrail*.js`). Look for `script[src*="Vortex"]`, `script[src*="WaterTrail"]` and `web_extract` those URLs directly. Bundlers rarely minify away literal config objects (particle counts, colors, camera keyframes, damping factors).

## Skill Overlap Notice

Use `perfect-web-clone-pipeline` for reverse-engineering a new target from scratch (extract → chunk → build → QA). Use this skill when applying the quality loop to an **existing application** with an AppShell, sidebar, layout wrapper, and pre-existing routes that the clone must coexist with.

### Delegated implementation is not evidence

Subagents may report that a fix is complete, but rate limits, partial writes, stale builds, or an unverified runtime can invalidate that claim. Treat delegation output as a lead only. Re-read changed files, run the compiler/build, navigate the actual app, and query rendered DOM plus canvas IDs/counts before reporting completion. If a delegated task fails or produces no artifact, say so and either implement the smallest verified fallback or leave the gap explicitly open.

### Approximation ceilings must be explicit

A 2D canvas fallback can preserve the target's palette, orb motion, and canvas contract, but it is not WebGPU water simulation. A manual particle shader can preserve a vortex-like appearance, but it is not the reference's Three.js path-background renderer. Label these as fallbacks and keep the reference architecture gap visible in the judge report; never upgrade a fallback to "real parity" merely because the canvas count matches.

### Production deploy is a separate gate

After local build and browser verification, deploy only the changed source to the identified remote compose service. Then verify the remote container's health, published port, HTTP status, and at least one production marker from the delivered HTML (for example, a new canvas ID). A local `HTTP 200` is not deploy evidence.


- `references/motion-page-clone-evidence.md` — Evidence loop with extracted metrics and Playwright validation recipe.
- `references/quick-fidelity-clone.md` — Single-file HTML clone pattern (inline CSS, CDN fonts, stdlib server) for rapid visual fidelity checks when a full build pipeline is not needed.
- `references/motion-page-s3-rejection.md` — Lessons from the 42→68 failure loop: host misidentification, placeholder canvas hack, invented sections, text spacing bugs. Includes extracted metrics and S3 verification commands.
- `references/motion-page-background-evidence.md` — Four-canvas architecture, GSAP ScrollTrigger patterns, body height matching formula, Three.js type declarations, and TypeScript pitfalls.
