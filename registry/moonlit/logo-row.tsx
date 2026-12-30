"use client";

import { Slider } from "@base-ui/react/slider";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./block.css";
import "./logo-row.css";

/*
 * A row of logos that answers a question.
 *
 * “Trusted by” is five giants in grey, and what the person reading it wants to know is whether anybody like them uses
 * it. So the logos stand on a ruler, by how many people work there, from one to ten thousand. Say how many you are,
 * and the ones about your size light up, with what they use it for. If there aren’t any, it says that too.
 */

export type LogoCustomer = {
  id: string;
  name: string;
  /** The mark, drawn in currentColor. */
  mark?: React.ReactNode;
  /** How many people work there. */
  people: number;
  since?: string;
  /** What they use it for, in a few words. */
  uses?: string;
  href?: string;
};
export type LogoRowProps = Omit<React.ComponentProps<"section">, "children" | "onChange"> & {
  customers?: LogoCustomer[];
  /** How many they are, to begin with. */
  defaultPeople?: number;
  onPeopleChange?: (people: number) => void;
  /** Within so many times your size is about your size. */
  reach?: number;
  locale?: string;
};

const NUMBERS = ["Nobody", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const ROW = 38;

/** Who uses it, by how many they are, and who of them is about as many as you. */
export function LogoRow({ customers = SAMPLE_CUSTOMERS, defaultPeople = 12, onPeopleChange, reach = 2.4, locale = "en-GB", className, ...props }: LogoRowProps) {
  const [people, setPeople] = useState(defaultPeople);
  const [picked, setPicked] = useState<string | null>(null);
  const [wide, setWide] = useState(860);
  const box = useRef<HTMLDivElement>(null);
  const [sizes, setSizes] = useState<Record<string, number>>({});

  const list = useMemo(() => [...customers].sort((a, b) => a.people - b.people), [customers]);
  const top = Math.max(1000, 10 ** Math.ceil(Math.log10(Math.max(...list.map((c) => c.people)))));
  const x = (n: number) => Math.log10(n) / Math.log10(top);
  const back = (v: number) => {
    const n = 10 ** (v * Math.log10(top));
    // nobody is 1,347 people: it goes by steps that people say
    const step = n < 20 ? 1 : n < 100 ? 5 : n < 1000 ? 50 : 500;
    return Math.max(1, Math.round(n / step) * step);
  };

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      setWide(el.clientWidth);
      setSizes(Object.fromEntries([...el.querySelectorAll<HTMLElement>("[data-logo]")].map((l) => [l.dataset.logo!, l.offsetWidth])));
    };
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    fit();
    void document.fonts?.ready.then(fit);
    return () => watch.disconnect();
  }, [list, wide < 560]); // eslint-disable-line react-hooks/exhaustive-deps

  /* each is a flag on its own pole. One whose pole comes down within the width of a name has to hang below that name,
     so that nobody's pole goes behind anybody: the lowest are placed first, and the rest above them */
  const places = useMemo(() => {
    const flags = list.map((c) => {
      const w = (sizes[c.id] ?? 118) + 3;
      const foot = Math.min(wide - 1, x(c.people) * wide);
      return { w, foot, flip: foot + w > wide, row: -1 };
    });
    const span = (f: (typeof flags)[number]) => (f.flip ? [f.foot - f.w, f.foot] : [f.foot, f.foot + f.w]);
    const under = (i: number, j: number) => i !== j && flags[i].foot > span(flags[j])[0] - 4 && flags[i].foot < span(flags[j])[1] + 4;
    // two that would each have to be the lower one: the left one turns round
    for (let n = 0; n < flags.length; n++) {
      const i = flags.findIndex((f, i) => !f.flip && f.foot - f.w > 0 && flags.some((g, j) => g.flip && under(i, j) && under(j, i)));
      if (i < 0) break;
      flags[i].flip = true;
    }
    for (let left = flags.length; left > 0; left--) {
      const open = flags.map((_, i) => i).filter((i) => flags[i].row < 0);
      const i = open.find((i) => open.every((k) => !under(k, i) || (under(i, k) && k > i))) ?? open[0];
      const [a, b] = span(flags[i]);
      let row = Math.max(-1, ...flags.map((f, k) => (f.row >= 0 && under(k, i) ? f.row : -1))) + 1;
      while (flags.some((f) => f.row === row && a < span(f)[1] + 8 && b + 8 > span(f)[0])) row++;
      flags[i].row = row;
    }
    return flags.map((f) => ({ left: f.flip ? f.foot - f.w : f.foot + 3, foot: f.foot, row: f.row }));
  }, [list, sizes, wide]); // eslint-disable-line react-hooks/exhaustive-deps
  const height = (Math.max(...places.map((p) => p.row)) + 1) * ROW + 8;

  /** On a phone there is no room for the names: the marks stand by themselves, and the names are in words above. */
  const tiny = wide < 560;
  const isNear = (c: LogoCustomer) => c.people >= people / reach && c.people <= people * reach;
  const near = list.filter(isNear);
  const best = [...near].sort((a, b) => Math.abs(Math.log(a.people / people)) - Math.abs(Math.log(b.people / people)))[0];
  const one = list.find((c) => c.id === picked) ?? best;
  const many = new Intl.NumberFormat(locale);
  const change = (n: number) => {
    setPicked(null);
    setPeople(n);
    onPeopleChange?.(n);
  };
  const at = x(people);
  const count = (n: number) => (n === 1 ? "one person" : `${many.format(n)} people`);

  return (
    <section data-slot="moon-logo-row" aria-label="Who uses it" className={cn("@container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
      <h2 className="text-[clamp(23px,3.8cqw,34px)] leading-[1.14] font-[590] tracking-[-0.036em] text-balance">
        <span role="status">{near.length ? `${NUMBERS[near.length] ?? near.length} of them ${near.length === 1 ? "is" : "are"} about your size` : "Nobody your size yet"}</span>
      </h2>
      <p className="mt-1.5 min-h-[92px] text-[15px]/[23px] text-pretty text-muted-foreground @[640px]:min-h-[23px]">
        {one ? (
          <span key={one.id} className="moon-arrive block">
            <span className="font-[560] text-foreground">{one.name}</span>, {count(one.people)}. {one.uses && `They use it for ${one.uses}`}
            {one.since && `${one.uses ? ", since" : "Since"} ${one.since}`}.
            {tiny && !picked && near.length > 1 && ` So do ${new Intl.ListFormat(locale).format(near.filter((c) => c !== one).map((c) => c.name))}.`}
          </span>
        ) : (
          "You would be the first, and we’d like to hear what gets in your way."
        )}
      </p>

      <div ref={box} className="moon-logos mt-7" style={{ height }}>
        {list.map((c, i) => (
          <i key={`${c.id}-f`} aria-hidden className="moon-logos-foot" data-near={isNear(c) ? "" : undefined} style={{ translate: `${places[i].foot.toFixed(1)}px 0`, height: places[i].row * ROW + 9 + 6 + 27 }} />
        ))}
        {list.map((c, i) => {
          const same = { "data-logo": c.id, "data-near": isNear(c) ? "" : undefined, "data-picked": picked === c.id ? "" : undefined, className: "moon-logos-one", style: { transform: `translate(${places[i].left.toFixed(1)}px, ${-(places[i].row * ROW + 6)}px)` } };
          return (
            <button key={c.id} type="button" {...same} aria-pressed={picked === c.id} onClick={() => setPicked((p) => (p === c.id ? null : c.id))}>
              {c.mark}
              <span className={cn(tiny && "sr-only")}>{c.name}</span>
            </button>
          );
        })}
      </div>

      <Slider.Root value={at} min={0} max={1} step={0.005} onValueChange={(v) => change(back(v as number))} className="overflow-x-clip [direction:ltr] [overflow-clip-margin:12px]">
        <Slider.Control className="touch-pan-y cursor-pointer">
          <Slider.Track className="moon-logos-ruler">
            <span aria-hidden className="moon-logos-reach" style={{ left: `${Math.max(0, x(Math.max(1, people / reach))) * 100}%`, right: `${(1 - Math.min(1, x(people * reach))) * 100}%` }} />
            <Slider.Thumb className="moon-logos-hand" aria-label="How many you are" getAriaValueText={() => `${count(people)}. ${near.length ? `${near.map((c) => c.name).join(", ")}` : "Nobody"} about your size`}>
              <span aria-hidden style={{ "--nudge": `${((0.5 - at) * 2) ** 5 * 52}px` } as React.CSSProperties}>
                We are {many.format(people)}
              </span>
            </Slider.Thumb>
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <div aria-hidden className="relative -mt-3 h-4 text-[12px]/[16px] text-(--moon-subtle-foreground) tabular-nums">
        {Array.from({ length: Math.round(Math.log10(top)) + 1 }, (_, i) => 10 ** i).map((n, i, all) => (
          <span key={n} className={cn("absolute whitespace-nowrap transition-opacity duration-200", i > 0 && (i === all.length - 1 ? "-translate-x-full" : "-translate-x-1/2"), Math.abs(x(n) - at) < 0.1 && "opacity-0")} style={{ left: `${x(n) * 100}%`, top: -13 }}>
            {many.format(n)}
          </span>
        ))}
      </div>
    </section>
  );
}

/* ---- sample companies. None of them exists, and their marks were drawn for this ---- */
const mark = (d: React.ReactNode) => (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);
export const SAMPLE_CUSTOMERS: LogoCustomer[] = [
  { id: "a", name: "Tern", people: 1, since: "2024", uses: "one person’s bookkeeping", mark: mark(<path d="M2 9c5-2 8 0 10 5 2-5 5-7 10-5" />) },
  { id: "b", name: "Halden Bakery", people: 9, since: "March 2024", uses: "the night rota", mark: mark(<><path d="M3 15a9 7 0 0 1 18 0c0 2-1 3-3 3H6c-2 0-3-1-3-3z" /><path d="M9 11l1.5 3M14 10.5l1.5 3" /></>) },
  { id: "c", name: "Ostrum", people: 14, since: "2023", uses: "quotes, and chasing them", mark: mark(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" fill="currentColor" /></>) },
  { id: "d", name: "Little Quay", people: 22, since: "last June", uses: "the moorings", mark: mark(<path d="M4 20V8l8-5 8 5v12M4 13h16" />) },
  { id: "e", name: "Merrow & Daughters", people: 26, since: "2025", uses: "every job they do", mark: mark(<path d="M4 19V6l8 8 8-8v13" />) },
  { id: "f", name: "Pellet", people: 60, since: "2024", uses: "stock in two sheds", mark: mark(<><circle cx="7" cy="16" r="3.4" fill="currentColor" /><circle cx="17" cy="16" r="3.4" fill="currentColor" /><circle cx="12" cy="7.5" r="3.4" fill="currentColor" /></>) },
  { id: "g", name: "Northlight", people: 140, since: "2023", uses: "planning a term", mark: mark(<path d="M9.5 9L7 21h10L14.5 9M8.5 9h7M10 9V5l2-2 2 2v4M8.3 15h7.4" />) },
  { id: "h", name: "Civil Weather", people: 320, since: "2025", uses: "the duty roster", mark: mark(<path d="M6 17a4 4 0 1 1 1-7.9A6 6 0 0 1 18.5 11 3 3 0 1 1 18 17z" />) },
  { id: "i", name: "Bruun", people: 900, since: "this spring", uses: "one department of eleven", mark: mark(<path d="M5 3v18M5 4h8a4 4 0 0 1 0 8H5h9a4.5 4.5 0 0 1 0 9H5" />) },
  { id: "j", name: "Port of Aske", people: 2400, since: "2025", uses: "handing over between shifts", mark: mark(<path d="M12 4v16M12 8h-3a3 3 0 1 1 3-3 3 3 0 1 1 3 3zM4 14c0 4 4 6 8 6s8-2 8-6" />) },
  { id: "k", name: "Lumen Rail", people: 7800, since: "October", uses: "the trams, not the trains", mark: mark(<path d="M5 20L10 3M19 20L14 3M7 13h10M8.5 8h7M6 18h12" />) },
];
