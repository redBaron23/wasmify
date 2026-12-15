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
  is server-rendered text that paints at FCP. It reads ~3 s on every page and
  barely moves with bundle size (cutting 50 KiB of JS didn't change it).
- **`next start` serves HTTP/1.1**, so the simulator charges a round trip per
  request per connection. Production (HTTP/2) has no such cost, which is why
  PageSpeed Insights on the deployed site scores higher than localhost.

TBT is mostly React/Next.js booting and hydrating the page, the same on every
page; it grows with the JavaScript evaluated at load.

## Budget

`scripts/check-bundle-size.mjs` (run in CI after `pnpm build`) fails if the
gzipped first-load JS of `/en`, `/es` or `/en/png-to-jpg` exceeds its budget
(about 230 KiB today, of which ~135 KiB is React + Next.js). Keep heavy code
off the first load: the Rust/wasm engine, ffmpeg.wasm and Mediabunny are only
loaded when a file needs them (`e2e/performance.spec.ts`), and the output
settings are a `next/dynamic` chunk.

`ANALYZE=true pnpm build` writes bundle reports to `.next/analyze/`.

Known room for improvement (measured, December 2026): `motion` (~45 KiB) and
`sonner` (~9 KiB) are in the first load only for the converter's file list
and toasts. Moving them to on-demand chunks cuts first-load JS by ~22 %
(commit 00a10f0, reverted in the same PR), but changed neither
the localhost Lighthouse score nor TBT, which come from React/Next.js booting.
