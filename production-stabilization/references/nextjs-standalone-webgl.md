# Next.js standalone + WebGL failure pattern

## Symptom cluster
- `next start` on `output: 'standalone'` logs warning and may still serve broken bundles.
- `ReactCurrentBatchConfig` undefined during SSR/build output.
- HTML loads, but CSS/JS/fonts 404 or return `text/plain`.
- Browser console shows MIME errors for `/_next/static/*` or `.woff2`.

## Root causes seen
1. Client-only WebGL code imported in server-rendered path.
2. `dynamic(..., { ssr: false })` used from Server Component instead of Client Component.
3. Standalone deployment copied without `.next/static` and `/public`.
4. A stray helper `.tsx` file left in repo still fails build even if unused.

## Verification checklist
1. `npm run build` succeeds.
2. Start standalone server on target port.
3. `curl /` returns `200`.
4. `curl /_next/static/css/*.css` returns `200` and `content-type: text/css`.
5. `curl /_next/static/chunks/*.js` returns `200` and `content-type: application/javascript`.
6. `curl /_next/static/media/*.woff2` returns `200`.
7. Browser console free of 404/MIME errors.

## Fix pattern
- Keep page/server component simple.
- Render WebGL as client-only component.
- If standalone output is used, copy:
  - `.next/static` → `.next/standalone/.next/static`
  - `public` → `.next/standalone/public`
- Delete experimental helper files before final build.
- Restart standalone server after rebuild.

## Notes
- A green HTML response is not enough.
- Asset 200s are part of done.
- If build output changes, recopy assets before validating.
