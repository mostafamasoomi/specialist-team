# Animation recording and runtime audit

## Record a reference and clone

Use the same viewport and DPR for both. Playwright's screenshot loop is deterministic and works for Canvas/WebGL when Chromium is launched with SwiftShader:

```python
from pathlib import Path
from playwright.sync_api import sync_playwright

W, H, FPS, SECONDS = 1280, 720, 12, 8

def record(url, out):
    out = Path(out); out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=['--use-gl=angle', '--use-angle=swiftshader'],
        )
        page = browser.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
        page.goto(url, wait_until='networkidle', timeout=60000)
        page.wait_for_timeout(1500)
        for i in range(FPS * SECONDS):
            page.screenshot(path=str(out / f'{i:04d}.png'), animations='allow')
            page.wait_for_timeout(round(1000 / FPS))
        browser.close()
```

Make a video only after frames exist:

```bash
ffmpeg -y -framerate 12 -i reference/%04d.png -c:v libx264 -pix_fmt yuv420p reference.mp4
ffmpeg -y -framerate 12 -i clone/%04d.png -c:v libx264 -pix_fmt yuv420p clone.mp4
```

### Cloudflare / bot-detection failure modes

When the reference is behind Cloudflare:

1. **`Page.screenshot` fails with timeout** even after successful `page.goto(wait_until='domcontentloaded')`. Error reads `"Page.screenshot: Timeout 30000ms exceeded.\nCall log:\n  - taking page screenshot\n  - waiting for fonts to load...\n  - fonts loaded"`. The "fonts loaded" line is misleading — the real cause is Cloudflare's challenge page blocking screenshot completion. Setting `timeout=10000` on the screenshot call does not help.

2. **Workaround: skip font wait.** The default screenshot waits for fonts, which hangs on Cloudflare'd pages. Instead use `page.goto(url, wait_until='domcontentloaded')`, then `page.evaluate("document.fonts.ready")` with its own short timeout, then `page.screenshot(timeout=5000)`. If still stuck, skip font loading entirely: capture immediately after goto without font wait. Readable content matters more than correct fonts for a reference video.

3. **`page.video` (record_video) produces a blank white/small file.** The Cloudflare challenge page renders as blank in the headless Chrome's video capture. A 16KB .webm for 10 seconds at 1280x720 is a clear signal of empty frames.

4. **Workaround:** Use `browser.new_context(record_video_size=..., record_video_dir=...)` with `page.goto(wait_until='domcontentloaded')` and `page.wait_for_timeout(9000)`. This produces a .webm file regardless of Cloudflare state, but quality depends on whether Cloudflare serves real content or a blank challenge. On Browserbase (the Hermes MCP browser tool), Cloudflare passes; on local Playwright headless, it does not.

5. **If screenshot loop still hangs:** split recording from reference capture. Record clone (no Cloudflare) first, then handle reference separately. If the reference yields 0 frames, report that honestly and do not fabricate a side-by-side comparison. A valid reference video requires visible cloudflare-pass-through or Browserbase proxy.

4. **Honest reporting:** If the reference frame directory is empty or the video is blank, do NOT claim a reference video was captured. Report the blocker and rely on first-frame DOM/runtime evidence instead.

Never report a reference video if the reference frame directory is empty or partial. Browser bot protection can wipe the reference DOM or stall navigation; report the blocker and use first-frame/runtime evidence instead.

## Runtime probe

Run in the page context after load:

```js
JSON.stringify({
  bodyH: document.body.scrollHeight,
  canvas: [...document.querySelectorAll('canvas')].map(c => ({
    id: c.id, className: c.className, w: c.width, h: c.height,
    ow: c.offsetWidth, oh: c.offsetHeight,
  })),
  scripts: [...document.scripts].map(s => s.src).filter(Boolean),
  fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family),
})
```

For motion.page specifically, known reference topology includes `vortex-canvas`, a mesh-gradient canvas, another canvas layer, and `water-trail-canvas`. The reference hero is a low-contrast hourglass/funnel field, not a generic circular particle cloud.

## Performance pitfall

Do not allocate `Float32Array` or call `Math.random()` per particle inside `requestAnimationFrame`. Seed `t`, lane, and phase arrays once, reuse a scratch vector, and update typed buffers in place. This prevents GC starvation that makes a theoretically animated canvas look static.

## Honest QA gates

- Build/typecheck passes.
- HTTP 200 from the exact served build.
- All static assets return expected status/content type.
- At least four canvas/runtime facts agree with the reference.
- Two time-separated captures show a measurable pixel delta or an equivalent advancing state.
- Any missing visual evidence is a blocker to a 100% claim, not a reason to invent parity.