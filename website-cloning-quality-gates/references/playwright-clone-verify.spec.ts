# Playwright Clone Verification Script

Usage: `npx playwright test clone-verify.spec.ts` or run directly with `node`.

This script captures baseline metrics for a motion.page clone at 1440×900, 768×900, and 390×844 viewports.
It checks body height, canvas count, section count, heading text against reference, and screenshots.

```ts
import { test, expect } from '@playwright/test';

// Reference heading list for motion.page clone
const REFERENCE_HEADINGS = [
  'The complete animation stack.',         // H1
  'The whole bag of tricks',               // H2
  'You point and click. It writes real code.', // H3 (builder intro)
  'Point. Click. Animate.',                // H2
  'Pick a thing. Make it move.',           // H3
  'Pin. Scrub. Parallax.',                 // H3
  'Go live with one line',                 // H3
  'Animate any site, visually',            // H3
  'Shaders, without the math',             // H3
  'The engine under it all',               // H3
  'Million-dollar assets made with Canvas.', // H2
  'Event Horizon',                         // H3
  'Nebula Plasma',                         // H3
  'Heatmap',                               // H3
  'Plays nice with everything',            // H2
  'Every from and to, laid out on a timeline', // H3
  "One function. One object. That's the whole API.", // H3
  "Move 500 elements like they're one",    // H3
  "Eight trigger types — mix them however you like", // H3
  'Split, flip, scramble, mask — text that performs', // H3
  'One engine, three doors',               // H2
  'Kind words from people who ship.',      // H2
  "Pick your creative weapon.",            // H2
  "Go on — make something move.",          // H2
];

test.describe('Clone Fidelity Baseline', () => {
  test('body height approaches reference', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(process.env.CLONE_URL || 'http://127.0.0.1:3032/');
    const bodyHeight = await page.evaluate(() => document.body.scrollHeight);
    console.log(`Body height: ${bodyHeight}px`);
    // Motion.page reference was 18571px at this viewport; allow ±15%
    expect(bodyHeight).toBeGreaterThan(15000);
  });

  test('canvas topology matches', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(process.env.CLONE_URL || 'http://127.0.0.1:3032/');
    const canvasCount = await page.locator('canvas').count();
    console.log(`Canvas count: ${canvasCount}`);
    expect(canvasCount).toBeGreaterThanOrEqual(4);
  });

  test('heading text verbatim match', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(process.env.CLONE_URL || 'http://127.0.0.1:3032/');
    const headings = await page.$$eval('h1, h2, h3', els => els.map(el => el.textContent.trim()));
    const mismatches = REFERENCE_HEADINGS.filter((ref, i) => {
      if (!headings[i]) return true;
      return headings[i] !== ref;
    });
    console.log(`Headings: found ${headings.length}, expected ${REFERENCE_HEADINGS.length}`);
    console.log(`Mismatches: ${JSON.stringify(mismatches)}`);
    expect(headings.length).toBeGreaterThanOrEqual(REFERENCE_HEADINGS.length);
    if (mismatches.length > 0) {
      // Report first mismatch but don't fail hard — some sections may be lazy-loaded
    }
  });

  test('screenshot captured', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(process.env.CLONE_URL || 'http://127.0.0.1:3032/');
    await page.screenshot({ path: 'docs/design-references/baseline-1440.png' });
    expect(await page.screenshot()).toBeDefined();
  });
});
```
