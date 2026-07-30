# Judge Evidence Reference

Reusable evidence pattern from the motion.page clone session.

## Reference metrics captured at 1536×643
- body height: 18571px
- canvas count: 4
- canvas sizes: 1920×803, 300×150, 1920×803, 1913×658
- h1 text: `The complete animation stack.`
- h1: PP Cirka; 75.84px; line-height 83.424px; weight 200; letter-spacing -1.5168px; y=157.171875px
- nav: grid; relative; width/max-width 1400px; height 49.65625px; x=65.5px; y=19.828125px

## Local metric probe shape
Capture, at the same viewport:
- `document.body.scrollHeight`
- `document.querySelectorAll('section').length`
- `document.querySelectorAll('canvas').length`
- canvas classes and intrinsic sizes
- h1/nav computed styles and `getBoundingClientRect()`
- image count
- console/page errors



## Same-viewport audit checklist

Use this checklist for the next run, in order:

- [ ] Capture live reference and clone at the same viewport and save both runtime snapshots.
- [ ] Compare body/document height, ordered heading text, section count, image count, and canvas count.
- [ ] Compare canvas CSS size *and intrinsic buffer size* after hydration; reject default `300×150` buffers.
- [ ] Compare H1, nav, announcement pill, hero CTA, nav CTA, section padding, border radii, colors, and typography via `getComputedStyle()`.
- [ ] Inspect the effect bundle/config for connection graph, pointer/ripple/burst, camera, scroll mapping, DPR/resize, and compositor passes.
- [ ] Verify runtime listeners and unmount cleanup; a WebGL context by itself is only a topology check.
- [ ] Run typecheck, production build, browser smoke, then assign a numeric score with PASS/FAIL gates.
- [ ] Verify the exact build on every delivery target before deployment claims.

For the motion.page vortex, the reference config captured in the July 2026 audit includes:

```text
connectionDist=3, connectionOpacity=0.63, connectionColor=#24bdbe,
triggerRadius=0.25, maxNeighbors=1, burstHold=3, burstShrink=2.2,
burstCooldown=2.5, rippleRadius=2, rippleStrength=0.5
```

These values must be checked explicitly; strand/dot/racer counts and camera values are not sufficient.
