"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Slider } from "@base-ui/react/slider";
import { Check } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Count } from "./count";
import "./moonlit.css";
import "./block.css";
import "./product.css";

/*
 * A thing in a shop, in ten years’ time.
 *
 * Everything for sale is photographed on the best day of its life. This is one that can be made older. The leather
 * darkens, the corners go, somebody puts a patch on it; and under it are two lines, for what it will have cost by then
 * and what buying a cheap one every other year would have. Where they cross is the reason to buy it, or not to.
 */

export type ProductRepair = { year: number; what: string; price: number };
export type ProductColour = { id: string; label: string; colour: string };
export type ProductProps = Omit<React.ComponentProps<"section">, "children"> & {
  name?: string;
  text?: string;
  price?: number;
  /** Drawn, or photographed, at any age. Left out, it is a sample of a bag. */
  picture?: (age: number, colour: ProductColour) => React.ReactNode;
  colours?: ProductColour[];
  /** What it will need, and when. */
  repairs?: ProductRepair[];
  /** What they’d buy instead: its price, and how many years it lasts. */
  instead?: { what: string; price: number; lasts: number };
  years?: number;
  defaultAge?: number;
  /** One line about when it would come. */
  delivery?: string;
  onAdd?: (colour: string) => unknown;
  currency?: string;
  locale?: string;
};

const NUMBERS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const PLACES = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];

/** One thing, at any age, and what it costs by the year. */
export function Product({ name = "The Saturday bag", text = "Waxed canvas and bridle leather, sewn by two people in one room. It holds a loaf, a book and a coat.", price = 140, picture = (age, c) => <Bag age={age} canvas={c.colour} />, colours = COLOURS, repairs = REPAIRS, instead = INSTEAD, years = 10, defaultAge = 0, delivery = "Order by four, and it’s posted today.", onAdd, currency = "GBP", locale = "en-GB", className, ...props }: ProductProps) {
  const reduced = useReducedMotion();
  const [age, setAge] = useState(defaultAge);
  const [colour, setColour] = useState(colours[0]);
  const [state, setState] = useState<"open" | "busy" | "in">("open");
  const moving = useRef(0);
  useEffect(() => () => cancelAnimationFrame(moving.current), []);

  const whole = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 });
  const ours = (t: number) => price + repairs.reduce((n, r) => n + (r.year <= t ? r.price : 0), 0);
  // another is bought when the last one goes
  const theirs = (t: number) => instead.price * (Math.floor(t / instead.lasts + 1e-6) + 1);
  const most = Math.max(ours(years), theirs(years)) * 1.04;
  const line = (of: (t: number) => number) => {
    let d = `M0 ${100 - (of(0) / most) * 100}`;
    for (let i = 1; i <= years * 10; i++) d += `H${i / (years / 10)}V${(100 - (of(i / 10) / most) * 100).toFixed(2)}`;
    return d;
  };
  const cross = Array.from({ length: years * 10 + 1 }, (_, i) => i / 10).find((t) => theirs(t) > ours(t));
  const old = Math.round(age);
  const each = ours(age) / Math.max(1, age);

  const go = (to: number) => {
    cancelAnimationFrame(moving.current);
    if (reduced) return setAge(to);
    const [from, began] = [age, performance.now()];
    const step = (n: number) => {
      const p = Math.min(1, (n - began) / 2400);
      setAge(from + (to - from) * (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2));
      if (p < 1) moving.current = requestAnimationFrame(step);
    };
    moving.current = requestAnimationFrame(step);
  };
  const add = async () => {
    setState("busy");
    try {
      await (onAdd ? onAdd(colour.id) : new Promise((r) => setTimeout(r, 500)));
      setState("in");
    } catch {
      setState("open");
    }
  };
  const said = age < 0.5 ? "New" : `${NUMBERS[old] ?? old} ${old === 1 ? "year" : "years"} old`;

  return (
    <section data-slot="moon-product" aria-label={name} className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[14px]/[21px] tracking-[-0.008em] text-foreground", className)} {...props}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-[5px] @[820px]:grid-cols-[minmax(0,1.24fr)_minmax(0,1fr)]">
        <div className="moon-panel flex flex-col p-[5px] pb-3">
          <div role="img" aria-label={`${name} in ${colour.label.toLowerCase()}, ${said.toLowerCase()}`} className="moon-wear-picture min-h-[300px] flex-1 @[560px]:min-h-[400px]">
            {picture(age, colour)}
          </div>
          <div className="moon-wear-cost mt-3">
            <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d={line(theirs)} stroke="var(--moon-amber)" />
              <path d={line(ours)} stroke="var(--moon-brand)" />
            </svg>
            {cross !== undefined && (
              <span aria-hidden className="pointer-events-none absolute bottom-[26px] top-[6px] border-l border-dashed border-(--moon-border-strong)" style={{ left: `${(cross / years) * 100}%` }} />
            )}
            <Slider.Root
              value={age}
              min={0}
              max={years}
              step={0.1}
              largeStep={1}
              onValueChange={(v) => {
                cancelAnimationFrame(moving.current);
                setAge(v as number);
              }}
              className="moon-wear-field"
            >
              <Slider.Control className="size-full touch-pan-y cursor-ew-resize">
                <Slider.Track className="relative size-full">
                  <Slider.Thumb className="moon-wear-hand" aria-label="How old it is" getAriaValueText={() => `${said}. It has cost ${whole.format(ours(age))}, and ${instead.what} would have cost ${whole.format(theirs(age))}`}>
                    <span aria-hidden style={{ "--nudge": `${((0.5 - age / years) * 2) ** 5 * 44}px` } as React.CSSProperties}>
                      {said}
                    </span>
                  </Slider.Thumb>
                </Slider.Track>
              </Slider.Control>
            </Slider.Root>
          </div>
          <div className="mx-[14px] mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12.5px]/[18px] text-muted-foreground tabular-nums">
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="h-0.5 w-4 rounded-full bg-(--moon-brand)" /> This one, {whole.format(ours(age))} so far
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="h-0.5 w-4 rounded-full bg-(--moon-amber)" /> {instead.what.replace(/^./, (c) => c.toUpperCase())}, {whole.format(theirs(age))}
            </span>
          </div>
        </div>

        <div className="moon-panel flex flex-col px-5 pt-5 pb-5 @[560px]:px-6 @[560px]:pt-6">
          <h2 className="text-[clamp(24px,3.4cqw,32px)] leading-[1.12] font-[590] tracking-[-0.038em] text-balance">{name}</h2>
          <p className="mt-2 text-pretty text-muted-foreground">{text}</p>

          <div className="mt-5 flex items-end gap-x-4 gap-y-1 border-y border-border py-4">
            <p className="shrink-0 text-[40px]/[42px] font-[590] tracking-[-0.05em] whitespace-nowrap tabular-nums">{whole.format(price)}</p>
            <p className="min-w-0 pb-0.5 text-[13px]/[18px] text-pretty text-muted-foreground" role="status">
              <span className="font-[560] text-foreground tabular-nums">
                {age < 1 ? "or " : ""}
                <Count to={age < 1 ? ours(years) / years : each} ms={0} format={(n) => whole.format(n)} /> a year
              </span>{" "}
              {age < 1 ? `if you keep it for ${NUMBERS[years]?.toLowerCase() ?? years}` : `by the time it’s ${NUMBERS[old]?.toLowerCase() ?? old}, mended and all`}
              <span className="block">{cross === undefined ? `${instead.what.replace(/^./, (c) => c.toUpperCase())} would be cheaper, even so.` : `Cheaper than ${instead.what} from the ${PLACES[Math.floor(cross) + 1] ?? `${Math.floor(cross) + 1}th`} year on.`}</span>
            </p>
          </div>

          <h3 className="mt-4 text-[13px]/[19px] font-[560]">What it will need</h3>
          <ul className="mt-1.5 text-[13px]/[19px]">
            {repairs.map((r) => {
              const past = r.year <= age + 0.05;
              return (
                <li key={r.year} className="flex items-baseline gap-3 py-1">
                  <span aria-hidden className={cn("size-[9px] shrink-0 rounded-full transition-colors duration-300", past ? "bg-(--moon-brand)" : "shadow-[inset_0_0_0_1.75px_var(--moon-border-strong)]")} />
                  <span className={cn("min-w-0 flex-1 transition-colors duration-300", !past && "text-muted-foreground")}>{r.what}</span>
                  <span className="text-muted-foreground tabular-nums">
                    year {r.year}, {r.price ? whole.format(r.price) : "free"}
                  </span>
                </li>
              );
            })}
          </ul>
          <button type="button" className="moon-target relative mt-2 w-fit rounded-sm text-[13px]/[19px] font-[550] text-(--moon-brand-text) underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" onClick={() => go(age > years / 2 ? 0 : years)}>
            {age > years / 2 ? "Make it new again" : `Keep it for ${NUMBERS[years]?.toLowerCase() ?? years} years`}
          </button>

          <div className="mt-auto pt-6">
            <RadioGroup aria-label="Colour" value={colour.id} onValueChange={(v) => (setColour(colours.find((c) => c.id === v) ?? colours[0]), setState("open"))} className="flex items-center gap-4">
              {colours.map((c) => (
                <Radio.Root key={c.id} value={c.id} aria-label={c.label} className="moon-wear-cloth moon-target" style={{ "--cloth": c.colour } as React.CSSProperties} />
              ))}
              <span aria-hidden className="text-[13px] text-muted-foreground">
                {colour.label}
              </span>
            </RadioGroup>
            <Button size="lg" className="mt-4 h-11 w-full text-[15px]" loading={state === "busy"} onClick={() => void add()}>
              {state === "in" ? (
                <>
                  <Check /> In your basket
                </>
              ) : (
                "Put it in my basket"
              )}
            </Button>
            <p className="mt-2.5 text-[13px]/[19px] text-muted-foreground">{delivery}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---- a sample bag, drawn at any age from nought to ten ---- */
const COLOURS: ProductColour[] = [
  { id: "moss", label: "Moss", colour: "#59623f" },
  { id: "ink", label: "Ink", colour: "#2f3d55" },
  { id: "sand", label: "Sand", colour: "#b89c6c" },
];
const REPAIRS: ProductRepair[] = [
  { year: 3, what: "Waxed again, if you send it to us", price: 0 },
  { year: 6, what: "A patch where the corner went", price: 12 },
  { year: 8, what: "A new strap", price: 24 },
];
const INSTEAD = { what: "a £45 one every other year", price: 45, lasts: 2 };

const mix = (a: string, b: string, t: number) => {
  const [p, q] = [a, b].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * Math.min(1, Math.max(0, t))).toString(16).padStart(2, "0")).join("")}`;
};
/** How far along something is that begins at one age and is done by another. */
const by = (age: number, a: number, b: number) => Math.min(1, Math.max(0, (age - a) / (b - a)));

export function Bag({ age, canvas }: { age: number; canvas: string }) {
  const t = age / 10;
  // canvas goes paler where it is handled, and is dark again for a while when it is waxed
  const waxed = age >= 3 ? Math.max(0, 1 - (age - 3) / 2.4) * 0.5 : 0;
  const cloth = mix(mix(canvas, "#c9c3ae", t * 0.46), canvas, waxed);
  const dark = mix(cloth, "#14161a", 0.3);
  const pale = mix(cloth, "#f3ecd9", 0.42);
  const hide = mix("#c08a52", "#5b3519", by(age, 0, 9) ** 0.72);
  const strap = age >= 8 ? mix("#c08a52", "#a97041", (age - 8) / 2) : hide;
  const [edge, strapEdge] = [mix(hide, "#1c0f07", 0.42), mix(strap, "#1c0f07", 0.42)];
  const brass = mix("#dcb45c", "#8a7340", t);
  // it slumps
  const s = by(age, 0.5, 9);
  const sag = 13 * s;
  const out = 9 * s;
  const stitch = { fill: "none", strokeWidth: 1.5, strokeDasharray: "5 3.4", strokeLinecap: "round" as const };
  return (
    <svg viewBox="0 0 520 440" aria-hidden>
      <ellipse cx="260" cy="392" rx={172 + out * 1.6} ry="13" fill="rgb(12 13 16 / .1)" />
      {/* the strap, which hangs lower the longer it has carried */}
      <path d={`M112 196C${64 - out} ${70 + sag * 2} ${190} ${34 + sag * 1.6} 260 ${36 + sag * 1.6}S${456 + out} ${70 + sag * 2} 408 196`} fill="none" stroke={strapEdge} strokeWidth="17" />
      <path d={`M112 196C${64 - out} ${70 + sag * 2} ${190} ${34 + sag * 1.6} 260 ${36 + sag * 1.6}S${456 + out} ${70 + sag * 2} 408 196`} fill="none" stroke={strap} strokeWidth="13.5" />
      <path d={`M112 196C${64 - out} ${70 + sag * 2} ${190} ${34 + sag * 1.6} 260 ${36 + sag * 1.6}S${456 + out} ${70 + sag * 2} 408 196`} stroke={mix(strap, "#fff2d8", 0.5)} {...stitch} strokeWidth="1.2" />
      {/* the body */}
      <path d={`M104 172H416C${420 + out} 240 ${424 + out * 1.7} 310 ${412 + out} ${372 + s * 4}C${410 + out} ${386 + s * 3} 402 390 388 390H132C118 390 ${110 - out} ${386 + s * 3} ${108 - out} ${372 + s * 4}C${96 - out * 1.7} 310 ${100 - out} 240 104 172Z`} fill={cloth} stroke={dark} strokeWidth="2.5" />
      <path d={`M104 172C${100 - out} 240 ${96 - out * 1.7} 310 ${108 - out} ${372 + s * 4}C${110 - out} ${386 + s * 3} 118 390 132 390H142C128 372 ${122 - out} 250 128 172Z`} fill={dark} opacity=".5" />
      <path d={`M416 172C${420 + out} 240 ${424 + out * 1.7} 310 ${412 + out} ${372 + s * 4}C${410 + out} ${386 + s * 3} 402 390 388 390H378C392 372 ${398 + out} 250 392 172Z`} fill={dark} opacity=".5" />
      <path d={`M128 378H392`} stroke={pale} opacity=".7" {...stitch} />
      {/* the corners go first */}
      <g opacity={by(age, 1.5, 6) * (age >= 6 ? 0.75 : 1)}>
        <path d={`M${109 - out} 352C${108 - out} 380 116 389 146 390C132 384 124 372 122 350Z`} fill={pale} />
        <path d={`M${411 + out} 340C${413 + out} 380 404 389 366 390C388 383 397 366 398 336Z`} fill={pale} />
      </g>
      <g fill="none" stroke={dark} strokeWidth="2" strokeLinecap="round" opacity={by(age, 1, 7) * 0.62}>
        <path d="M150 338C176 346 196 342 214 350" />
        <path d="M368 318C346 330 330 326 312 338" />
        <path d="M226 366C250 360 278 364 296 358" />
      </g>
      {/* somebody has mended it */}
      {age >= 6 && (
        <g transform="rotate(-5 374 352)">
          <rect x="344" y="328" width="58" height="46" rx="3" fill={mix(canvas, "#8a4a35", 0.62)} stroke={dark} strokeWidth="1.5" />
          <rect x="349" y="333" width="48" height="36" rx="1.5" stroke="#f0e4c8" {...stitch} strokeWidth="1.8" strokeDasharray="4.5 4" />
        </g>
      )}
      {/* the flap */}
      <path d={`M98 168C98 154 106 148 120 148H400C414 148 422 154 422 168L${418 + out * 0.6} ${276 + sag}C${417 + out * 0.6} ${292 + sag} 408 ${299 + sag} 394 ${299 + sag}C330 ${299 + sag * 1.7} 190 ${299 + sag * 1.7} 126 ${299 + sag}C112 ${299 + sag} ${103 - out * 0.6} ${292 + sag} ${102 - out * 0.6} ${276 + sag}Z`} fill={mix(cloth, "#ffffff", 0.05)} stroke={dark} strokeWidth="2.5" />
      <path d={`M110 172L${113 - out * 0.4} ${274 + sag}C114 ${284 + sag} 119 ${288 + sag} 129 ${288 + sag}C194 ${288 + sag * 1.7} 326 ${288 + sag * 1.7} 391 ${288 + sag}C401 ${288 + sag} 406 ${284 + sag} ${407 + out * 0.4} ${274 + sag}L410 172`} stroke={pale} opacity=".8" {...stitch} />
      <g fill={pale}>
        <path d={`M196 172C240 190 296 186 330 168C326 214 300 236 262 238C226 238 200 214 196 172Z`} opacity={by(age, 1, 8) * 0.26} />
        <path d={`M220 176C250 188 286 186 310 174C304 206 288 218 264 219C240 219 224 204 220 176Z`} opacity={by(age, 2, 9) * 0.3} />
      </g>
      <g fill="none" stroke={dark} strokeWidth="2" strokeLinecap="round" opacity={by(age, 0.8, 6) * 0.66}>
        <path d={`M120 ${214 + sag * 0.4}C160 ${226 + sag * 0.5} 176 ${218 + sag * 0.5} 204 ${228 + sag * 0.6}`} />
        <path d={`M404 ${200 + sag * 0.4}C372 ${216 + sag * 0.5} 352 ${210 + sag * 0.5} 330 ${222 + sag * 0.6}`} />
        <path d={`M140 ${260 + sag}C152 ${254 + sag} 166 ${264 + sag} 180 ${258 + sag}`} />
      </g>
      <g fill="none" stroke={pale} strokeWidth="1.4" strokeLinecap="round" opacity={by(age, 3, 9) * 0.8}>
        <path d="M284 196l16-7M291 205l10-4M238 252l22 5M352 244l-9 12" />
      </g>
      {/* two straps and their buckles, and the handle */}
      {[176, 344].map((x, i) => (
        <g key={x} transform={`rotate(${(i ? -1 : 1) * s * 2.4} ${x} 160)`}>
          <path d={`M${x - 13} 150H${x + 13}V${336 + sag}L${x} ${347 + sag}L${x - 13} ${336 + sag}Z`} fill={hide} stroke={edge} strokeWidth="2" />
          <path d={`M${x - 8} 158V${332 + sag}M${x + 8} 158V${332 + sag}`} stroke={mix(hide, "#fff2d8", 0.5)} {...stitch} strokeWidth="1.2" />
          <rect x={x - 19} y={254 + sag * 0.8} width="38" height="27" rx="5" fill="none" stroke={mix(brass, "#2a2112", 0.4)} strokeWidth="7" />
          <rect x={x - 19} y={254 + sag * 0.8} width="38" height="27" rx="5" fill="none" stroke={brass} strokeWidth="4.6" />
          <path d={`M${x} ${254 + sag * 0.8}V${282 + sag * 0.8}`} stroke={brass} strokeWidth="4" strokeLinecap="round" />
          <circle cx={x} cy={302 + sag} r="2" fill={edge} />
          <circle cx={x} cy={318 + sag} r="2" fill={edge} />
          <path d={`M${x - 11} ${236 + sag * 0.6}h22M${x - 11} ${242 + sag * 0.6}h22`} stroke={edge} strokeWidth="1.6" opacity={by(age, 1, 6)} />
        </g>
      ))}
      <path d={`M212 150C214 ${122 + sag * 0.6} 306 ${122 + sag * 0.6} 308 150`} fill="none" stroke={edge} strokeWidth="15" strokeLinecap="round" />
      <path d={`M212 150C214 ${122 + sag * 0.6} 306 ${122 + sag * 0.6} 308 150`} fill="none" stroke={hide} strokeWidth="11.5" strokeLinecap="round" />
      <path d={`M232 ${137 + sag * 0.35}C246 ${131 + sag * 0.45} 274 ${131 + sag * 0.45} 288 ${137 + sag * 0.35}`} fill="none" stroke={mix(hide, "#1c0f07", 0.5)} strokeWidth="9" strokeLinecap="round" opacity={by(age, 1, 7) * 0.6} />
    </svg>
  );
}
