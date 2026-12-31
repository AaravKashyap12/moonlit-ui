import { cn } from "@/lib/utils";
import type { Logo } from "@/site/home/home-data";

/** Someone else's logo, from their own file: never redrawn, recoloured or faded. */
/** `per`: sized by the type around it, in ems, at this many of the logo's pixels to one; it is right from the first paint, at any size of type. */
export function LogoImage({ logo, name, scale = 1, per, className }: { logo: Logo; name: string; scale?: number; per?: number; className?: string }) {
  const h = logo.h * scale;
  const dh = (logo.darkH ?? logo.h) * scale;
  const px = (n: number) => (per ? `${(n / per).toFixed(4)}em` : Math.round(n * 10) / 10);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img loading="lazy" src={logo.src} alt={name} width={Math.round(h * logo.ratio)} height={Math.round(h)} style={{ width: px(h * logo.ratio), height: px(h) }} className={cn("max-w-none select-none", logo.dark ? "dark:hidden" : "dark:invert", className)} draggable={false} />
      {logo.dark && (
        // eslint-disable-next-line @next/next/no-img-element
        <img loading="lazy" src={logo.dark} alt={name} width={Math.round(dh * (logo.darkRatio ?? logo.ratio))} height={Math.round(dh)} style={{ width: px(dh * (logo.darkRatio ?? logo.ratio)), height: px(dh) }} className={cn("hidden max-w-none select-none dark:block", className)} draggable={false} />
      )}
    </>
  );
}
