# Motion.page background evidence

## Four-canvas architecture

The hero renders **4 canvas layers** in this stacking order (back→front):

| Layer | Canvas ID | Source | Purpose |
|-------|-----------|--------|---------|
| 1 (back) | `mesh-gradient-canvas` | `MeshGradientBackground variant=0` | Purple-pink atmospheric mesh gradient |
| 2 | `mesh-gradient-canvas` | `MeshGradientBackground variant=1` | Teal-indigo atmospheric mesh gradient |
| 3 | `vortex-canvas` | `VortexBackground` | Path-based Three.js vortex (80 strands, 2500 dots, 5 racers, glow) |
| 4 (front) | `water-trail-canvas` | `WaterTrailBackground` | WebGPU/TSL two-pass water simulation, 6 gradient orbs |

Canvas render targets observed in reference (width × height): `[1536×608, 1684×1664, 1536×608, 1531×527]`

## Extracted runtime contracts

- **`#vortex-canvas`**: Three.js path-background renderer; 80 strands × 400 segments, 2,500 dots, 5 racers, blue strands (`#349fe9`), white dots, magenta racers (`#e956e7`), teal connections (`#24bdbe`), camera keyframes tied to scroll via `scrollFlowScale: Math.PI * 3`.
- **`#water-trail-canvas`**: WebGPU/TSL two-pass water simulation plus composition. Base `rgb(1,3,20)`, six animated gradient orbs (palette `[0.4,0.8,1]`, `[1,0.4,0.6]`, `[0.4,1,0.6]`, `[0.7,0.5,1]`, `[1,0.9,0.3]`, `[0.3,0.6,1]`), global time increment `0.006`, render target scale `0.5`, wave damping `0.005`, decay `0.999`.
- Two additional mesh-gradient canvases (class `_meshGradientCanvas_i17l8_55`) — animated gradient displacement on PlaneGeometry 48×48 subdivisions with custom vertex/fragment shaders.

## Implementation files (as of July 2026)

| File | Purpose | Approach |
|------|---------|----------|
| `components/VortexBackground.tsx` | Path-based Three.js vortex: 80 strands, 2500 dots, 5 racers, camera keyframes, glow | Three.js WebGLRenderer, manual BufferGeometry |
| `components/WaterTrailBackground.tsx` | WebGPU/TSL two-pass water sim with 6 orbs | `three/webgpu` WebGPURenderer, `three/tsl` NodeMaterial |
| `components/MeshGradientBackground.tsx` | Animated mesh gradient displacement (2 instances, `variant={0}` and `variant={1}`) | Three.js ShaderMaterial, PlaneGeometry 48×48, custom vertex/fragment shader with time uniform |
| `types/three-modules.d.ts` | Ambient type declarations for `three/webgpu` and `three/tsl` | `declare module` |
| `app/page.tsx` — `MotionEffects` component | GSAP ScrollTrigger section animations | `import gsap from 'gsap'; import { ScrollTrigger } from 'gsap/ScrollTrigger'; gsap.registerPlugin(ScrollTrigger)` |

## GSAP ScrollTrigger patterns used (motion.page fidelity)

Motion.page uses GSAP ScrollTrigger for all section interactions. The IntersectionObserver-based CSS reveal (opacity/translateY) is NOT equivalent. Real GSAP ScrollTrigger patterns:

- **Hero camera progress**: `gsap.to({}, { scrollTrigger: { trigger: '.motion-hero', start: 'top top', end: 'bottom top', scrub: 1, onUpdate } })` — drives `--scroll-progress` CSS var and `window.motionVortex.setProgress(p)`
- **Section reveal**: `gsap.from(el, { scrollTrigger: { trigger: el, start: 'top 88%' }, y: 42, opacity: 0, scale: 0.985, duration: 0.8, ease: 'power2.out' })`
- **Parallax**: `gsap.to(el, { scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 1 }, y: (self) => (self.progress - 0.5) * amount * 600 })`
- **Engine door stagger**: per-element `gsap.from` with `delay: i * 0.1` on doors inside same ScrollTrigger
- **Stats count-up**: `gsap.from(el, { textContent: 0, duration: 1.2, snap: { textContent: 1 }, modifiers: { textContent: v => ... } })`
- **Marquee pause**: `ScrollTrigger.create({ trigger: '.motion-marquee', onEnter/onLeave toggle class 'paused' })`

## Body height matching

Reference `document.body.scrollHeight` = **18571px** at 1440px viewport. Clone reached **18027px** (96.9%) using:

```css
.motion-section { min-height: 1400px; padding: clamp(10rem, 18vw, 18rem) 1.5rem; }
.motion-hero { min-height: 110vh; height: 110vh; }
.motion-canvas-showcase { min-height: 1800px; }
.motion-stats { padding: 8rem 2rem; }
.motion-cta { padding: 10rem 2rem; }
```

Key insight: `padding` alone does NOT expand body height when sections have minimal content. Use `min-height: Npx` (not `min-height: Nvh` on small viewports — `vh` is viewport-relative, `px` is stable) to guarantee each section contributes to the total.

## Correct evidence language

- A canvas-count increase is a structural improvement only.
- A 2D six-orb implementation is a browser-compatible fallback for the water-trail visual contract, not WebGPU parity.
- A raw WebGL particle implementation is not equivalent to the reference path-background/TSL pipeline.
- Report both the achieved behavior and the remaining architecture gap.
- "4 canvases" does NOT mean shader-parity with the reference — the Vortex path geometry, WaterTrail two-pass wave sim, and mesh gradient displacement are individual shader programs, not canvas elements.

## Verification loop

1. Inspect `script[src]` URLs on the live target.
2. Extract animation bundles directly with `web_extract`.
3. Record literal parameters before coding.
4. Implement the smallest fallback only when the full renderer is blocked.
5. Run `npx tsc --noEmit` and `npm run build`.
6. Browser-query canvas IDs/counts and rendered headings.
7. Deploy through the known remote compose service.
8. Verify remote health, HTTP 200, and a production HTML marker.

## Three.js r184 type declarations

When using `three/webgpu` or `three/tsl` subpaths, `@types/three` v0.184+ does NOT export subpath modules. Create `types/three-modules.d.ts`:

```ts
declare module 'three/webgpu' {
  import { WebGLRenderer } from 'three'
  export class WebGPURenderer extends WebGLRenderer {
    init(): Promise<void>
  }
}
declare module 'three/tsl' {
  export function Fn(args: any): any
  export function vec2(...args: any[]): any
  // ... all used exports
  export class NodeMaterial { fragmentNode: any; vertexNode: any; needsUpdate: boolean; dispose(): void }
}
```

Without this file, `npx tsc --noEmit` fails with `TS7016` (implicit any on module imports).

## TypeScript pitfalls in Three.js useEffect components

- **Null narrowing lost in nested scope**: `if (!canvas) return` at top of `useEffect` does NOT protect inside nested `function resize()` / `function draw()` — TypeScript re-widens to `T | null`. Fix: `const cvs = canvasRef.current!` (non-null assertion at declaration).
- **`patch` with `replace_all=true` is destructive**: Replacing `canvas` → `cvs` also rewrites `<canvas>` JSX elements into `<cvs>`. Use targeted single-match `patch` or `sed` with word boundaries.
