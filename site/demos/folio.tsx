"use client";

import { useEffect, useState } from "react";
import { Button } from "@/registry/moonlit/button";
import { Checkbox } from "@/registry/moonlit/checkbox";
import { Folio, FolioPage } from "@/registry/moonlit/folio";
import { cn } from "@/lib/utils";
import { part } from "@/site/parts/folio";
import type { Demo } from "./types";

/* ------------------------------------------------------------- engravings */

/* Drawn in code by tools/art, and filed as pictures so they are on the page with it. */
type Plate = "cover" | "back" | "lantern" | "table-left" | "table-right" | "blanket" | "candle";

/** One plate in the ink that suits the stock. The stock not in use is never fetched: a lazy picture that isn't shown stays where it is. */
function Impression({ name, night }: { name: Plate; night: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/art/folio-${name}${night ? "-night" : ""}.avif`}
      loading="lazy"
      alt=""
      draggable={false}
      className={cn("absolute inset-0 size-full select-none", night ? "hidden dark:block" : "block dark:hidden")}
    />
  );
}

/** A full-page engraving, in the ink that suits the stock. */
function Engraving({ name, alt }: { name: Plate; alt?: string }) {
  return (
    <div role={alt ? "img" : undefined} aria-label={alt} aria-hidden={alt ? undefined : true} className="absolute inset-0">
      <Impression name={name} night={false} />
      <Impression name={name} night />
    </div>
  );
}

const Italic = ({ size, className, children }: { size: number; className?: string; children: React.ReactNode }) => (
  <p className={cn("font-(family-name:--moon-font-editorial) italic text-balance", className)} 
    // one optical size at every page width, so a line breaks in the same place in a thumbnail as on the page
    style={{ fontSize: `${size}cqw`, lineHeight: size > 14 ? 0.92 : 1.06, letterSpacing: size > 14 ? "-0.035em" : "-0.015em", fontVariationSettings: `"opsz" ${size > 9 ? 72 : 30}` }}
  >
    {children}
  </p>
);

const text = "text-[3.9cqw] leading-[5.7cqw]";
const small = "text-[3.6cqw] leading-[5.2cqw]";

function Number({ n, x, y }: { n: number; x: number; y: number }) {
  return (
    <span aria-hidden className="absolute -translate-x-1/2 tabular-nums text-[3.6cqw] leading-none" style={{ left: `${x}cqw`, top: `${y}cqh` }}>
      {n}
    </span>
  );
}

/* -------------------------------------------------------------- catalogue */

const goods: [string, string, string][] = [
  ["Paper lantern", "40 cm", "£64.00"],
  ["Jug", "1.2 litres", "£48.00"],
  ["Beaker", "Set of two", "£26.00"],
  ["Mixing bowl", "28 cm", "£72.00"],
  ["Candlestick", "Turned ash", "£38.00"],
  ["Bottle", "0.7 litres", "£34.00"],
  ["Star blanket", "130 × 180 cm", "£185.00"],
];

// the window in the cover sits exactly over the lantern on page 3 (MOON in tools/art/folio-art.ts)
const moon = { x: 0.37, y: 0.325, r: 0.165 };

export function Catalogue(props: Partial<React.ComponentProps<typeof Folio>>) {
  return (
    <Folio label="Ferrow winter catalogue" {...props}>
      <FolioPage title="Cover" stock="cover" cut={moon}>
        <Engraving name="cover" alt="A snowed-in house at night with one window lit, and a round hole in the paper where the moon should be." />
        <div className="absolute inset-x-[8cqw] bottom-[7.4cqw] text-(--folio-ink) dark:text-(--folio-stock)">
          <Italic size={23} className="-ml-[0.8cqw]">Winter</Italic>
          <p className={cn("mt-[2.4cqw]", small)}>Ferrow &amp; Co. No. 14</p>
        </div>
      </FolioPage>

      <FolioPage title="The light is on">
        <div className="absolute inset-x-[9cqw] bottom-[9cqw]">
          <Italic size={11} className="whitespace-nowrap">
            The light is
            <br /> on. Come in
            <br /> out of the cold.
          </Italic>
          <p className={cn("mt-[4.4cqw] max-w-[66cqw] text-pretty", text)}>
            Seven things for the dark end of the year, made in small runs and meant to be used every evening until March.
          </p>
        </div>
      </FolioPage>

      <FolioPage title="Paper lantern">
        <Engraving name="lantern" alt="The moon turns out to be a round paper lantern, hanging in a dark room." />
        <div className="absolute inset-x-[9cqw] top-[103cqw] grid grid-cols-[6cqw_1fr_auto] items-baseline">
          <span className={cn("tabular-nums", text)}>1</span>
          <Italic size={8.4}>Paper lantern</Italic>
          <p className={cn("tabular-nums", text)}>£64.00</p>
          <p className={cn("col-span-2 col-start-2 mt-[2cqw] max-w-[64cqw] text-pretty", text)}>Mulberry paper over a wire hoop. It folds flat, and it is never quite round.</p>
        </div>
      </FolioPage>

      <FolioPage title="The long table">
        <Engraving name="table-left" alt="An engraved jug, a beaker and half of a wide bowl on a long table." />
        <div className="absolute inset-x-[9cqw] top-[10cqw]">
          <Italic size={13} className="max-w-[60cqw]">
            For the long table
          </Italic>
        </div>
        <Number n={2} x={21} y={76} />
        <Number n={3} x={56.5} y={76} />
        <p className={cn("absolute bottom-[9cqw] left-[9cqw] max-w-[74cqw] text-pretty", text)}>
          Thrown and turned in Ferrow, in pairs, so there is always one on the table and one in the sink.
        </p>
      </FolioPage>

      <FolioPage title="The long table, continued">
        <Engraving name="table-right" alt="The other half of the bowl, a lit candle in a turned stick, and a bottle." />
        <Number n={4} x={8} y={76} />
        <Number n={5} x={47} y={76} />
        <Number n={6} x={77.5} y={76} />
        <p className={cn("absolute right-[9cqw] bottom-[9cqw] left-[9cqw] text-pretty", text)}>
          <span className="block max-w-[74cqw]">The bowl is glazed inside only. The candlestick is ash from a tree that came down in the January storm.</span>
        </p>
      </FolioPage>

      <FolioPage title="Prices">
        <div className="absolute inset-x-[9cqw] top-[10cqw]">
          <Italic size={13}>What it all costs</Italic>
        </div>
        <ul className="absolute inset-x-[9cqw] bottom-[9cqw]">
          {goods.map(([name, note, price], i) => (
            <li key={name} className={cn("grid grid-cols-[6cqw_1fr_auto] border-t-[0.5px] border-current/25 py-[2.35cqw]", text)}>
              <span className="tabular-nums text-muted-foreground">{i + 1}</span>
              <span>
                {name} <span className="text-muted-foreground">{note}</span>
              </span>
              <span className="tabular-nums">{price}</span>
            </li>
          ))}
        </ul>
      </FolioPage>

      <FolioPage title="Star blanket" stock="cover">
        <Engraving name="blanket" alt="A knitted blanket, close to, with rows of eight-petalled stars." />
        <div className="bg-(--folio-stock) absolute bottom-[9cqw] left-[9cqw] w-[52cqw] p-[4.4cqw]">
          <div className="flex items-baseline justify-between">
            <Italic size={7}>Star blanket</Italic>
            <span className={cn("tabular-nums", small)}>7</span>
          </div>
          <p className={cn("mt-[1.6cqw]", small)}>Undyed wool, two yarns. £185.00</p>
        </div>
      </FolioPage>

      <FolioPage title="Back cover">
        <Engraving name="back" alt="The same snow, further along, with no one in it." />
        <div className={cn("text-(--folio-ink) dark:text-(--folio-stock) absolute inset-x-[7cqw] bottom-[7cqw] flex items-end justify-between", small)}>
          <p>
            Ferrow &amp; Co.
            <br />4 Mill Lane, Ferrow
          </p>
          <p className="text-right">
            Drawn and printed by
            <br />
            Northfield Studio
          </p>
        </div>
      </FolioPage>
    </Folio>
  );
}

/* --------------------------------------------------------------- handover */

const checks = ["Cover and back cover", "Pages 2 to 7", "Prices, against the shop", "Paper stock, both weights"];

function Handover() {
  const [done, setDone] = useState([true, true, false, false]);
  return (
    <Folio label="Winter catalogue, handover notes">
      <FolioPage title="Handover" stock="cover">
        <div className="absolute inset-0 flex flex-col justify-between bg-[#38332e] p-[9cqw] text-[#f3efe6] selection:bg-white/25 selection:text-[#f3efe6] dark:bg-[#2b2927] dark:text-(--folio-ink)">
          <p className={text}>Northfield Studio</p>
          <div>
            <Italic size={19}>Handover</Italic>
            <p className={cn("mt-[6cqw]", text)}>
              Winter catalogue
              <br />
              for Ferrow &amp; Co.
            </p>
          </div>
        </div>
      </FolioPage>
      <FolioPage title="What you have">
        <div className="absolute inset-[9cqw]">
          <Italic size={11}>What you have</Italic>
          <p className={cn("mt-[6cqw] text-pretty", text)}>Eight pages, with a window in the cover. The press files, the engravings on their own, and this note.</p>
          <p className={cn("mt-[4cqw] text-pretty", text)}>The engravings are drawn at twice their printed size. Please don&rsquo;t enlarge them past that; the lines start to show their corners.</p>
        </div>
      </FolioPage>
      <FolioPage title="Before it goes to press">
        <div className="absolute inset-[9cqw]">
          <Italic size={11}>Before it goes to press</Italic>
          <ul className="mt-[7cqw]">
            {checks.map((c, i) => (
              <li key={c} className="border-t-[0.5px] border-current/25 py-[2.6cqw]">
                <label className={cn("flex cursor-pointer items-center gap-[3cqw]", text)}>
                  <Checkbox checked={done[i]} onCheckedChange={(v) => setDone((d) => d.map((x, j) => (j === i ? v === true : x)))} />
                  {c}
                </label>
              </li>
            ))}
          </ul>
          <p className={cn("absolute bottom-0 text-muted-foreground", small)}>
            {done.filter(Boolean).length} of {checks.length} checked
          </p>
        </div>
      </FolioPage>
      <FolioPage title="Dates">
        <div className="absolute inset-[9cqw]">
          <Italic size={11}>Dates</Italic>
          <dl className="mt-[7cqw]">
            {[
              ["9 Nov", "Files to the printer"],
              ["13 Nov", "Wet proof, at the press"],
              ["20 Nov", "2,000 copies to Ferrow"],
              ["23 Nov", "In the post"],
            ].map(([d, w]) => (
              <div key={d} className={cn("grid grid-cols-[20cqw_1fr] border-t-[0.5px] border-current/25 py-[2.6cqw]", text)}>
                <dt className="tabular-nums text-muted-foreground">{d}</dt>
                <dd>{w}</dd>
              </div>
            ))}
          </dl>
        </div>
      </FolioPage>
      <FolioPage title="Invoice" stock="cover">
        <div className="absolute inset-[9cqw] flex flex-col justify-between">
          <Italic size={11}>And the invoice</Italic>
          <div>
            <p className={cn("text-muted-foreground", text)}>INV-2041</p>
            <p className="mt-[1cqw] tabular-nums text-[13cqw] leading-none tracking-[-0.045em]">£4,800.00</p>
            <p className={cn("mt-[4cqw]", text)}>
              Due 14 Dec 2026.{" "}
              <a className="link-ink" href="#INV-2041" onClick={(e) => e.preventDefault()}>
                Open the invoice
              </a>
            </p>
          </div>
        </div>
      </FolioPage>
      <FolioPage title="Back cover">
        <p className={cn("absolute bottom-[9cqw] left-[9cqw]", text)}>
          Thank you.
          <br />
          <span className="text-muted-foreground">hello@northfield.studio</span>
        </p>
      </FolioPage>
    </Folio>
  );
}

/* ------------------------------------------------------------- invitation */

function Invitation() {
  const [coming, setComing] = useState<boolean | null>(null);
  return (
    <Folio label="Invitation to the winter supper" maxPageWidth={320}>
      <FolioPage title="Winter supper" stock="cover">
        <Engraving name="candle" alt="A lit candle in a turned candlestick." />
      </FolioPage>
      <FolioPage>
        <Italic size={7.4} className="absolute bottom-[9cqw] left-[9cqw] max-w-[58cqw]">
          Before the year goes, sit down with us for an evening.
        </Italic>
      </FolioPage>
      <FolioPage title="Come to supper" stock="cover">
        <div className="absolute inset-[9cqw] flex flex-col justify-between">
          <Italic size={17}>Come to supper</Italic>
          <div>
            <p className={text}>
              Friday 18 December, half past seven
              <br />4 Mill Lane, Ferrow
            </p>
            <p className={cn("mt-[3cqw] text-pretty", text)}>One long table, seven candles, and the first copies of the catalogue. Bring a coat for the walk back.</p>
            <div className="mt-[7cqw] flex flex-wrap items-center gap-2">
              <Button size="sm" variant={coming ? "primary" : "secondary"} aria-pressed={coming === true} onClick={() => setComing(true)}>
                I&rsquo;ll be there
              </Button>
              <Button size="sm" variant="ghost" aria-pressed={coming === false} onClick={() => setComing(false)}>
                Can&rsquo;t make it
              </Button>
            </div>
          </div>
        </div>
      </FolioPage>
      <FolioPage title="Back">
        <p className={cn("absolute bottom-[9cqw] left-[9cqw]", small)}>Northfield Studio with Ferrow &amp; Co.</p>
      </FolioPage>
    </Folio>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "handover") return <Handover />;
  if (state === "invitation") return <Invitation />;
  return <Catalogue />;
}

/** Tile: the shut catalogue. The cover opens, shows that the moon was a lantern, and falls shut. */
function Tile({ run }: { run: number }) {
  const [page, setPage] = useState(1);
  useEffect(() => {
    if (!run) return;
    setPage(2);
    const t = window.setTimeout(() => setPage(1), 1900);
    return () => window.clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[260px]">
      <Catalogue page={page} controls={false} maxPageWidth={112} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
