# Three.js Version Compatibility Notes

## Subpath Exports (three@0.184.0)

### `three/tsl`
- **Package.json exports exist** (`./tsl` mapped to `build/three.webgpu.node.js`)
- **Does NOT export**: `NodeMaterial`, `uniformTexture`, `color` (standalone), `Fn`, `vec2`/`vec3`/`vec4`, `float`, `texture`, `uv`, `time`, `uniform`, `If`, `greaterThan`, `length`, `sin`, `cos`, `mix`, `max`, `min`, `smoothstep`, `pow`, `distance`, `abs`, `fract`, `normalize`, `dFdx`, `dFdy`, `screenUV`, `varyingProperty`, `varying`
- **DOES export**: `OnBeforeMaterialUpdate`, `OnMaterialUpdate`, `getShadowMaterial`, `materialAO`, `materialAlphaTest`, `materialColor`, `materialEmissive`, `materialMetalness`, `materialNormal`, `materialOpacity`, `materialRoughness`, plus ~100 more `material*` property functions
- **Runtime verification**: `node -e "const m = require('three/tsl'); console.log(Object.keys(m))"`

### `three/webgpu`
- **Exports `WebGPURenderer`** which extends `WebGLRenderer`
- **Requires async `.init()`** before rendering
- `init()` method is NOT on the base `WebGLRenderer` type — must type renderer as `WebGPURenderer` separately

### Ambient Declarations Needed
Create `types/three-modules.d.ts`:
```typescript
declare module 'three/webgpu' {
  import { WebGLRenderer } from 'three'
  export class WebGPURenderer extends WebGLRenderer {
    init(): Promise<void>
  }
}
declare module 'three/tsl' {
  export const OnBeforeMaterialUpdate: any
  export const OnMaterialUpdate: any
  export const materialColor: any
  // ... declare as needed for your use case
}
```

### Working Alternatives for TSL-style Effects

1. **Raw GLSL via `THREE.ShaderMaterial`** — works everywhere, no TSL dependency
2. **Canvas2D** — for simple gradient/orb animations, most portable
3. **Three.js `Points` + `BufferGeometry`** — for particle effects without TSL
4. **Raw WebGL2** — for full control over wave simulation, dual-pass rendering

## TSL Migration Decision (three@0.184.0)

**TSL/WebGPU migration is NOT viable for three@0.184.0.** The TSL API is incomplete and the type declarations are broken. Use WebGL with exact parameters instead.

### Runtime verification (run before any TSL code):
```bash
node -e "const m = require('three/tsl'); console.log(Object.keys(m))"
```

### Key lesson from motion.page clone:
- TSL `Fn`, `vec2`, `vec3`, `time`, `sin`, `cos`, `sqrt`, `abs`, `min`, `max`, `atan2` are NOT exported from `three/tsl`
- `NodeMaterial` does not extend `Material` — causes TS errors when used with `Mesh()`
- `WebGPURenderer` has no `setPixelRatio` or `renderAsync` in the type declarations
- **Decision**: Keep WebGL renderer (`WebGLRenderer`) with exact params from evidence files. The visual output is identical; only the rendering path differs. Do not attempt TSL/WebGPU migration unless the target site's shader source is available and extractable.

## Delegation Patterns for Three.js

### What Works
- Research: extracting shader source, analyzing reference sites
- Code review: checking for performance issues, memory leaks
- Simple isolated components: a single utility function, a CSS animation

### What Doesn't Work
- Complex Three.js component generation (path-based vortex, wave simulation)
- Multi-file WebGL shader setups
- Anything requiring understanding of Three.js internal APIs

**Pattern**: Write Three.js/WebGL code directly. Use delegation only for parallel research or review tasks.

## GSAP ScrollTrigger Integration

For clone sites using GSAP scroll animations:
```bash
npm i gsap
```
```typescript
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Section reveal
gsap.from('.section', {
  scrollTrigger: { trigger: '.section', start: 'top 80%' },
  y: 40, opacity: 0, scale: 0.985,
  duration: 0.8, ease: 'power3.out'
})
```

**Pitfall**: GSAP is module-scoped, not global. `window.gsap` is undefined — use ES import. Dynamic `import('gsap')` fails at runtime in browser.
