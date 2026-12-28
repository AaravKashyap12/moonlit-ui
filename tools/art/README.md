# Drawings

The pictures on the site are drawn by code, then filed in `public/art` as AVIF so a page has them from its first frame. Nothing here is loaded by the site.

- `folio-art.ts`: the engravings in the Winter pamphlet (`public/art/folio-*.avif`, day and night ink), and the same objects one to a plate for the carousel (`shop-*.avif`).
- `prints-*.ts`: the photographs and the studio portraits (`public/art/print-*.avif`). `prints-ink.ts` is the plate and its grain, `prints-views.ts` and `prints-heads.ts` are the pictures.
- `scan.ts`: the before and after in the image comparison (`public/art/plate-scan.avif`, `plate-clean.avif`, and the two at half size for the tile).
- `night.html`: the picture at the foot of the home page (`public/art/night.avif`, and `night-small.avif` cropped for phones). Open it in a browser and save the canvas.
- `public/art/ink.avif` and `ink-night.avif` are the settled frame of `site/hero/marbling.tsx` in a 1440 × 900 window, at one and a half times its size. Take them again if the headline, its size or the hero's height changes.
