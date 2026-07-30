# Motion.page video analysis notes

Session-specific extraction for the `/root/Motionpage-screen.mov` reference.

## Timeline motifs
- Hero: centered serif headline on deep navy/black, tiny nav, small body copy, soft glow CTA.
- Vortex intro: thin glassy funnel becomes radial tunnel/spiral, with concentric rings, magenta particles, and a slow cinematic zoom-in.
- Portal reveal: a browser/product card emerges from the vortex, cream/beige panel with vivid red typography and dark chrome.
- Feature region: modular dark cards, split layouts, code/editor panels, icon grids.
- Cube phase: floating 3D cubes/icons drift, rotate, cluster, and scatter around “plays nice with everything” style copy.
- Final phase: timeline/API/explanation sections settle into cleaner, more developer-facing layouts and a sparse CTA/footer.

## Visual system
- Background: near-black navy gradients.
- Accents: cyan/teal, violet/purple, magenta/pink, occasional lime.
- Headings: thin, high-contrast serif.
- Body: tiny muted sans.
- Effects: glassmorphism, bloom/glow, radial vignette, particle drift, orbit, parallax, slow zoom.

## Extraction workflow
1. Use `ffmpeg` to sample frames at 1-2 fps.
2. Build contact sheets for early/middle/late ranges.
3. Analyze in timeline order: intro → vortex → portal/product card → features → cubes/integrations → timeline/API → CTA.
4. Write only measured motifs into findings/plan; mark any missing detail as assumption.

## Clone implementation implications
- Root hero should use dark radial background plus soft cyan/violet glow.
- Vortex should be isolated from server-side bundles; prefer client-only or CSS fallback if React/Three bundles destabilize the page.
- Any 3D/cube layer should be optional and scoped to a small subtree, not imported from root page.
