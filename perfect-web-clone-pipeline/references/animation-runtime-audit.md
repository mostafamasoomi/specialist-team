# Motion clone animation audit

## Root-cause pattern

A canvas can exist, have a valid WebGL context, and still appear static/empty if the animation loop allocates heavily every frame. In the MultiAI vortex, `DOT_COUNT=2500` combined with per-dot `Float32Array(3)` allocations and `Math.random()` inside `requestAnimationFrame` caused GC/CPU pressure that starved visible rendering.

## Correct pattern

- Allocate scratch vectors once outside the frame loop.
- Seed per-particle `t`, lane, and phase arrays once during initialization.
- Reuse those values every frame; animate only offsets/time.
- Update `BufferAttribute.needsUpdate` and render after transforms.
- Keep `ResizeObserver`, `IntersectionObserver`, and RAF cleanup in the effect teardown.

## Audit gates

1. Build succeeds with type checking.
2. Production server returns HTTP 200.
3. Canvas CSS and intrinsic buffer sizes are non-default.
4. WebGL context exists and shader/program creation has no errors.
5. Render output is non-empty after the entrance period.
6. At least one animation-specific signal changes over time (pixel sample, camera matrix, particle matrix, or frame counter).
7. Scroll/pointer mapping changes the effect where the reference does.

`naturalWidth=0` on static SVGs in Browserbase is not enough to call an SVG broken; verify HTTP status and visual rendering separately.