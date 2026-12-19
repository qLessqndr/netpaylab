# netpaylab

Free net-salary and tax calculators built from official sources. Static site (Astro), no backend, no cookies.

- `data/<country>/`: rules per year, each value with its official source; only verified data is published.
- `src/lib/`: pure calculation functions, tested in `tests/` (Vitest).
- `sources/list.json` + `.github/workflows/sources.yml`: weekly job that saves text copies of the official documents on the `snapshots` branch. It never changes published numbers.
- Deploy: Cloudflare Pages, build command `npm run ci` (tests first: no deploy if a test fails), output `dist`, env `NODE_VERSION=22`, `SITE_URL=https://<project>.pages.dev`.

Local: `npm ci`, then `npm run ci` (tests + build) or `npm run dev`.
