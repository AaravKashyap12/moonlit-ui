import styles from "./moonlight.module.css";

/*
 * The picture on the pamphlet's cover doesn't stop at the edge of the paper. The
 * rules round its moon run on until they give out, and the snow goes on to both
 * sides of the window, with a few bare trees standing in it. It is the only
 * drawing at the top of the page: behind the words there is nothing but paper.
 *
 * Two still pictures, drawn by tools/art/moonlight.html. `lit`: the cover is
 * shut, and the moon is still a moon.
 */

type Plate = { name: string; at: [x0: number, x1: number, y0: number, tall: number]; size: [number, number] };
/** Where each plate lies, in the drawing's units, and how large it is filed. A phone sees no further than the edges of the cover; a tablet has no room for a whole tree. */
const PLATES = {
  land: {
    wide: { name: "snowfield", at: [-1650, 2450, 380, 520], size: [4408, 559] },
    tablet: { name: "snowfield-bare", at: [-700, 1500, 380, 520], size: [2365, 559] },
    phone: { name: "snowfield-small", at: [-80, 880, 380, 520], size: [1152, 624] },
  },
  light: {
    wide: { name: "moonlight", at: [-640, 1440, -260, 1060], size: [2236, 1140] },
    phone: { name: "moonlight-small", at: [-80, 880, -260, 1060], size: [1152, 1272] },
  },
} satisfies Record<string, Record<string, Plate>>;

function Print({ of: { name, at, size }, className, ...rest }: { of: Plate; className: string } & React.HTMLAttributes<HTMLImageElement>) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/art/${name}.avif`}
      width={size[0]}
      height={size[1]}
      alt=""
      aria-hidden
      draggable={false}
      // the other window's plate is not fetched
      loading="lazy"
      className={`${styles.plate} ${className}`}
      style={{ "--x0": at[0], "--x1": at[1], "--y0": at[2] } as React.CSSProperties}
      {...rest}
    />
  );
}

export function Moonlight({ lit }: { lit: boolean }) {
  return (
    <div aria-hidden className={styles.box}>
      <Print of={PLATES.land.wide} data-lit={lit ? "" : undefined} className={`${styles.land} max-lg:hidden`} />
      <Print of={PLATES.land.tablet} data-lit={lit ? "" : undefined} className={`${styles.land} max-sm:hidden lg:hidden`} />
      {/* on a phone there is only the margin beside the book, and once it is open a stub of hill there means nothing */}
      <Print of={PLATES.land.phone} data-lit={lit ? "" : undefined} className={`${styles.light} sm:hidden`} />
      <div className={styles.rise}>
        <Print of={PLATES.light.wide} data-lit={lit ? "" : undefined} className={`${styles.light} max-sm:hidden`} />
        <Print of={PLATES.light.phone} data-lit={lit ? "" : undefined} className={`${styles.light} sm:hidden`} />
      </div>
    </div>
  );
}
