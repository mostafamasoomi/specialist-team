---
name: nextjs-landing-refactor
description: Refactor an existing Next.js landing page in-place. Audit first, integrate surgically, never destroy working code. Plan-resume, build-every-phase, honest status reporting.
version: 1.0.0
license: MIT
metadata:
  hermes:
    tags: [nextjs, landing, refactor, upgrade, plan-resume]
---

# Next.js Landing Page Refactor

Use when modifying an **existing** Next.js landing page rather than scaffolding from scratch. Covers: upgrading dependencies, adding smooth-scroll/Lenis/GSAP, restructuring components, integrating new effects into an existing monolithic page, and resuming work from a saved `.hermes/plans/` file.

## When to Use

- User says "ادامه بده" / "start" / "continue" on an existing frontend repo (`/root/multiai/frontend`, etc.)
- Adding smooth scroll, WebGL effects, component extraction to a page that already renders
- Updating `app/page.tsx` with new packages and verifying build
- Resuming a paused plan: "از روی پلنینگ چک کن ببین تا کجا پیش رفتی"

Do **NOT** use for: full-stack features, auth, API development, backend changes, SEO audits.

## Core Rules

### 1. Audit Before You Write Code

Before touching any code, confirm:
```bash
# 1. Packages installed?
npm ls <pkg> --depth=0 | grep 'package@'

# 2. Build baseline (current state)
npm run build 2>&1 | tee /tmp/build-before.log

# 3. What exists?
ls app/(landing)/ 2>/dev/null
ls components/webgl/ 2>/dev/null
grep -n "useLenis\|lenis" app/page.tsx
```

Report what's done, what's pending, what's broken. Don't guess.

### 2. Don't Overwrite Working Code

If `app/page.tsx` is 700 lines and has Nav, Hero, Features, Pricing, Testimonials all working:
- ✅ Integrate: add `import { useLenis } from './(landing)/hooks/useLenis'` at top, call `useLenis()` inside `Home()`.
- ❌ Destructive: replace entire `page.tsx` with a simplified wrapper that loses EngineSection, Pricing, Testimonials.

Write a backup:
```bash
cp app/page.tsx app/page.tsx.bak.$(date +%Y%m%d%H%M%S)
```

### 3. Verify After Every Phase

After each task, verify:
- `npm ls <pkg> --depth=0` → package present
- `npx tsc --noEmit` or `npm run build` → no type errors
- Server runs: `ss -tlnp | grep 3032`
- HTTP responds: `curl -sI http://127.0.0.1:3032/ | head -3`

Build failure is not optional. Stop and fix it before continuing.

### 4. Honest Status Reporting

When asked "check where we are":
- List tasks with ✅ done / ❌ pending
- Report actual errors (not optimistic claims)
- Say what was skipped and why
- Don't claim "all done" unless build passes + server runs

### 5. Plan Resume Pattern

User: "از روی پلنینگ چک کن ببین تا کجا پیش رفتی" → execute this sequence:
1. Read the plan file: `.hermes/plans/<slug>.md`
2. For each Task/Phase, check filesystem evidence (files exist, imports work, npm ls output)
3. Run `npm run build` to surface compile errors
4. Update todo list with current state
5. Continue from the next unchecked task
6. Do NOT re-do completed tasks

## Known Pitfalls

### App Router Route Group Conflict

Creating `app/(landing)/page.tsx` creates a sub-route `/landing` — it does **not** override root `app/page.tsx`. If root page still exists, Next.js may see two candidates and complain about conflicts. Either:
- Remove `(landing)/page.tsx` and let root `page.tsx` remain
- Or rename root `page.tsx` to something else before activating the group route

### Next.js `output: 'standalone'` Serves Standalone Server Only

If `next.config.{js,mjs}` contains `output: 'standalone'`:
- ❌ `npx next start -p 3032` won't work (error: "does not work with output: standalone")
- ✅ Copy artifacts manually then run `node .next/standalone/server.js -p 3032`
- Or set `output: 'export'` / remove standalone for dev convenience

Standalone requires manual copying:
```bash
mkdir -p .next/standalone/.next .next/standalone/public
cp -r .next/static .next/standalone/.next/
cp -r public/* .next/standalone/public/
cd .next/standalone && node server.js -p 3032 -H 0.0.0.0
```

### Stale Server Holding Port

Kill by PID only:
```bash
ss -ltnp | grep :3032    # get PID
kill -9 <PID>
sleep 1
ss -ltnp | grep :3032    # verify free
```

Never `pkill -f next-server` broadly — matches multiple processes.

### SectionReveal / Wrapper Props

Custom wrapper components must forward arbitrary HTML attributes (`id`, `data-attr`, etc.):
```tsx
interface SectionRevealProps extends React.HTMLAttributes<HTMLDivElement> {
  children: ReactNode
}
```
Otherwise passing `id="plans"` or `data-event="cta"` will fail TypeScript build.

### SSR False on Client-Only Imports

R3F `Canvas`, Matter.js, `window.matchMedia` must be dynamically imported with `{ ssr: false }`:
```tsx
const VortexR3F = dynamic(
  () => import('../../components/webgl/VortexR3F').then(m => m.VortexR3F),
  { ssr: false }
)
```
Or they will crash during server-side rendering before hydration.

## Skill Checklist (Pre-Ship)

- [ ] `npm ls <pkg> --depth=0` confirms all deps
- [ ] Backup written: `app/page.tsx.bak.*`
- [ ] `npm run build` passes before and after each phase
- [ ] Existing sections/components preserved (no silent deletion of working code)
- [ ] All new components have `'use client'` directive
- [ ] SSR-unsafe code uses `dynamic(ssr: false)`
- [ ] Server starts and responds HTTP 200 on port 3032
- [ ] Status reported honestly: done, pending, blocked
