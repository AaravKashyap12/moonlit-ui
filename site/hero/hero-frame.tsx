import { ArrowDown, ArrowRight } from "lucide-react";
import { HandUnderline } from "@/site/hand";
import { CopyLine } from "@/site/copy-line";
import { Ask } from "@/site/home/ask";
import { EverydayFirst } from "@/site/home/everyday-first";
import { HomeFooter } from "@/site/home/footer";
import { Nightfall } from "@/site/home/nightfall";
import { Opening } from "@/site/home/opening";
import { Pieces } from "@/site/home/pieces";
import { Questions } from "@/site/home/questions";
import { Sponsors } from "@/site/home/sponsors";
import { Tracks, Way } from "@/site/home/tracks";
import { Nav } from "@/site/nav";
import { installCommand } from "@/site/prompt";
import styles from "./hero-frame.module.css";

/**
 * The home page is one winter's day, read from the top down, with nothing
 * ruled between its parts. Ink runs out from behind the headline into the snow
 * on a pamphlet, which rises over the fold and opens as the reader scrolls. A
 * hare's tracks lead off its cover and down the page, past a tray of everyday
 * parts, a sentence to give your agent and three things to pick up. Then it
 * gets dark: the parts are at work on a table as night comes over them, and
 * the page stays dark until the hare, on a hill, looking at the moon.
 *
 * The words are legible from the first paint. Only the pencil rule under
 * "beautifully" draws, once, in CSS.
 */
export function HeroFrame({ art }: { art: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <Nav current="home" />
      <main id="main">
        <section className="relative isolate">
          {/* the ink lies behind the words and the pamphlet both, and runs out below them */}
          <div className="absolute inset-x-0 top-0 -z-10 h-[175svh]">{art}</div>

          {/* data-ink-clear: the print opens its clear water around these children. The height leaves room for the
              whole moon on the pamphlet: it should be up on the first screen */}
          <div data-ink-clear className="mx-auto flex h-[max(512px,65svh)] max-sm:h-[560px] w-full max-w-[1320px] flex-col items-center justify-center px-6 pt-[72px] text-center sm:px-10">
            <h1 className="display text-[clamp(50px,8.1vw,124px)] leading-[0.99]">
              Small things,
              <br />
              made{" "}
              <span className="whitespace-nowrap">
                {/* the underline spans the word itself, not its full stop */}
                <span className={styles.editorial}>
                  beautifully
                  <HandUnderline pathClassName={styles.rule} className="absolute -bottom-[0.06em] -left-[3%] h-[0.24em] w-[100%] text-foreground/55" />
                </span>
                .
              </span>
            </h1>
            <p className="lede mt-6 text-foreground/75 max-md:max-w-[50ch] md:whitespace-nowrap">
              Free, open-source React components, finished like a well-made book. <br className="max-sm:hidden" />
              They drop straight into shadcn and Tailwind projects.
            </p>
            <div className="mt-7 flex items-center gap-3 max-sm:w-full max-sm:flex-col">
              <a
                href="/components"
                className="group/cta inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-foreground pr-5 pl-6 text-[15px] font-medium whitespace-nowrap text-background shadow-[0_1px_2px_rgb(0_0_0/0.12),0_10px_24px_-10px_rgb(0_0_0/0.4)] outline-none quiet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring active:scale-[0.97] max-sm:w-full"
              >
                Browse components
                <ArrowRight aria-hidden className="size-4 drift group-hover/cta:translate-x-0.5" />
              </a>
              {/* the pamphlet below, as a command */}
              <CopyLine value={installCommand("folio")} className="max-w-full max-sm:hidden [&>*]:h-12 [&>*]:rounded-full [&>*]:pr-4 [&>*]:pl-5" />
              <a
                href="#ask"
                className="group/ask inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-medium whitespace-nowrap text-foreground outline-none quiet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring active:scale-[0.97] sm:hidden"
              >
                Ask your agent
                <ArrowDown aria-hidden className="size-4" />
              </a>
            </div>
            <p className="mt-3 font-editorial text-[15px] leading-5 text-foreground/65 italic max-sm:hidden">The command adds the pamphlet below.</p>
          </div>
          <Opening />
        </section>

        <Tracks className="isolate pt-32 pb-28 sm:pt-44 sm:pb-40">
          {/* off the cover, over the everyday parts in one leap, round the outside of the sentence, and in towards the recording */}
          <Way at={[0.66, 0.002]} />
          <EverydayFirst />
          <div className="h-40 sm:h-56" />
          <Ask />
          <div className="relative h-40 sm:h-60">
            <Way at={[0.8, 0.5]} phone="out" />
            <Way at={[0.86, 0.12]} phone="in" />
            <Way at={[0.3, 0.86]} phone="in" leap />
          </div>
          <Pieces />
        </Tracks>

        <Nightfall />

        <div className="dark relative bg-background text-foreground">
          <Sponsors />
          <Questions />
        </div>
      </main>
      {/* night fell over the everyday parts */}
      <HomeFooter dusk={false} />
    </div>
  );
}
