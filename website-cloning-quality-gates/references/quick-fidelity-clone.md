# Quick Fidelity Clone — Single-File HTML Check

Use this when you need to **verify that a site CAN be cloned visually** and serve it on a requested port quickly, before committing to a full app restructure. Not for production parity — a fidelity benchmark, not a visual gate.

## When to use

- User asks "clone this page" or "see if this is even possible" with no existing app to target.
- Need to prove the target is cloneable and surface what would fail before investing in a full Next.js/Astro rebuild.
- Quick local preview of a page you extracted earlier from the DOM/CSS bundle.

## Technique

1. **Extract rendered HTML** (DOM snapshot via browser) + **download CSS files** (assets/css/*.css or equivalent) and key assets.
2. **Copy structure into a single `index.html`** with:
   - `<style>` block carrying `:root` CSS variables, base resets, section layouts, button styles, animation effects (compositor layers, glow, conic-gradient borders).
   - Copy text/sections from the reference verbatim; do NOT guess heading strings.
   - Font-face declarations referencing the target's CDN (e.g. `https://motion.page/fonts/...`). If CDN fonts are blocked, fall back to `font-family:'PP Cirka',Georgia,serif`.
3. **Vortex/gradient/scroll-bg effects**: Use inline JS for particle/strand animations on `<canvas>`. This is a **known approximation ceiling** — label it as such. A manual canvas cannot reproduce WebGPU/WebGL shader parity.
4. **Noise overlay, gradients, scrollbars**: These are pure CSS and should match exactly. Extract from the target's compiled CSS where possible.
5. **Logos**: Use plain text labels if SVG logos are not accessible; do not fabricate.
6. **Serve**: Kill any existing process on the target port, then:
   ```bash
   ss -ltnp | grep ':3032'
   # Find PID from ss output, kill it
   fuser -k 3032/tcp 2>/dev/null || true
   sleep 1
   cd /path/to/clone && python3 -m http.server 3032 &
   sleep 2
   curl -s http://localhost:3032/ | head -5  # verify HTML served
   ```
7. **Verify** via `curl` and `ss -ltnp | grep 3032`. Confirm port bound to `0.0.0.0` (not just `127.0.0.1`) for network access.
8. **Screenshot or DOM-check** in browser: confirm h1 text, H2 headings, sections exist, canvas renders (no console errors), and `window.innerHeight` is not collapsed.

## Output

- The resulting URL/viewport is a **rough fidelity check**, not a pixel-perfect gate.
- Report honestly: "Single-file clone on :3032 — all text and sections match, compositor canvas is a fallback (not WebGL/WebGPU parity)."
- Do NOT claim full fidelity. This pattern proves existence and visual intuition, not quality-gate compliance.

## Ceiling

This pattern is **~70% visual fidelity** at best on animation-heavy targets. Missing:
- Real WebGL/WebGPU shaders (e.g. motion.page VortexBackground is a custom Three.js/ShaderMaterial)
- GSAP ScrollTrigger interactions (parallax, pin-scrub, stagger)
- Dynamic asset loading patterns
- Responsive micro-details and computed breakpoints

Upgrade path: move content into framework components (Next.js/Astro), install GSAP, extract shader source from target's compiled JS bundles for each effect layer, and run through the full `website-cloning-quality-gates` loop.

## Pitfalls

- `python3 -m http.server` defaults to `127.0.0.1`. Use `python3 -m http.server 3032 --bind 0.0.0.0` if network access is needed.
- If another process (e.g. a Next.js server) already occupies the port, the stdlib server silently fails. Always check `ss -ltnp | grep :PORT` before and after starting.
- Canvas animations initialized with `canvas.width = canvas.offsetWidth` before the element is in the DOM will get `offsetWidth = 0`. Ensure the canvas is in the DOM before reading dimensions.
