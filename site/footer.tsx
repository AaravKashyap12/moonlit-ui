import { ThemeToggle } from "@/registry/moonlit/theme-toggle";
import { AUTHOR, ISSUES_URL, LIBRARY_NAME, SOURCE_URL } from "@/site/config";

const links = [
  ["Components", "/components"],
  ["For agents", "/agents"],
  ["About", "/about"],
  ["GitHub", SOURCE_URL],
  ["Sponsor", "/sponsor"],
  ["Help make it", `${SOURCE_URL}/blob/main/CONTRIBUTING.md`],
  ["Report an issue", ISSUES_URL],
  ["MIT licence", `${SOURCE_URL}/blob/main/LICENSE`],
];

/** Rules that thicken until they meet: how the engraver draws dusk. */
function Dusk() {
  const n = 19;
  return (
    <svg aria-hidden viewBox="0 0 100 190" preserveAspectRatio="none" className="block h-[190px] w-full text-[#0f1a38]">
      {Array.from({ length: n }, (_, i) => {
        const t = (i + 1) / n;
        // rounded, so the server and the browser agree to the last digit
        const h = Math.round(1000 * t ** 1.7) / 100;
        return <rect key={i} x="0" width="100" y={+(i * 10 + 10 - h).toFixed(2)} height={h + (i === n - 1 ? 1 : 0)} fill="currentColor" />;
      })}
    </svg>
  );
}

/**
 * The foot of every page: dusk, and then a hare on a hill looking at the moon, an engraving made by
 * tools/art/night.html. What is needed here sits on the dark ground under the hill.
 *
 * It is pale ink, so it is always on a dark ground. `picture`: off on the home page, which has had its own night by
 * then, and on the 404, which has a picture of its own.
 */
export function SiteFooter({ picture = true }: { picture?: boolean }) {
  return (
    <footer>
      {/* out of sight on an ink page, but still there: the footer mustn't move when the theme is turned over in it */}
      {picture && (
        <div data-night-edge className="-mt-16 sm:-mt-20 [html.dark_&]:invisible">
          <Dusk />
        </div>
      )}
      <div className="dark relative overflow-clip bg-[rgb(9_14_28)] text-foreground">
        {picture && (
          <>
            {/* the sky it was cut from, over the ink of the engraving */}
            <div aria-hidden className="pointer-events-none absolute inset-0 z-1 bg-[linear-gradient(rgb(20_38_84),rgb(16_29_62)_46%,rgb(9_14_28))] mix-blend-screen opacity-70" />
            <picture>
              <source media="(max-width: 700px)" srcSet="/art/night-small.avif" width={1500} height={1218} />
              <img
                src="/art/night.avif"
                width={2560}
                height={1312}
                loading="lazy"
                alt="A winter night. A small house with one window lit, bare trees, and a hare sitting on a hill against a very large moon. Her tracks lead up to her from the corner."
                className="block h-auto w-full opacity-95 select-none max-sm:-mx-[14%] max-sm:w-[128%] max-sm:max-w-none"
                draggable={false}
              />
            </picture>
          </>
        )}
        <div className={`relative z-2 mx-auto ${picture ? "-mt-[clamp(0px,2.2vw,44px)]" : "mt-0"} flex w-full max-w-[1320px] flex-wrap items-end justify-between gap-x-10 gap-y-7 px-6 ${picture ? "pt-6" : "pt-24 sm:pt-32"} pb-9 sm:px-10 sm:pb-11`}>
          <div>
            <p className="font-(family-name:--font-host) text-[28px] leading-8 font-semibold tracking-[-0.04em]">{LIBRARY_NAME}</p>
            <p className="mt-1.5 text-[14px] leading-6 text-muted-foreground">Made by{" "}
              <a href={AUTHOR.href} className="link-ink">
                {AUTHOR.name}
              </a>
              , free to copy.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-7 gap-y-1 text-[14px] max-sm:w-full max-sm:gap-x-5">
            {links.map(([label, href]) => (
              <a key={href} href={href} className="quiet inline-flex h-11 items-center rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring">
                {label}
              </a>
            ))}
            <span className="max-sm:ml-auto">
              <ThemeToggle />
            </span>
          </nav>
        </div>
      </div>
    </footer>
  );
}
