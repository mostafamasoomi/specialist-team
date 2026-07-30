# JS Bundle Extraction for Animation Parameters

## Problem
Canvas count/sizes ≠ shader parity. For Three.js/WebGL effects, real parameters live in compiled JS bundles, not in screenshots.

## Solution Pattern

1. **Find animation bundles** after navigation:
   ```js
   [...document.querySelectorAll('script[src]')].map(s => s.src)
     .filter(url => /Vortex|WaterTrail|Background/i.test(url))
   ```

2. **Extract bundle content** via `web_extract`:
   ```
   web_extract(["https://motion.page/_astro/VortexBackground.*.js"])
   ```

3. **Locate config objects** in minified code:
   - Bundlers rarely minify literal config objects
   - Look for patterns: `strandCount:80`, `dotCount:2500`, `cameraFov:67`
   - CSS variables: `--scroll-progress`, `--vortex-color`

## Example: motion.page VortexBackground Parameters

```js
{
  shape: {
    approachR: 15, waistR: 0.5, crownR: 5, maxY: 10, totalRotations: 5, waistPosition: 0.5
  },
  cameraKeyframes: [
    {p: 0, pos: [3.4, 4.4, 10], look: [0, 5, 0]},
    {p: 0.3, pos: [3, 13, 6], look: [0, 2, 0]},
    {p: 0.6, pos: [0.15, 15, 0.15], look: [0, 0, 0]},
    {p: 1, pos: [0.15, 0, 0.15], look: [0, -22, 0]}
  ],
  scrollFlowScale: Math.PI * 3,
  config: {
    strandCount: 80, strandSegments: 400, strandBrightness: 0.5,
    strandOpacity: 0.5, strandColor: '#349fe9', uniformStrands: true,
    wobbleAmount: 0.008, dotCount: 2500, dotSize: 0.01,
    dotBrightness: 1, dotEmissive: 2.1, dotColor: '#ffffff',
    racerCount: 5, racerSpeed: 0.03, racerBrightness: 0.8,
    racerCooldown: 5, racerTailLength: 18, racerColor: '#e956e7',
    connectionDist: 3, connectionOpacity: 0.63, connectionColor: '#24bdbe',
    triggerRadius: 0.25, maxNeighbors: 1, burstHold: 3,
    burstShrink: 2.2, burstCooldown: 2.5, rippleRadius: 2,
    rippleStrength: 0.5, flowSpeed: 0.035, glowIntensity: 0.2,
    glowScale: 5, glowColor: '#ffffff', glowPosition: 0.5,
    cameraFov: 67, cameraPosition: [3.4, 4.4, 10], cameraLookAt: [0, 5, 0]
  }
}
```

## Common Pitfalls

- **Static canvas**: If you only set up the canvas and config but don't implement the actual particle simulation, the canvas will be blank or static
- **Per-frame allocation**: `new Float32Array(N)` + `Math.random()` inside `requestAnimationFrame` causes GC pressure that makes animation appear static
- **Fixed seed**: For reproducible demos, seed particle state once at init, not each frame
- **Bot detection**: Cloudflare/bot protection may blank the page in headless browsers; record video or accept incomplete reference capture