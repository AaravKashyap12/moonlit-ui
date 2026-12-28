import { cn } from "@/lib/utils";
import type { Logo } from "@/site/home/home-data";

/** Someone else's logo, from their own file: never redrawn, recoloured or faded. */
export function LogoImage({ logo, name, scale = 1, className }: { logo: Logo; name: string; scale?: number; className?: string }) {
  const h = logo.h * scale;
  const dh = (logo.darkH ?? logo.h) * scale;
  const px = (n: number) => Math.round(n * 10) / 10;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo.src} alt={name} width={Math.round(h * logo.ratio)} height={Math.round(h)} style={{ width: px(h * logo.ratio), height: px(h) }} className={cn("max-w-none select-none", logo.dark ? "dark:hidden" : "dark:invert", className)} draggable={false} />
      {logo.dark && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo.dark} alt={name} width={Math.round(dh * (logo.darkRatio ?? logo.ratio))} height={Math.round(dh)} style={{ width: px(dh * (logo.darkRatio ?? logo.ratio)), height: px(dh) }} className={cn("hidden max-w-none select-none dark:block", className)} draggable={false} />
      )}
    </>
  );
}
