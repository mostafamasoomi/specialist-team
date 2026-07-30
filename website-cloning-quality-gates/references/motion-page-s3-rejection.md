# Motion.page Clone Session Evidence Notes

## Why the first attempts failed (score 42 → 57 → 68)

1. **Host misidentification:** S1 dev server at `0.0.0.0:3032` was reported as the deliverable. The actual target is S3 (`85.133.250.183:22022`) with Docker mapping port `3003 -> container:3000`. Local screenshots cannot establish S3 fidelity.
2. **Compositor placeholder hack:** Adding three `<canvas>` elements with gradient fills did not equal true WebGL shader parity. The judge correctly rejected this as topology theater.
3. **Invented sections:** Adding FAQ, pricing cards, testimonials, and legal footer that don't exist in the reference made the clone worse even though it looked "complete."
4. **Text spacing regression:** Heading strings like "The completeanimation stack." (missing space between "complete" and "animation") appeared after builder agents copied DOM text without preserving word boundaries. This must be validated via `document.querySelectorAll('h1,h2,h3').textContent.trim()`.
5. **Partial content replacement:** Some sections had correct copy but wrong layout rhythm — e.g., body height 10454px vs reference 18571px due to missing whitespace margins/spacing values.

## Extracted motion.page metrics at time of clone

```text
Browser viewport on motion.page:     1536×608
motion.page body height:             18571px
Canvas count (all WebGL2):           4
First canvas display size:           1536×643
Second canvas (mesh gradient):       absolute, 1684×1664, y=7123
Third canvas (canvas section):       static, 1536×643, y=8712
Fourth canvas (footer):              static, 1531×527, y=17540

H1 typography (exact getComputedStyle):
  font-size: 75.84px
  font-weight: 200
  line-height: 83.424px
  letter-spacing: -1.5168px
  color: rgb(223, 225, 244)
  font-family: "PP Cirka", Baskerville, ...

Nav grid columns: [414.625px, 570.734px, 414.641px]
Nav max-width: 1400px
Nav height: 49.6562px
```

## Minimum remote verification sequence for S3

```bash
ssh -p 22022 root@85.133.250.183
ss -ltnp | grep ':3003'
docker ps --format '{{.Names}}\t{{.Ports}}'
docker exec <frontend-container> sh -lc 'wget -qO- http://127.0.0.1:3000/'
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3003/
curl -sS -o /dev/null -w '%{http_code}\n' http://85.133.250.183:3003/
```

Record each result separately. Never report a URL as externally usable based only on host-local curl.

## Key learning for existing-app clones

When building a clone inside an existing app (Next.js with AppShell), the landing page must bypass the shell's sidebar/auth. This is done by checking pathname in the shell component and returning only a minimal wrapper (e.g., `<ToastContainer>{children}</ToastContainer>`) instead of the full sidebar navigation. CSS variable names may also collide — scope the clone's tokens with a prefix like `--mp-` or use a dedicated `.motion-clone` wrapper class.
