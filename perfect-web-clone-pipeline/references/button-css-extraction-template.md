# Button & Interactive Element CSS Extraction Template

Use this when extracting CSS from a reference site for buttons, pills, nav CTAs, and announcement bars. Every interactive element gets its own extraction — never share classes between different-position buttons.

## Extraction Script (browser_console)

```js
(() => {
  const results = {};
  // 1. Find buttons by text content, not class names
  document.querySelectorAll('a, button').forEach(el => {
    const text = el.textContent?.trim();
    if (!text) return;
    const cs = getComputedStyle(el);
    const key = text.substring(0, 30);
    results[key] = {
      tag: el.tagName,
      bg: cs.backgroundColor,
      color: cs.color,
      border: cs.border,
      borderRadius: cs.borderRadius,
      padding: cs.padding,
      fontSize: cs.fontSize,
      fontFamily: cs.fontFamily,
      display: cs.display,
    };
  });
  // 2. Nav CTA specifically
  const nav = document.querySelector('nav, [role="banner"]');
  if (nav) {
    nav.querySelectorAll('a').forEach(a => {
      if (a.textContent?.trim() === 'Get Started') {
        const cs = getComputedStyle(a);
        results['nav-GetStarted'] = {
          bg: cs.backgroundColor, color: cs.color,
          borderRadius: cs.borderRadius, padding: cs.padding,
          fontSize: cs.fontSize,
        };
      }
    });
  }
  // 3. Announcement bar / hero pill
  document.querySelectorAll('a, span, div').forEach(el => {
    const t = el.textContent?.trim();
    if (t && (t.includes('NEW') || t.includes('is here') || t.includes('SDK v'))) {
      const cs = getComputedStyle(el);
      if (cs.borderRadius === '9999px' || parseInt(cs.borderRadius) > 50) {
        results['announcement-pill'] = {
          bg: cs.backgroundColor, border: cs.border,
          borderRadius: cs.borderRadius, color: cs.color,
          fontSize: cs.fontSize, padding: cs.padding, gap: cs.gap,
        };
      }
    }
  });
  return results;
})()
```

## Comparison Table Format

| Element | Real | Clone | Match |
|---|---|---|---|
| Hero button "Start animating" | bg, color, radius, padding, font | same fields | ✅/❌ |
| Hero button "See it in action" | bg, color, radius | same | ✅/❌ |
| Nav "Get Started" | bg, color, radius, padding, font | same | ✅/❌ |
| Announcement pill | bg, border, radius, color, fontSize, padding | same | ✅/❌ |

## Common Pitfalls

- Nav CTA typically: smaller font (13-14px), semi-transparent bg (rgba(255,255,255,0.08)), pill radius
- Hero CTA typically: larger font (18px), transparent or filled bg, pill radius
- Announcement pill: very small font (13px), barely visible border, pill radius
- "See it in action" / secondary: transparent bg, muted gray text (rgb(120,122,145)), no border

## Example: motion.page

| Element | Real Value |
|---|---|
| Start animating | transparent, #fff, 9999px, 18.08px, 0 28px |
| See it in action | transparent, rgb(120,122,145), 9999px, 18.08px |
| Nav Get Started | rgba(255,255,255,0.08), rgb(186,188,210), 9999px, 0 14.08px, 13.44px |
| Announcement pill | rgba(255,255,255,0.03), 1px solid rgba(255,255,255,0.06), 9999px, rgb(186,188,210), 13.44px |
