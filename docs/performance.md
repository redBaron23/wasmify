# Performance

## Measuring with Lighthouse

Measure a production build, never `next dev`:

```sh
pnpm build
pnpm start -p 3100
npx lighthouse@12 http://localhost:3100/en --quiet --output=json \
  --output-path=./lh.json --chrome-flags="--headless=new --no-sandbox"
```

Run it **at least 5 times per page, discard the first run** (cold server and
caches) and compare **medians**. Run nothing else on the machine meanwhile: a
build or a test suite in parallel inflates Total Blocking Time by seconds
(that is how a one-off "Performance 49 / TBT 4.6 s" was measured once; it did
not reproduce). When comparing two builds, serve both at once on different
ports and alternate the runs, so they share the same machine conditions.

### Reading the numbers on localhost

Lighthouse's default mobile preset *simulates* a slow network and CPU from a
trace recorded at full speed. Two artifacts of that matter here:

- **LCP is tied to the first-load JS.** On localhost every chunk is requested
  before the first paint, and the simulator treats every non-image request
  started before LCP as blocking it. So the simulated LCP is roughly "time to
  download all first-load JS", even though the LCP element (the hero `<h1>`)
  is server-rendered text that paints at FCP. Fewer and smaller first-load
  chunks lower it; nothing else on the page does.
- **`next start` serves HTTP/1.1**, so the simulator charges a round trip per
  request per connection. Production (HTTP/2) has no such cost, which is why
  PageSpeed Insights on the deployed site scores higher than localhost.

TBT is mostly React/Next.js booting and hydrating the page, the same on every
page; it grows with the JavaScript evaluated at load.

## Budget

`scripts/check-bundle-size.mjs` (run in CI after `pnpm build`) fails if the
gzipped first-load JS of `/en`, `/es` or `/en/png-to-jpg` exceeds its budget.
Keep things off the first load:

- The converter's empty state is plain React + CSS. Everything shown once
  files are added (file list, output settings, the `motion` animation
  library) is in `files-panel.tsx`, loaded on demand and prefetched on the
  first pointer/focus/drag over the converter.
- `sonner` is imported on first use (`src/lib/toast.ts`) and its `<Toaster>`
  renders client-side only (`src/components/ui/lazy-toaster.tsx`).
- The service worker registers after the `load` event.
- The Rust/wasm engine and ffmpeg.wasm load only when a file needs them
  (`e2e/performance.spec.ts`).

`ANALYZE=true pnpm build` writes bundle reports to `.next/analyze/`.
