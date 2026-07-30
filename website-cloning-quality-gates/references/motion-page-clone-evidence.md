# Motion.page Clone Evidence Loop

This session established a reusable evidence pattern for animation-heavy clone work.

## Reference metrics captured
- Reference runtime at one extraction viewport: body height 18571px, 4 canvases sized 1920×803, 300×150, 1920×803, and 1913×658.
- Hero H1: PP Cirka, 75.84px, line-height 83.424px, weight 200, letter-spacing -1.5168px.
- Nav: grid, relative, max-width 1400px, height 49.6562px.

## Local metrics sequence
- Initial local baseline: 7206px, 10 sections, 1 canvas, 77 images.
- After structural/assets iteration: 9823px at 1440×900, 11 sections, 1 canvas, 79 images, then 4 DOM canvas layers after the render-topology iteration.
- Judge scores: 42/100 before the structural iteration; 57/100 after the canvas-count iteration. Both remained FAIL because count/DOM topology did not prove visual or shader equivalence.

## Required loop
1. Start or rebind dev server with the requested host/port.
2. Verify listener and HTTP status.
3. Run Playwright at matching viewports; capture full-page screenshots and metrics.
4. Extract fresh reference metrics with browser tools.
5. Write an independent judge report with before/after comparison and score.
6. Fix only the highest-severity discrepancy class; rerun build, typecheck, smoke, and judge.

## Important lesson
Adding compositor canvases can satisfy a DOM topology check but must be scored as a known approximation unless the reference shader/render architecture is actually captured and reproduced. Never claim `>=90` based on element counts, successful build, or one screenshot.