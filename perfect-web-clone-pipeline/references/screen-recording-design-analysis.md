# Screen-recording design analysis (vision-free fallback)

When the user supplies a screen recording of a reference site (e.g., a `.mov` captured with ReplayKit) and wants the *design content* extracted — sections, text, layout, animations, effects — but the active model has no video/vision capability, use this recipe.

## When to use

- User says: "watch this video", "analyze this screen recording", "what's in this .mov", "see the design in this video".
- The recording is on disk (not a URL) and is short enough to sample (< 2 minutes ideally).
- Direct image upload is unavailable; only the file path is known.

## Recipe

### 1. Inspect the video

```bash
ls -lh /path/to/recording.mov
ffprobe -v error -select_streams v:0 \
  -show_entries stream=width,height,codec_name,r_frame_rate,duration \
  -of default=noprint_wrappers=1 /path/to/recording.mov
```

Note width, height, duration, and frame rate. Large files (> 100 MB) can still be sampled efficiently.

### 2. Extractkeyframes

Use `ffmpeg` to dump one frame every 1–2 seconds. Keep resolution high enough for text readability (usually 1280 px on the long edge is enough).

```bash
rm -rf /tmp/video_frames && mkdir /tmp/video_frames
ffmpeg -y -i /path/to/recording.mov \
  -vf "fps=1,scale=1280:-1" -q:v 2 \
  /tmp/video_frames/frame_%03d.jpg
ls -1 /tmp/video_frames | wc -l
```

For long videos, prefer `fps=0.5` or scene-change extraction:

```bash
ffmpeg -y -i /path/to/recording.mov \
  -vf "select=gt(scene\,0.15),showinfo" -vsync vfr \
  -q:v 2 /tmp/video_frames/scene_%04d.jpg
```

### 3. Analyze representative frames

Run vision analysis on a spread of frames: early (hero/nav), ~25%, ~50%, ~75%, and final frames. Also analyze any frame that shows a clear section transition or unique UI.

Call `vision_analyze` on individual JPG paths and ask for:
- exact visible text (headings, buttons, nav, body copy, code snippets),
- section names in DOM order,
- layout description (split, centered, grid, floating pill nav, etc.),
- visual effects (vortex, particles, 3D cubes, mesh, glow, gradients),
- animation hints from a static frame (what appears to be moving, scroll-driven, hover-driven).

### 4. Build a content map

From the vision outputs, synthesize one document with:

1. **Section order** — nav → hero → feature blocks → CTA → footer.
2. **Verbatim text** — every heading, CTA label, nav item, code snippet as read from frames. Quote uncertain text with `(?)` rather than inventing it.
3. **Visual system** — background (dark/light), accent colors, typography style (serif/sans/mono), nav form (floating pill, full-bleed, minimal), button style.
4. **Motion/effect inventory** — WebGL/Canvas backgrounds, 3D floating elements, scroll interactions, physics, marquee, hover states.
5. **Things to verify against the live site** — vision from compressed frames may misread fonts, exact colors, or small text. Flag these for a follow-up extraction pass from the real page.

### 5. Cross-check with OCR (optional)

`tesseract` can catch small text that vision misses, but it is noisy on decorative/dark screenshots:

```bash
for f in /tmp/video_frames/frame_*.jpg; do
  echo "===== $f ====="
  tesseract "$f" stdout -l eng 2>/dev/null | head -20
done
```

If the site is Persian/RTL, add `-l fas+eng` if the language pack is installed. OCR is a secondary signal; prefer vision summaries.

### 6. Hand off

Present the synthesis to the user in their language. Ask whether they want to:
- clone the page now,
- extract more precise values from the live site,
- compress/share the video first.

## Pitfalls

- **Do not claim you "watched" the video if you only sampled frames.** Say "I extracted N frames and analyzed them" — this is honest about the method.
- **Vision can misread fonts and exact hex values.** Treat frame analysis as content/layout extraction, not color-metric extraction. For exact colors, follow up with `getComputedStyle()` on the live page or browser color-picker screenshot.
- **Compressed frames may blur small text.** If text is unreadable, re-extract at a higher resolution (`scale=1920:-1`) or keep the native frame size by omitting the scale filter.
- **Scene-change extraction can drop brief frames.** For scroll-heavy recordings where every section is visible for a second or more, `fps=1` is usually safer than scene detection.
- **Bad: analyzing the first frame only and generalizing.** A 56-second landing-page recording typically contains 10–15 distinct sections; sample across the whole duration.
- **Bad: returning only technical metadata (codec, resolution).** The user asked for design content; always produce section/text/motion analysis after metadata.

## Relationship to the clone pipeline

This recipe feeds **Phase 1 (Extract)** of the clone pipeline. The content map produced here becomes the seed for `dom.json`-style section inventory and the macrostructure pick. After the video analysis, immediately run live-page extraction if the URL is known, because frames alone are insufficient for pixel-perfect values.
