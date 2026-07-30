# MultiAI runtime smoke notes

## Failure pattern
A Next.js App Router page can build green but still throw at runtime from an emitted server bundle:

```text
TypeError: Cannot read properties of undefined (reading 'ReactCurrentBatchConfig')
    at a.exports (.next/server/app/page.js:1:14905)
```

## What fixed it in this session
- remove WebGL / R3F imports from the root landing tree
- rebuild from clean `.next`
- copy fresh `.next/server`, `.next/static`, `public`, and `middleware-manifest.json` into `.next/standalone`
- boot with `PORT=3032 HOSTNAME=0.0.0.0 node .next/standalone/server.js`
- verify with Playwright smoke, not `curl` only

## Verify
- `curl` home page returns 200
- at least one CSS, JS chunk, and font asset return 200
- browser smoke shows no `ReactCurrentBatchConfig`, hydration, or `requestfailed` errors
