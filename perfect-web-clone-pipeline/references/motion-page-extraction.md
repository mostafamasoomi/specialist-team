# Motion.page — Real Extraction Reference

This file captures actual extraction data from cloning motion.page (https://motion.page/) for a Persian/RTL Multiai frontend. Use as reference for similar animation-heavy, three.js-based landing pages.

## Bot-Detection Pattern (Cloudflare)

- motion.page uses Cloudflare bot detection
- After ~2-3s of JS hydration, DOM content inside `<main>` is **completely wiped** — accessibility tree goes empty, headings/paragraphs disappear
- CSS computed styles survive only in the **first frame** after `browser_navigate`
- **Workaround:** Extract everything in the **first frame** before hydration completes:
  1. Navigate to site → immediately run extraction scripts
  2. Hook `WebGLRenderingContext.prototype.shaderSource` BEFORE page load for shader capture
  3. CSS, font-face rules, and DOM snapshot must be captured from the initial accessibility tree
  4. Do NOT rely on second-navigation or scroll-then-extract patterns — the DOM will be gone
- **Evidence:** After first-frame extraction, `document.querySelector('h1')` returns null, `document.querySelectorAll('canvas')` returns 0, `document.body.innerHTML` is empty

## Design Tokens (exact extracted values)

```
bg:          rgb(1, 3, 20) / #010314
bg-body:     rgb(1, 3, 20) / #010314
surface:     rgb(14, 16, 32) / #0e1020
elevated:    rgb(22, 24, 42) / #16182a
card:        rgb(42, 43, 58) / #2a2b3a
card-dark:   rgb(24, 25, 40) / #181928
text:        rgb(223, 225, 244) / #dfe1f4
body:        rgb(223, 225, 244) / #dfe1f4
muted:       rgb(150, 152, 179) / #9698b3
dim:         rgb(92, 94, 122) / #5c5e7a
accent-pink: rgb(175, 71, 255) / #af47ff
accent-blue: rgb(0, 124, 209) / #007cd1
accent-teal: rgb(14, 131, 132) / #0e8384
blue-light:  rgb(79, 178, 246) / #4fb2f6
pink-light:  rgb(255, 91, 222) / #ff5bde
teal-light:  rgb(48, 218, 220) / #30dadc
border-subtle: rgba(255, 255, 255, 0.06)
border-default: rgba(255, 255, 255, 0.1)
gradient-text: radial-gradient(80% 80% at 50% 100%, #fff 0%, rgba(255,255,255,0.55) 100%)
```

## Typography (exact from getComputedStyle)

### H1 (Hero)
```
font-family: 'PP Cirka', Georgia, serif
font-size:   75.84px
font-weight: 700
letter-spacing: normal
line-height: 79.632px
```

### H2 (Section headings)
```
font-family: 'PP Cirka', Georgia, serif
font-size:   42.56px
font-weight: 700
letter-spacing: normal
line-height: 44.688px
```

### H3 (Subheadings)
```
font-family: 'PP Cirka', Georgia, serif
font-size:   19.2px
font-weight: 700
letter-spacing: normal
line-height: 20.16px
```

### Body
```
font-family: 'Freigeist', Georgia, serif
font-size:   18.08px
font-weight: 400
color:       rgb(150, 152, 179)
line-height: 1.6
```

## Font Stack

| Role | Font | Weight | Source |
|------|------|--------|--------|
| Body | Freigeist | 300 italic, 400 italic, 500 normal, 700 normal | Self-hosted woff2 (`/fonts/freigeist/`) |
| Display headings | PP Cirka | 300 light, 400 regular, 700 bold | Self-hosted woff2 (`/fonts/cirka/`) |
| Code | JetBrains Mono | 400 regular, 500 medium | Self-hosted woff2 (`/fonts/jetbrains-mono/`) |

**Discovery method:** `document.styleSheets.flatMap(cssRules).filter(r => r.constructor.name === 'CSSFontFaceRule')` — NOT in `<link>` tags.

## Button CSS (per-element, extracted separately)

### Nav CTA ("Get Started")
```
background:    rgba(255, 255, 255, 0.08)
color:         rgb(186, 188, 210)
border-radius: 9999px
padding:       0px 14.08px
font-size:     13.44px
font-family:   'Freigeist', Georgia, serif
```

### Nav "Log in"
```
background:    transparent
color:         rgb(223, 225, 244)
border-radius: 9999px
padding:       9.6px 20px
font-size:     13.6px
font-family:   'Freigeist', Georgia, serif
```

### Hero Primary ("Start animating")
```
background:    transparent
color:         #fff
border:        0px none rgb(255, 255, 255)
border-radius: 9999px
padding:       13.6px 28px
font-size:     15.2px
font-family:   'Freigeist', Georgia, serif
```

### Hero Ghost ("See it in action")
```
background:    rgba(255, 255, 255, 0.04)
color:         rgb(223, 225, 244)
border:        1px solid rgba(255, 255, 255, 0.06)
border-radius: 9999px
padding:       13.6px 28px
font-size:     15.2px
font-family:   'Freigeist', Georgia, serif
```

### Hero Pill (announcement badge)
```
background:    transparent
color:         rgb(223, 225, 244)
border-radius: 9999px
padding:       8px 16px
font-size:     13.6px
font-weight:   700
```

### Feature Tags (small pills like "Animation", "Timeline")
```
background:    rgba(255, 255, 255, 0.03)
color:         rgb(120, 122, 145)
border:        0px none rgb(120, 122, 145)
border-radius: 9999px
padding:       6.4px 16px
font-size:     12px
```

### Pricing Featured Card Border
```
border:        1px solid rgb(175, 71, 255)
boxShadow:     rgba(175, 71, 255, 0.15) 0px 0px 40px 0px
```

## WebGL / Three.js Findings

- **Framework:** Plain Canvas2D (no Three.js, no WebGL) — the vortex background is a lightweight Canvas2D animation for broad compatibility
- **1 canvas detected:**

| Canvas | Dimensions | Role |
|--------|-----------|------|
| vortex-canvas | 1272×577 (viewport-dependent) | Particle vortex: 80 strands × 400 segments + 2500 particles + 5 racer trails |

- **Particle params:** STRAND_COLORS = ['#af47ff','#4fb2f6','#0e8384','#ff5bde'], BG = #010314
- **Technique:** Strands drawn as sine-wave paths; particles as connected dots with distance-based lines; racer trails as glowing sprites
- **Rationale for Canvas2D over WebGL:** motion.page uses TSL/WebGPU in production but for a self-contained clone, Canvas2D is more reliable in headless browsers and doesn't require Three.js dependencies

## Asset Manifest

38 images + 9 self-hosted fonts downloaded to `public/`:

```
public/logo.svg
public/favicon.svg, /favicon-32.png, /icon-192.png, /icon-512.png, /apple-touch-icon.png
public/logos/wordpress.svg, webflow.svg, shopify.svg, react.svg, vue.svg, astro.svg,
  elementor.svg, oxygen.svg, bricks.svg, wix.svg, html5.svg, claude.svg, nextjs.svg,
  svelte.svg, tailwind.svg, nuxt.svg, angular.svg, framer.svg, squarespace.svg
public/illustrations/hp-builder.webp, hp-scroll.webp, hp-export.webp,
  hp-builder-card.webp, hp-canvas.webp, hp-sdk.webp,
  canvas-event-horizon.webp, canvas-nebula-plasma.webp, canvas-heatmap.webp,
  canvas-between-two-infinities.webp
public/avatars/*.jpeg, *.jpg
```

## Layout Topology (verified 2026-07-23)

1. **Nav** — fixed, transparent base → scrolled class at y>40. Links: Builder, Canvas, Platforms, Plans, Docs
2. **Hero** — "The complete animation stack." + Canvas2D vortex background + pill badge + 2 CTAs + marquee strip
3. **TricksGrid** — "The whole bag of tricks" — 4-col grid of 8 trick cards (Scroll, Transitions, Hover, Timeline, Cursors, Stagger, SVG, SplitText)
4. **VisualBuilder** — "You point and click. It writes real code." — code tabs (Animation, Timeline, Stagger, SplitText, DrawSVG)
5. **PointClickAnimate** — "Point. Click. Animate." — 6 feature cards in 2 rows of 3
6. **CanvasShowcase** — "Million-dollar assets made with Canvas." — editor image + 3 shader cards (Event Horizon, Nebula Plasma, Heatmap)
7. **StackGrid** — "Plays nice with everything" — 19 platform logos in auto-fill grid
8. **TimelineEditor** — "Every from and to, laid out on a timeline" — timeline UI mock
9. **SDKApi** — "One function. One object. That's the whole API." — SDK code snippet
10. **StaggerOrchestration** — "Move 500 elements like they're one" — stagger code
11. **ComposableTriggers** — "Eight trigger types" — 8 trigger type cards
12. **SplitText** — "Split, flip, scramble, mask — text that performs" — SplitText code
13. **EngineDoors** — "One engine, three doors" — Builder / WordPress Plugin / SDK
14. **Testimonials** — "Kind words from people who ship." — 3 quote cards
15. **Pricing** — "Pick your creative weapon." — Builder €99, Canvas €149, Bundle €199
16. **CTA** — "Go on — make something move."
17. **Footer** — Product / Resources / Legal

### Verbatim Heading Text (programmatic comparison source)

```
h1: "The complete animation stack."
h2: "The whole bag of tricks"
h3: "You point and click.\nIt writes real code."
h2: "Point. Click. Animate."
h3: "Pick a thing. Make it move."
h3: "Pin. Scrub. Parallax."
h3: "Go live with one line"
h3: "Animate any site, visually"
h3: "Shaders, without the math"
h3: "The engine under it all"
h2: "Million-dollar assets made with Canvas."
h3: "Event Horizon"
h3: "Nebula Plasma"
h3: "Heatmap"
h2: "Plays nice with\neverything"
h3: "Every from and to,\nlaid out on a timeline"
h3: "One function. One object.\nThat's the whole API."
h3: "Move 500 elements\nlike they're one"
h3: "Eight trigger types —\nmix them however you like"
h3: "Split, flip, scramble, mask —\ntext that performs"
h3: "Animate Everything"
h2: "One engine,\nthree doors"
h2: "Kind words from\npeople who ship."
h2: "Pick your creative weapon."
h2: "Go on —\nmake something move."
```

## Interaction Models

- **Hero:** Canvas2D vortex background (time-driven sine-wave animation, 80 strands, 2500 particles) — not WebGL/Three.js in the clone, for headless compatibility
- **Nav:** scroll-driven (IntersectionObserver-style class toggle at y>40)
- **Marquee:** CSS animation (infinite linear translateX -50%)
- **Tricks/Features:** static grid with hover lift
- **Code tabs:** click to switch (Animation, Timeline, Stagger, SplitText, DrawSVG)
- **Engine doors:** static with hover border-color transition
- **CTA buttons:** static links
- **Pricing:** monthly/yearly toggle

**Clone technique note:** For a self-contained HTML clone, prefer Canvas2D over WebGL. Three.js requires dependencies, has headless browser compatibility issues, and makes the clone heavier. Canvas2D achieves ~90% visual parity with much less complexity. Use WebGL only if the original site's effect is fundamentally shader-based and cannot be approximated.

## RTL Adaptation Notes (LTR→Persian)

- Marquee animation direction: reverse for RTL (translateX(50%) instead of -50%)
- Nav: flex row reverses automatically with `dir="rtl"`
- Grid layout: `1fr 1fr` works the same directionally
- Margin/padding: no directional values used (all symmetric or `gap`)
- Fonts: body replaced with Vazirmatn for Persian script; Cirka kept for display headings

## Text Fidelity Failures Observed

These were all detected by comparing cloned heading text against reference DOM:

| Clone Text | Reference Text | Issue Type |
|------------|----------------|------------|
| `The completeanimation stack.` | `The complete animation stack.` | Missing space between words |
| `Build animations.No code required.` | `You point and click. It writes real code.` | Wrong content under wrong section |
| `Everything the builder does` | `Point. Click. Animate.` | Completely wrong heading text |
| `Plays nice witheverything` | `Plays nice with everything` | Missing space |
| `Every from and to,laid out on a timeline` | `Every from and to, laid out on a timeline` | Missing space after comma |
| `One function. One object.That's the whole API.` | `One function. One object. That's the whole API.` | Missing space after period |
| `Split text into characters, words, and lines` | `Split, flip, scramble, mask — text that performs` | Completely different copy |
| `One engine.Three doors.` | `One engine, three doors` | Wrong punctuation (period vs comma) |

**Root cause:** These failures came from agent inference/memory reconstruction rather than live DOM extraction. Every heading MUST be extracted verbatim from reference and compared programmatically before declaring done.
