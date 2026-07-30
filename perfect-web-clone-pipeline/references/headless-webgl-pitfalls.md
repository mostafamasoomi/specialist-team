# Headless Browser WebGL Blocking — Pitfalls & Workarounds

## Problem

Headless browsers (Browserbase, Puppeteer headless, Playwright headless) may block or corrupt WebGL context creation. Observed in Browserbase specifically:

### Symptom 1: "Canvas has an existing context of a different type"
- Browser pre-initializes a WebGL2 context on canvas elements
- `new THREE.WebGLRenderer({canvas: existingCanvas})` fails because canvas already has a context
- Even creating a **fresh canvas via JS** (`document.createElement('canvas')`) and replacing the DOM element fails — the browser's anti-fingerprinting layers intercept before Three.js can claim the context

### Symptom 2: WebGL context returns null
- `canvas.getContext('webgl')` returns `null` in headless
- `canvas.getContext('webgl2')` may succeed but Three.js `ShaderMaterial` fails with GL error 1280 (GL_INVALID_ENUM)
- The canvas renders as fully transparent — no particles, no visual output

### Symptom 3: Stats/counter animations stuck at 0
- GSAP ScrollTrigger animations that depend on elements being in viewport during scroll don't fire in headless because the page height is different (headless viewport ~577px vs desktop ~900px+)

## Verified Fixes

### 1. Dynamic canvas + try/catch + CSS fallback (PREFERRED)

```js
// Create canvas dynamically (avoids pre-initialized context)
const cvs = document.createElement('canvas');
container.appendChild(cvs);

try {
  const renderer = new THREE.WebGLRenderer({canvas: cvs, antialias: false, alpha: true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  // ... setup scene, animation loop
} catch (e) {
  console.warn('WebGL unavailable, using CSS fallback');
  cvs.remove(); // Clean up failed canvas
  container.classList.add('webgl-fallback');
}
```

```css
/* CSS fallback — animated gradient when WebGL unavailable */
.webgl-fallback {
  background: 
    radial-gradient(ellipse at 30% 50%, rgba(0,180,216,0.15) 0%, transparent 60%),
    radial-gradient(ellipse at 70% 50%, rgba(142,68,173,0.15) 0%, transparent 60%);
  animation: heroPulse 8s ease-in-out infinite alternate;
}
@keyframes heroPulse {
  0% { background-position: 0% 50%; }
  100% { background-position: 100% 50%; }
}
```

### 2. For static HTML pages (no React/Next.js)

Use `<script>` with CDN Three.js r160 (UMD build):
```html
<script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"></script>
```

**WARNING:** Three.js r170+ removed the UMD build (`build/three.min.js`). Use r160 for `<script>` tags. For npm/ESM projects, r184+ works fine.

### 3. Force WebGL2 explicitly

```js
const renderer = new THREE.WebGLRenderer({
  canvas: cvs,
  context: cvs.getContext('webgl2'), // Pre-acquire WebGL2
  antialias: false,
  alpha: true
});
```

## Impact on Clone QA

- **Visual verification in headless is unreliable for WebGL sections.** Accept that WebGL canvases won't render in headless browser screenshots. Verify WebGL via:
  1. DOM structure check (`document.querySelectorAll('canvas').length`)
  2. Canvas dimensions check (`canvas.clientWidth/clientHeight`)
  3. Build success (`npm run build` exit 0)
  4. TypeScript clean (`npx tsc --noEmit`)
  5. Manual verification in real browser (ask user to check URL)
- **GSAP ScrollTrigger may not fire for off-screen elements.** Force-trigger via `ScrollTrigger.refresh()` + manual `gsap.to()` in console to verify animations work.

## History
- Discovered 2026-07-23 while building MultiAI landing page with Three.js vortex particles
- Browserbase headless: `getContext('webgl')` → null, `getContext('webgl2')` → succeeds but GL errors
- Dynamic canvas creation via `document.createElement('canvas')` also failed
- Resolution: try/catch + CSS fallback for headless; real WebGL works in actual browsers
