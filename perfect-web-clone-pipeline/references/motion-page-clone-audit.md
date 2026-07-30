# Motion.page Clone Audit Notes

## Evidence baseline

Capture reference and clone at the same explicit viewport. A prior reference capture at 1512×736 reported approximately:

- body height: 19,106px (dynamic; remeasure each run)
- canvas count: 4
- hero vortex buffer: 2268×1104 at DPR 1.5; CSS 1512×736
- water-trail buffer: 3014×1054; CSS 1507×527
- H1: PP Cirka, 75.84px, weight 200, line-height 83.424px, letter-spacing -1.5168px
- nav: max-width 1400px, height 49.65625px, centered
- body background: rgb(1, 3, 20)

## Lessons from the audit

1. Compare same viewport. Browser tools may use different viewport sizes between navigations; otherwise body height, H1 wrapping, and canvas dimensions are invalid comparisons.
2. DOM parity is insufficient. Check CSS bounding boxes, computed styles, intrinsic canvas buffers, rendered pixel samples, animation frames, and z-order.
3. A valid SVG can report `naturalWidth === 0` in headless Chromium. Verify HTTP status, content type, bytes, and screenshot before replacing it.
4. Next standalone output does not include `.next/static` or `public` automatically. Sync them after every build:
   ```bash
   rm -rf .next/standalone/.next/static .next/standalone/public
   cp -r .next/static .next/standalone/.next/static
   cp -r public .next/standalone/public
   ```
5. Kill the exact listener PID from `ss -ltnp`; killing the parent shell or using a broad `pkill` can leave a child `next-server` listening.
6. `next start -p PORT -H 0.0.0.0` is a reliable fallback when standalone RSC hydration is not verified. Do not claim animation parity if the harness proves only SSR and canvas allocation.
7. Do not hide WebGL with an opaque hero overlay. Keep the compositor gradient translucent and verify non-zero rendered pixels.
8. Feature sections must be judged in the screenshot, not only by DOM presence; opacity, absolute positioning, overflow, and failed image paths can make an apparently complete DOM visually empty.

## Minimum audit output

Record: viewport/DPR, body height, ordered headings, section count, image count/broken list, canvas CSS+buffer dimensions, H1/nav rects/styles, font statuses, console errors, and a screenshot. Assign a score and list Critical/Major/Minor gaps before claiming completion.
