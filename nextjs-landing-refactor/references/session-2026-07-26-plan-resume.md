# Session 2026-07-26: Plan Resume & Next.js Standalone Fix

## What happened

User asked to check plan progress from `.hermes/plans/` and continue. Skills loaded: `plan`, `perfect-web-clone-pipeline`. Both were read but neither perfectly covered plan-resume execution.

## Errors encountered

### 1. Shell quoting failure with `app/(landing)/` parentheses
```
/usr/bin/bash: eval: line 3: syntax error near unexpected token `('
```
Fix: use double quotes around path: `rm -rf "app/(landing)/page.tsx"` or `-r app/'(landing)'/*`

### 2. SectionReveal missing `id` prop
```
Property 'id' does not exist on type 'IntrinsicAttributes & SectionRevealProps'.
```
Fix: extend `React.HTMLAttributes<HTMLDivElement>` and spread `...rest`:
```tsx
interface SectionRevealProps extends React.HTMLAttributes<HTMLDivElement> {
  children: ReactNode
}
export function SectionReveal({ children, className = '', id, ...rest }: SectionRevealProps) {
  return <div ref={ref} id={id} className={className} {...rest}>{children}</div>
}
```

### 3. Accidentally removed `useState` import when adding Lenis hook
Fix: keep `import { useEffect, useState } from 'react'` on one line.

### 4. Duplicate import of `Lenis` + `useLenis`
After first patch left `import Lenis from 'lenis'` alongside `import { useLenis }`.
Fix: remove direct `import Lenis from 'lenis'`; keep only `useLenis` which internally manages it.

### 5. Next.js standalone `npx next start` does not work
`next.config.js` has `output: 'standalone'`. `npx next start -p 3032` errors.
Fix: copy `.next/static` + `public/` into standalone dir, then run `node .next/standalone/server.js -p 3032`.

### 6. Stale server PID held port
`pkill -f next-server` left port held by another PID.
Fix: `ss -ltnp | grep :3032` → `kill -9 <PID>` → verify free.

## Key lesson: Plan resume pattern

When user says "از روی پلنینگ چک کن":
1. List tasks from `.hermes/plans/<slug>.md`
2. Check filesystem evidence per task (npm ls, ls, npm run build, ss -tlnp)
3. Don't re-do completed tasks
4. Report honestly: done, blocked, pending
