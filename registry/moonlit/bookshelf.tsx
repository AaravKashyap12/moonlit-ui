"use client";

import { BookOpen, Gift } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Told } from "./count";
import { Slider } from "./slider";
import "./moonlit.css";
import "./block.css";
import "./bookshelf.css";

/*
 * The books you own and haven’t read.
 *
 * Reading apps count what you have finished, and ask you to beat it. This is the other pile. It stands on the shelf in
 * the order you would get to it, each spine as thick as the book, and the years are marked along the edge, because at
 * so many pages a night that is where they come. Read a little more and the years move along. Give some away and they
 * move further.
 */

export type Book = {
  id: string;
  title: string;
  pages: number;
  /** When it came home, such as 2019-05. */
  since?: string;
  /** The colour of its cloth. */
  cloth?: string;
};
export type BookshelfProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** In the order you mean to read them. */
  books?: Book[];
  /** Pages a night. */
  defaultPace?: number;
  /** How many you buy in a month. */
  buys?: number;
  /** What has waited this many years is offered to be given away. */
  years?: number;
  now?: Date;
  onChange?: (shelf: { order: string[]; given: string[]; pace: number }) => void;
  locale?: string;
};

const DAY = 864e5;
const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const many = (n: number) => NUMBERS[n] ?? String(n);
/* cloth, and the ink that can be read on it. A book has the colour it has, light or dark */
const CLOTH: [string, string][] = [["#2f4a6d", "#f1ead8"], ["#a23b2d", "#f6ecd9"], ["#c9973f", "#2a2112"], ["#3f6b57", "#f1ead8"], ["#26282e", "#e9e2d0"], ["#ddd2b8", "#2c2a25"], ["#4a6985", "#fbf7ec"], ["#a5502f", "#fbf1e2"], ["#7a4a63", "#f6ead9"], ["#8a8f5a", "#1f2114"]];
/** The same book is always as tall, and leans as much or as little. */
const odd = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);

/** The unread books, and when you will have read them. */
export function Bookshelf({ books = SAMPLE_BOOKS, defaultPace = 18, buys = 2, years = 5, now = new Date(2027, 0, 5), onChange, locale = "en-GB", className, ...props }: BookshelfProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const [order, setOrder] = useState(() => books.map((b) => b.id));
  const [pace, setPace] = useState(defaultPace);
  const [held, setHeld] = useState(false);
  const [given, setGiven] = useState<string[]>([]);
  /** Lifted out, and not yet off the shelf. */
  const [going, setGoing] = useState<string[]>([]);
  const [lit, setLit] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const shelf = useRef<HTMLDivElement>(null);
  const before = useRef<Map<string, { x: number; y: number; width: number }> | null>(null);
  const [spot, setSpot] = useState({ x: 0, y: 0 });

  const all = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);
  const list = order.map((i) => all.get(i)).filter((b): b is Book => !!b);
  const left = list.filter((b) => !given.includes(b.id) && !going.includes(b.id));
  /* the night each one is finished */
  const ends = useMemo(() => {
    const out = new Map<string, Date>();
    let pages = 0;
    for (const b of list) {
      if (given.includes(b.id) || going.includes(b.id)) continue;
      pages += b.pages;
      out.set(b.id, new Date(now.getTime() + (pages / pace) * DAY));
    }
    return out;
  }, [list, given, going, pace, now]);
  const done = left.length ? ends.get(left[left.length - 1].id)! : now;
  const months = (d: Date) => (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth();
  const reads = (pace * 30.4) / (list.reduce((n, b) => n + b.pages, 0) / Math.max(1, list.length));
  const old = list.filter((b) => b.since && Number(b.since.slice(0, 4)) <= now.getFullYear() - years - 1 && !given.includes(b.id) && !going.includes(b.id));

  /* the first book you would finish in each year has the year under it */
  const marks = new Map<string, number>();
  let seen = now.getFullYear();
  for (const b of left) {
    const y = ends.get(b.id)!.getFullYear();
    if (y > seen) marks.set(b.id, (seen = y));
  }

  /* when books leave, or one is moved, the others close up from where they stood */
  const places = () => {
    const s = shelf.current!.getBoundingClientRect();
    return new Map([...shelf.current!.querySelectorAll<HTMLElement>("[data-book]")].map((el) => {
      const r = el.getBoundingClientRect();
      return [el.dataset.book!, { el, x: r.x - s.x, y: r.y - s.y, width: r.width }];
    }));
  };
  const remember = () => {
    if (!shelf.current) return;
    before.current = places();
    // a shelf that is emptied stays on the wall
    shelf.current.style.minHeight = `${shelf.current.offsetHeight}px`;
  };
  useEffect(() => {
    let wide = shelf.current?.offsetWidth ?? 0;
    const watch = new ResizeObserver(() => {
      const w = shelf.current?.offsetWidth ?? 0;
      if (shelf.current && w !== wide) shelf.current.style.minHeight = "";
      wide = w;
    });
    if (shelf.current) watch.observe(shelf.current);
    return () => watch.disconnect();
  }, []);
  useLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    if (!from || reduced) return;
    places().forEach((b, key) => {
      const a = from.get(key);
      const el = b.el;
      if (!b.width) return;
      if (!a?.width) return void el.animate([{ translate: "0 -46px", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: 520, delay: 260, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)", fill: "backwards" });
      if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 1) return;
      // to another shelf it goes by way of the air, and not through its neighbours
      el.animate(Math.abs(a.y - b.y) > 20 ? [{ opacity: 0, translate: `${a.x > b.x ? 22 : -22}px 0` }, { opacity: 1, translate: "0 0" }] : [{ translate: `${a.x - b.x}px 0` }, { translate: "0 0" }], { duration: 620, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" });
    });
  }, [given, order, reduced]);
  useEffect(() => {
    if (!going.length) return;
    const t = setTimeout(
      () => {
        remember();
        setGiven((g) => [...g, ...going]);
        setGoing([]);
      },
      reduced ? 0 : 330 + going.length * 26,
    );
    return () => clearTimeout(t);
  }, [going, reduced]);

  const tell = (part: Partial<{ order: string[]; given: string[]; pace: number }>) => onChange?.({ order, given, pace, ...part });
  const give = (ids: string[]) => {
    setPicked(null);
    setLit(null);
    setGoing(ids);
    tell({ given: [...given, ...ids] });
  };
  const back = () => {
    remember();
    setGiven([]);
    setGoing([]);
    tell({ given: [] });
  };
  const look = (b: Book, el: HTMLElement) => {
    const [r, s] = [el.getBoundingClientRect(), shelf.current!.getBoundingClientRect()];
    setLit(b.id);
    setSpot({ x: Math.min(s.width - 106, Math.max(106, r.x + r.width / 2 - s.x)), y: r.bottom - s.y - 16 });
  };

  const month = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
  const some = given.length + going.length > 0;
  const count = left.length;
  const first = count ? `is when you’d have read the ${count} you own.` : "is when you’d have read them all.";
  const rate = Math.round(reads * 10) / 10;
  const second = some ? `${(given.length + going.length === 1 ? "One" : many(given.length + going.length)).replace(/^./, (c) => c.toUpperCase())} given away.` : buys >= reads ? `But you buy ${many(buys)} a month and read ${rate}, so in truth it’s never.` : `That is if you buy no more. You buy ${many(buys)} a month, and read ${rate}.`;
  const shown = lit ? all.get(lit) : undefined;
  const chosen = picked ? all.get(picked) : undefined;
  return (
    <section data-slot="moon-bookshelf" aria-label="Books you haven’t read" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-3 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={months(done)}
          ms={held ? 0 : 1000}
          format={(n) => month.format(new Date(now.getFullYear(), now.getMonth() + Math.round(n), 1))}
          said={`${month.format(done)} ${first} ${second}`}
          action={
            (some || old.length > 0) && (
              <Button size="sm" variant={some ? "secondary" : "primary"} register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => (some ? back() : give(old.map((b) => b.id)))}>
                {some ? "Put them back" : `Give away the oldest ${many(old.length)}`}
              </Button>
            )
          }
        >
          {first}
          <span className="block">{second}</span>
        </Told>

        <div
          ref={shelf}
          role="group"
          aria-label="The books, in the order you’d read them. The left and right arrows go from one to the next."
          className="moon-shelf mt-4"
          onPointerLeave={() => setLit(null)}
          onKeyDown={(e) => {
            const by = { ArrowLeft: -1, ArrowRight: 1, Home: -999, End: 999 }[e.key];
            if (!by) return;
            e.preventDefault();
            const els = [...e.currentTarget.querySelectorAll<HTMLElement>("span:not([hidden]) > [data-book]")];
            els[Math.min(els.length - 1, Math.max(0, els.indexOf(document.activeElement as HTMLElement) + by))]?.focus();
          }}
        >
          {list.map((b) => {
            const o = odd(b.title);
            const [cloth, ink] = b.cloth ? [b.cloth, "#fff"] : CLOTH[o % CLOTH.length];
            const thick = Math.round(9 + b.pages / 27);
            const out = going.indexOf(b.id);
            const year = marks.get(b.id);
            return (
              <span key={b.id} className="relative" hidden={given.includes(b.id)}>
                <button
                  type="button"
                  data-book={b.id}
                  data-going={out >= 0 ? "" : undefined}
                  data-lit={lit === b.id || picked === b.id ? "" : undefined}
                  aria-pressed={picked === b.id}
                  aria-label={`${b.title}, ${b.pages} pages${ends.has(b.id) ? `. You’d finish it in ${month.format(ends.get(b.id))}` : ""}`}
                  tabIndex={(picked ?? left[0]?.id) === b.id ? 0 : -1}
                  className="moon-shelf-book"
                  style={{ "--w": `${thick}px`, "--h": `${tall(b)}px`, "--type": `${type(b).toFixed(1)}px`, "--cloth": cloth, "--ink": ink, "--lean": o % 11 === 4 ? "1.6deg" : "0deg", "--k": Math.max(0, out) } as React.CSSProperties}
                  onPointerEnter={(e) => e.pointerType === "mouse" && look(b, e.currentTarget)}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && look(b, e.currentTarget)}
                  onBlur={() => setLit(null)}
                  onClick={() => setPicked((p) => (p === b.id ? null : b.id))}
                >
                  <span className="moon-shelf-spine">{thick > 14 && <span aria-hidden>{b.title}</span>}</span>
                </button>
                {year && (
                  <motion.span layoutId={reduced ? undefined : `${id}-${year}`} transition={{ duration: held ? 0.22 : 0.6, ease: [0.2, 0.8, 0.12, 1] }} aria-hidden className="moon-shelf-year">
                    {year}
                  </motion.span>
                )}
              </span>
            );
          })}
          {shown && !going.length && (
            <span aria-hidden className="moon-say moon-shelf-say" style={{ left: spot.x, top: spot.y }}>
              <span className="block font-[560] text-foreground">{shown.title}</span>
              <span className="block text-muted-foreground tabular-nums">
                {shown.pages} pages{shown.since ? `. Yours since ${shown.since.slice(0, 4)}` : ""}. Finished in {month.format(ends.get(shown.id) ?? now)}
              </span>
            </span>
          )}
        </div>
      </div>

      <div className="moon-panel mt-[5px] px-4 pt-3.5 pb-4 @[560px]:px-5">
        {/* both are always here, one over the other, so that nothing under it moves when a book is taken down */}
        <div className="grid [&>*]:[grid-area:1/1]">
        {chosen && (
          <div className="moon-arrive flex flex-wrap content-center items-center gap-x-4 gap-y-2.5">
            <p className="min-w-0 flex-1 basis-[200px]">
              <span className="text-[14px]/[20px] font-[570]">{chosen.title}</span>
              <span className="block text-[12.5px]/[17px] text-muted-foreground tabular-nums">{chosen.pages} pages, or {Math.max(1, Math.round(chosen.pages / pace))} nights</span>
            </p>
            <span className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                register={false}
                disabled={left[0]?.id === chosen.id}
                onClick={() => {
                  remember();
                  const next = [chosen.id, ...order.filter((i) => i !== chosen.id)];
                  setOrder(next);
                  setPicked(null);
                  tell({ order: next });
                }}
              >
                <BookOpen /> Read it next
              </Button>
              <Button variant="secondary" size="sm" register={false} onClick={() => give([chosen.id])}>
                <Gift /> Give it away
              </Button>
            </span>
          </div>
        )}
          <div inert={!!chosen} className={cn(chosen && "invisible")}>
            <Slider label="Pages a night" min={5} max={60} value={pace} ticks={{ minor: 1, major: 5 }} onValueChange={(v) => (setHeld(true), setPace(v), tell({ pace: v }))} onValueCommitted={() => setHeld(false)} />
          </div>
        </div>
      </div>
    </section>
  );
}

const tall = (b: Book) => 118 + (odd(b.title) % 7) * 6;
/** As large as fits down the spine. */
const type = (b: Book) => Math.max(7.5, Math.min(10.5, (tall(b) - 32) / (b.title.length * 0.545)));

/* ---- a sample shelf. Nobody has written any of these ---- */
export const SAMPLE_BOOKS: Book[] = [
  "Salt and Other Weather|312|2025-11", "The Last Ferry but One|248|2026-02", "How to Fold a Map|176|2019-05", "A Long Way for Bread|388|2026-06", "Nine Lighthouses|264|2017-09", "The Understudy’s Year|296|2024-03",
  "On Being Early|142|2026-08", "The Harbour Accounts|524|2015-12", "Small Hours, Large Dog|228|2026-10", "Letters to a Plumber|196|2020-12", "What the River Kept|341|2023-07", "A History of Tuesday|602|2016-04",
  "The Glass Allotment|274|2025-01", "Everybody’s Umbrella|188|2022-05", "The Quiet Carriage|316|2026-04", "Bees in the Post|152|2024-09", "Low Water|236|2018-08", "The Cartographer’s Lunch|412|2021-03",
  "Seven Winters|468|2014-11", "The Weight of Keys|254|2025-08", "An Orchard, Mostly|208|2023-10", "Night Bus to Anywhere|332|2026-01", "The Art of Leaving Parties|164|2019-12", "Under the Same Kettle|286|2024-12",
  "Concrete and Wrens|378|2022-02", "The Second Violin|302|2025-05", "Notes on Rust|134|2020-06", "The Island Has a Bank Holiday|246|2026-07", "Marmalade, a Biography|218|2021-12", "The Slow Post|356|2017-02",
  "Two Chairs|122|2026-09", "A Field Guide to Fog|292|2023-04", "The Clockmaker’s Sister|434|2018-03", "Borrowed Ladders|204|2025-10", "The Year Without Shoes|268|2024-06", "Almost Lisbon|324|2022-11",
  "Rain on the Good Side|182|2026-05", "The Potter’s Error|276|2020-02", "Forty Kinds of Quiet|344|2023-01", "The Ministry of Small Repairs|486|2016-10", "Goose Street|232|2025-03", "A Drawer of String|158|2021-08",
].map((s, i) => {
  const [title, pages, since] = s.split("|");
  return { id: String(i), title, pages: Number(pages), since };
});
