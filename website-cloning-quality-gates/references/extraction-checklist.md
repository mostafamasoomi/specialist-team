# Extraction Checklist — What to Grab from Reference Site

## Phase 0: Playwright Extraction (Preferred)

Playwright captures everything in one pass — DOM, computed styles, screenshots, CSS vars, animations, theme, assets. Saves as structured JSON for downstream phases.

```bash
python scripts/extract_page.py "https://TARGET-URL" \
  -o page_data.json \
  --viewport 1920x1080 \
  --wait 3000 \
  --full-screenshot \
  --download-images
```

Falls back to browser_console extraction below if Playwright unavailable.

## Phase 1: Structural Extraction (browser_console fallback)

```js
(() => {
  const data = {
    bodyHeight: document.body.scrollHeight,
    viewport: { w: window.innerWidth, h: window.innerHeight },
    canvases: [],
    headings: [],
    fonts: [],
    cssVars: {},
    images: [],
    scripts: []
  };

  // Canvases
  document.querySelectorAll('canvas').forEach((c, i) => {
    const cs = getComputedStyle(c);
    data.canvases.push({
      id: c.id, className: c.className,
      width: c.width, height: c.height,
      offsetWidth: c.offsetWidth, offsetHeight: c.offsetHeight,
      zIndex: cs.zIndex, position: cs.position,
      parentClass: c.parentElement?.className
    });
  });

  // Headings with EXACT text
  document.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => {
    const cs = getComputedStyle(h);
    data.headings.push({
      tag: h.tagName, text: h.textContent.trim(),
      fontSize: cs.fontSize, fontWeight: cs.fontWeight,
      fontFamily: cs.fontFamily, lineHeight: cs.lineHeight,
      letterSpacing: cs.letterSpacing, color: cs.color,
      textAlign: cs.textAlign
    });
  });

  // CSS Variables
  const styles = getComputedStyle(document.documentElement);
  for (let i = 0; i < styles.length; i++) {
    const name = styles[i];
    if (name.startsWith('--')) {
      data.cssVars[name] = styles.getPropertyValue(name);
    }
  }

  // Images
  document.querySelectorAll('img').forEach((img) => {
    data.images.push({
      src: img.src, alt: img.alt,
      width: img.width, height: img.height,
      className: img.className
    });
  });

  // Scripts (for animation source identification)
  document.querySelectorAll('script[src]').forEach((s) => {
    data.scripts.push({ src: s.src });
  });

  return data;
})()
```

## Phase 2: CSS Extraction

```bash
# Get all stylesheet URLs
curl -sL "https://TARGET-URL/" | grep -oE 'href="[^"]*\.css[^"]*"'

# Download each CSS file
curl -sL "https://TARGET-URL/CSS-URL" > assets/css-name.css
```

## Phase 3: Asset Download

```bash
# Logos (SVGs)
for logo in wordpress webflow shopify react vue astro; do
  curl -sL -o assets/logos/${logo}.svg "https://TARGET-URL/logos/${logo}.svg"
done

# Illustrations (WebP/PNG)
curl -sL -o assets/illustrations/name.webp "https://TARGET-URL/illustrations/name.webp"
```

## Phase 4: Font Verification

```js
// Check loaded fonts and their status
[...document.fonts].map(f => ({family: f.family, status: f.status}))
```

## Key Metrics to Record

- Body height (reference vs clone)
- Canvas count + IDs + dimensions
- Heading text (verbatim, with punctuation)
- Section count and order
- Font families and weights
- All CSS custom properties
