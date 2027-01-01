# Drawings

The pictures on the site are drawn by code, then filed in `public/art` as AVIF so a page has them from its first frame. Nothing here is loaded by the site.

- `folio-art.ts`: the engravings in the Winter pamphlet (`public/art/folio-*.avif`, day and night ink), and the same objects one to a plate for the carousel (`shop-*.avif`).
- `prints-*.ts`: the photographs and the studio portraits (`public/art/print-*.avif`). `prints-ink.ts` is the plate and its grain, `prints-views.ts` and `prints-heads.ts` are the pictures.
- `scan.ts`: the before and after in the image comparison (`public/art/plate-scan.avif`, `plate-clean.avif`, and the two at half size for the tile).
- `night.html`: the picture at the foot of the home page (`public/art/night.avif`, and `night-small.avif` cropped for phones). Open it in a browser and save the canvas.
- `hare-run.ts`, `hare-disc.ts`: the hare's run in twelve moments, and the disc they are printed on, for the example of the Loop disc (`site/art/hare-disc.avif`). `hareDisc()` gives back a canvas: run it in Chromium, since it needs a canvas that can blur, and save it as AVIF with its transparency.
