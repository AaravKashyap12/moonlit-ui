import { ThemeToggle } from "@/registry/moonlit/theme-toggle";
import { AUTHOR, ISSUES_URL, LIBRARY_NAME, SOURCE_URL, SPONSOR_URL } from "@/site/config";
import { Dusk } from "@/site/home/dusk";

/** Only links with a real destination are drawn. */
const links = (
  [
    ["Components", "/components"],
    ["For agents", "/agents"],
    ["About", "/about"],
    ["GitHub", SOURCE_URL],
    ["Sponsor", SPONSOR_URL && "/sponsor"],
    ["Help make it", SOURCE_URL && `${SOURCE_URL}/blob/main/CONTRIBUTING.md`],
    ["Report an issue", ISSUES_URL],
    ["MIT licence", SOURCE_URL && `${SOURCE_URL}/blob/main/LICENSE`],
  ] as [string, string][]
).filter(([, href]) => href);

/**
 * The end of the walk. The tracks that crossed the page come up out of the
 * corner of the picture, over the hill, to the hare, who has stopped to look
 * at the moon. An engraving, made by tools/art/night.html in the same hand as
 * the pamphlet at the top; what is needed at the foot of a page sits on the
 * dark ground under the hill.
 *
 * It is pale ink, so it is always on a dark ground. On a paper page night comes
 * just before it (`dusk`); the home page has had its own by then.
 */
export function HomeFooter({ dusk = true, picture = true }: { dusk?: boolean; /** Off where the page has ended on a picture of its own. */ picture?: boolean }) {
  return (
    <footer>
      {/* out of sight on an ink page, but still there: the footer mustn't move when the theme is turned over in it */}
      {dusk && (
        <div data-night-edge className="-mt-16 sm:-mt-20 [html.dark_&]:invisible">
          <Dusk />
        </div>
      )}
      <div className="dark relative overflow-clip bg-[rgb(9_14_28)] text-foreground">
        {/* the sky it was cut from, over the ink of the engraving */}
        {picture && <div aria-hidden className="pointer-events-none absolute inset-0 z-1 bg-[linear-gradient(rgb(20_38_84),rgb(16_29_62)_46%,rgb(9_14_28))] mix-blend-screen opacity-70" />}
        {picture && <picture>
          <source media="(max-width: 700px)" srcSet="/art/night-small.avif" width={1500} height={1218} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/night.avif"
            width={2560}
            height={1312}
            loading="lazy"
            alt="A winter night. A small house with one window lit, bare trees, and a hare sitting on a hill against a very large moon. Her tracks lead up to her from the corner."
            className="block h-auto w-full opacity-95 select-none max-sm:-mx-[14%] max-sm:w-[128%] max-sm:max-w-none"
            draggable={false}
          />
        </picture>}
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
