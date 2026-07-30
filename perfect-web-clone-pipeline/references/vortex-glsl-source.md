# Vortex WebGL Source — Exact Implementation from motion.page

User-supplied source files (2026-07-23) containing the real vortex implementation.
These files were in a zip sent alongside the clone task. Use these parameters for any
motion.page clone or similar vortex particle effect.

## Key Parameters (from vortex.js)

| Parameter | Value |
|-----------|-------|
| PARTICLE_DESKTOP | 52000 |
| PARTICLE_MOBILE | 22000 |
| MAX_RADIUS | 9.0 |
| HALF_HEIGHT | 7.0 |
| Camera FOV | 46 |
| Camera position | (0, 0.4, 17.5) |
| Camera lookAt | (0, 0, 0) |
| uSpin | 0.62 |
| uMotion | 1.0 (0.0 for reduced motion) |
| uOpacity | Fade from 0 → 1 at rate dt * 0.55 |
| uColorCore | #8fd6ff (light blue) |
| uColorRim | #2a4b7c (dark blue) |
| Blend mode | THREE.AdditiveBlending |
| Particle distribution | Math.pow(Math.random(), 0.6) * MAX_RADIUS (concentrated toward axis) |
| Size range | 0.75 + Math.random() * 1.55 |
| Group rotation.z | 0.12 |
| Cursor parallax | MAX_TILT = 6° (degToRad), lerp at 0.04 |
| Renderer | WebGLRenderer, alpha: true, antialias: false, powerPreference: high-performance |
| Pixel ratio | Math.min(devicePixelRatio, 2) |

## Vertex Shader (vortex.vert.glsl)

```glsl
precision highp float;

attribute float aRadius;
attribute float aAngle;
attribute float aHeight;
attribute float aSeed;
attribute float aSize;

uniform float uTime;
uniform float uPixelRatio;
uniform float uSpin;
uniform float uMotion;

varying float vRadiusNorm;
varying float vHeightNorm;
varying float vAlpha;

// cheap 3d value-noise
vec3 hash3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)),
           dot(p, vec3(269.5, 183.3, 246.1)),
           dot(p, vec3(113.5, 271.9, 124.6)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(dot(hash3(i + vec3(0.0, 0.0, 0.0)), f - vec3(0.0, 0.0, 0.0)),
            dot(hash3(i + vec3(1.0, 0.0, 0.0)), f - vec3(1.0, 0.0, 0.0)), u.x),
        mix(dot(hash3(i + vec3(0.0, 1.0, 0.0)), f - vec3(0.0, 1.0, 0.0)),
            dot(hash3(i + vec3(1.0, 1.0, 0.0)), f - vec3(1.0, 1.0, 0.0)), u.x), u.y),
    mix(mix(dot(hash3(i + vec3(0.0, 0.0, 1.0)), f - vec3(0.0, 0.0, 1.0)),
            dot(hash3(i + vec3(1.0, 0.0, 1.0)), f - vec3(1.0, 0.0, 1.0)), u.x),
        mix(dot(hash3(i + vec3(0.0, 1.0, 1.0)), f - vec3(0.0, 1.0, 1.0)),
            dot(hash3(i + vec3(1.0, 1.0, 1.0)), f - vec3(1.0, 1.0, 1.0)), u.x), u.y),
    u.z);
}

void main() {
  float maxR = 9.0;
  float halfH = 7.0;

  vRadiusNorm = clamp(aRadius / maxR, 0.0, 1.0);

  // --- differential angular velocity: core spins faster than rim ---
  float omega = uSpin / (aRadius + 0.55);
  float angle = aAngle + omega * uTime * uMotion;

  // --- vertical drift, recycled so the column never empties ---
  float drift = 0.42 * uMotion;
  float h = aHeight + uTime * drift + aSeed * 14.0;
  h = mod(h + halfH, halfH * 2.0) - halfH;
  vHeightNorm = clamp((h + halfH) / (halfH * 2.0), 0.0, 1.0);

  // conical taper: the column narrows toward the top
  float taper = mix(1.0, 0.42, smoothstep(-halfH, halfH, h));
  float r = aRadius * taper;

  vec3 pos = vec3(cos(angle) * r, h, sin(angle) * r);

  // --- low-frequency noise displacement ---
  float nScale = 0.22;
  vec3 np = pos * nScale + vec3(0.0, uTime * 0.06, aSeed * 3.0);
  vec3 disp = vec3(noise(np), noise(np + 19.7), noise(np + 41.3));
  pos += disp * (0.85 + vRadiusNorm * 1.35) * uMotion;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);

  // fade at the extremes of the column and out at the rim
  float edgeFade = smoothstep(0.0, 0.16, vHeightNorm) * (1.0 - smoothstep(0.74, 1.0, vHeightNorm));
  vAlpha = edgeFade * mix(1.0, 0.28, vRadiusNorm);

  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = aSize * uPixelRatio * (34.0 / -mvPosition.z) * mix(1.15, 0.7, vRadiusNorm);
}
```

## Fragment Shader (vortex.frag.glsl)

```glsl
precision highp float;

uniform vec3 uColorCore;
uniform vec3 uColorRim;
uniform float uOpacity;

varying float vRadiusNorm;
varying float vHeightNorm;
varying float vAlpha;

void main() {
  float dist = length(gl_PointCoord - vec2(0.5));
  float mask = 1.0 - smoothstep(0.4, 0.5, dist);
  if (mask <= 0.001) discard;

  // two-tone only: a subtle shift along the axis, never a rainbow
  float mixAmt = clamp(vHeightNorm * 0.7 + vRadiusNorm * 0.3, 0.0, 1.0);
  vec3 color = mix(uColorCore, uColorRim, mixAmt);

  // tiny hot centre so dense areas read as light, not paint
  color += vec3(0.16) * (1.0 - smoothstep(0.0, 0.22, dist)) * (1.0 - vRadiusNorm);

  gl_FragColor = vec4(color, mask * vAlpha * uOpacity);
}
```

## CSS from source (main.css)

```css
:root {
  --bg:        #050507;
  --bg-lift:   #0a0a0f;
  --surface:   rgba(255, 255, 255, 0.03);
  --border:    rgba(255, 255, 255, 0.08);
  --text:      #f4f4f5;
  --muted:     rgba(244, 244, 245, 0.5);
  --faint:     rgba(244, 244, 245, 0.28);
  --accent:    #8fd6ff;
  --accent-deep: #2a4b7c;
  --fa: 'Vazirmatn', system-ui, sans-serif;
  --en: 'Inter', system-ui, sans-serif;
  --ease: cubic-bezier(0.16, 1, 0.3, 1);
  --dur: 0.55s;
  --gutter: clamp(1.25rem, 5vw, 5.5rem);
  --maxw: 1320px;
}
```

Hero vignette (exact from source):
```css
.hero::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    radial-gradient(ellipse 62% 54% at 50% 50%, rgba(5, 5, 7, 0.88) 0%, rgba(5, 5, 7, 0.55) 42%, rgba(5, 5, 7, 0) 78%),
    linear-gradient(to bottom, rgba(5, 5, 7, 0.5) 0%, rgba(5, 5, 7, 0) 22%, rgba(5, 5, 7, 0) 74%, var(--bg) 100%);
}
```

## Physics (Matter.js) from source (physics.js)

| Parameter | Value |
|-----------|-------|
| engine.gravity.y | 0.6 |
| engine.positionIterations | 8 |
| engine.velocityIterations | 8 |
| restitution | 0.34 |
| friction | 0.22 |
| frictionAir | 0.016 |
| density | 0.0016 |
| chamfer.radius | 18 |
| MAX_SPEED | 22 |
| PROXIMITY | 120 |
| ScrollTrigger pin | start: 'top top', end: '+=180%', scrub: 1.1 |
| Freeze threshold | progress >= 0.95 |
| Grid snap lerp | 0.02 + Math.pow(t, 2.1) * 0.36 |
| Cursor impulse scale | Math.min(speed, 60) * 0.0000024 |
| Columns (mobile) | 2 (width < 720) |
| Columns (desktop) | 3 |
| RTL grid fill | Right-to-left (e.slot.x = width - ...) |

## Notes for Next.js Integration

- **Inline GLSL as const strings** — no fetch needed, avoids CORS issues in standalone mode
- **Dynamic import Three.js** — `const THREE = await import('three')` inside useEffect, avoids SSR issues
- **Canvas must be client-only** — `'use client'` directive required
- **Reduced motion** — set uMotion=0, uOpacity=0.72, skip animation loop
- **IntersectionObserver** — pause RAF when offscreen, resume on scroll back
- **physics.js uses window.Matter** — load Matter.js via script tag or dynamic import, access via `(window as any).Matter`
