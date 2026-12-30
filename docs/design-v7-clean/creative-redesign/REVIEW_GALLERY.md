# Review gallery tooling

- `scripts/creative-review/capture.mjs <baseUrl> [outDir]` captures every public route (from the before inventory) at 1440 and 390, twice: reduced motion (every reveal final, comparable with the before set) and normal motion (preloader skipped, page scrolled so reveals run). It also records status, final URL and horizontal overflow in `inventory-after.json`.
- `scripts/creative-review/build-gallery.mjs` compresses before and after images to lazy-loaded webp and writes `public/_review/index.html` with before and after side by side and a link to the live route.
- `scripts/creative-review/capture-product.mjs` regenerates the synthetic-fixture product captures in `public/site/product`.

**`public/_review` exists on the preview branch only. It must not be merged to main.** Before any merge, delete `public/_review` and `public/site/product` decisions are separate (the captures are part of the design, the gallery is not).

Limits: Chromium only, full-page stills, not a substitute for the motion recordings. Dynamic routes that need data (`/cv/[slug]`, token pages) are not in the before inventory and are not captured.
