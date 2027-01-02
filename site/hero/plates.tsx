"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dial } from "@/registry/moonlit/dial";
import { Globe, type GlobePlace } from "@/registry/moonlit/globe";
import { Loupe } from "@/registry/moonlit/loupe";
import { SOURCE_URL } from "@/site/config";
import { demos } from "@/site/demos";
import { lightById } from "@/site/light";
import { Mark } from "@/site/logo";
import { ACTS } from "@/site/table/things";
import type { Act } from "@/site/table/cell";
import { Hand, Stopped } from "@/site/table/hand";
import { Command, Still } from "./command";
import { Opening } from "./opening";
import { Links } from "./top";
import h from "./hero.module.css";
import s from "./plates.module.css";

/*
 * Plates: the table, as an engraver would have set it down, and one thing on it that is real.
 *
 * Every drawing is of a part, at the size and in the place the part has (tools/art/plates.mjs). Reach for one and its
 * lines open, and the part is there, working. Let go and it is a drawing again. Only one is ever alive, so there is
 * always something that is first, and the command in the middle is always for that one. Until somebody reaches in, a
 * hand goes round the table and does it for them.
 */

const TEAM: GlobePlace[] = [["Lisbon", 38.7, -9.1, "Europe/Lisbon"], ["Nairobi", -1.3, 36.8, "Africa/Nairobi"], ["Bengaluru", 13, 77.6, "Asia/Kolkata"], ["Osaka", 34.7, 135.5, "Asia/Tokyo"], ["Montréal", 45.5, -73.6, "America/Toronto"], ["São Paulo", -23.5, -46.6, "America/Sao_Paulo"]].map(([name, lat, lon, timeZone]) => ({ name, lat, lon, timeZone }) as GlobePlace);
const LINKS = [[0, 1], [0, 4], [1, 2], [2, 3], [4, 5], [0, 5]] as const;
/** On a phone it hangs over the top of the page, where there is no room for the slider under it. */
const World = ({ small }: { small: boolean }) => <Globe label="Where our team is" places={TEAM} links={LINKS} time={!small} defaultView={{ lat: 20, lon: 14 }} locale="en-GB" />;

/** The quay as its example has it, without the larger picture for the glass: a phone has no room for 35 MB of it. */
const Quay = () => <Loupe src={new URL("../art/quay.avif", import.meta.url).href} alt="A row of tall coloured houses with lit windows above small shops, and their reflections in a harbour at dusk" width={1800} height={1200} realWidth={600} defaultAt={{ x: 0.452, y: 0.508 }} caption={<><b className="font-[540] text-foreground">Quay, evening.</b> 600 × 400 mm. Find the hare.</>} />;

/** What lies on it. `w` and `t` are how wide and tall the part is; `at` is where the drawing lies on it, in hundredths of its width: across, down, how wide, and its own proportions. */
type Lying = { id: string; art: string; w: number; t: number; z: number; at: [x: number, y: number, w: number, r: number]; state?: string; part?: (small: boolean) => React.ReactNode; small?: () => React.ReactNode; act?: Act; name?: string };
const TABLE: Lying[] = [
  { id: "weather", art: "weather", w: 560, t: 522, z: 0.74, at: [0.89, 0.89, 98.2, 1.6], act: async (h) => {
    // the afternoon goes, the lamp comes on in the house, and it snows
    await h.drag(h.find(".moon-weather-knob")?.parentElement, [0.03, 0.4], [0.58, 0.4], 1750);
    await h.wait(450);
  } },
  { id: "globe", art: "globe", w: 520, t: 568, z: 1.16, at: [5.01, 5.01, 89.98, 1], part: (small) => <World small={small} />, act: async (h) => {
    await h.drag(h.find(".moon-globe-view"), [0.3, 0.62], [0.52, 0.56], 1300);
    await h.wait(900);
  } },
  { id: "seats", art: "seats", w: 440, t: 670, z: 0.88, at: [0, 7.9, 100, 440 / 552] },
  { id: "loupe", art: "quay", w: 640, t: 480, z: 0.76, at: [0.78, 0.78, 98.4, 1.5], small: () => <Quay /> },
  { id: "turntable", art: "turntable", w: 560, t: 632, z: 1.08, at: [0.89, 0.89, 98.22, 450 / 350], act: async (h) => {
    // turned by the hand, as you would to see what is on it. Nothing sounds
    await h.to(h.find(".moon-turntable-record"), 0.86, 0.3);
    const disc = h.find(".moon-turntable-record");
    if (!disc) return;
    const [cx, cy] = h.at(disc), r = disc.getBoundingClientRect().width * 0.41;
    await h.press();
    await h.draw((q) => [cx + Math.cos(-0.5 + q * 1.5) * r, cy + Math.sin(-0.5 + q * 1.5) * r], 1500);
    h.release();
    await h.wait(900);
  } },
  { id: "dial", art: "dial", w: 98, t: 98, z: 1, at: [0, 0, 100, 1], part: () => <Dial aria-label="Brightness" size={98} defaultValue={32} format={(v) => `${v}%`} />, act: async (h) => {
    const k = h.find("[role=slider]");
    if (!k) return;
    const [cx, cy] = h.at(k), r = k.clientWidth * 0.34;
    const on = (deg: number) => [cx + Math.sin((deg * Math.PI) / 180) * r, cy - Math.cos((deg * Math.PI) / 180) * r] as const;
    const now = -135 + (Number(k.getAttribute("aria-valuenow")) / 100) * 270, to = now > 20 ? -48 : 92, [x, y] = on(now), box = k.clientWidth;
    await h.to(k, 0.5 + (x - cx) / box, 0.5 + (y - cy) / box);
    await h.press();
    await h.draw((q) => on(now + (to - now) * q), 1300);
    h.release();
    await h.wait(900);
  } },
];

/** Where the last thing was touched, on the screen. */
const touch = { x: 0, y: 0 };
const quiet = () => new Promise<void>((ok) => ("requestIdleCallback" in window ? requestIdleCallback(() => ok(), { timeout: 1600 }) : setTimeout(ok, 120)));

function Thing({ of, alive, up, small, onReach, className }: { of: Lying; alive: boolean; up: boolean; small: boolean; onReach: (id: string, on: boolean, now?: boolean) => void; className?: string }) {
  const Proof = demos[of.id].Proof, part = useRef<HTMLDivElement>(null), opening = useRef<Opening | null>(null);
  // a drawing opens only once there is something finished under it
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!up) return setReady(false);
    let frame = 0, left = 3;
    const look = () => { if (part.current?.querySelector("canvas, svg, img, [role=slider]")) left--; if (left > 0) frame = requestAnimationFrame(look); else setReady(true); };
    look();
    return () => cancelAnimationFrame(frame);
  }, [up]);
  // where it was touched, in hundredths of the window: by whoever is touching it
  const [open, setOpen] = useState(false);
  const on = alive && ready;
  useEffect(() => {
    const el = part.current!;
    const o = (opening.current ??= new Opening(el, setOpen));
    if (!on) setOpen(false);
    const box = el.getBoundingClientRect(), k = box.width / el.offsetWidth || 1;
    o.go(on, { x: Math.min(el.offsetWidth, Math.max(0, (touch.x - box.left) / k)), y: Math.min(el.offsetHeight, Math.max(0, (touch.y - box.top) / k)) }, matchMedia("(prefers-reduced-motion: reduce)").matches);
    return () => o.stop();
  }, [on, of]);
  const [x, y, w, r] = of.at;
  const { name } = lightById[of.id];
  return (
    <div
      role="group"
      aria-label={name}
      data-plate={of.id}
      data-alive={on || undefined}
      data-open={open || undefined}
      className={cn(s.cell, className)}
      onPointerEnter={(e) => { if (!e.nativeEvent.isTrusted) return; Object.assign(touch, { x: e.clientX, y: e.clientY }); onReach(of.id, true); }}
      onPointerMove={(e) => { if (e.nativeEvent.isTrusted && !on) Object.assign(touch, { x: e.clientX, y: e.clientY }); }}
      onPointerDownCapture={(e) => { if (!e.nativeEvent.isTrusted || on) return; Object.assign(touch, { x: e.clientX, y: e.clientY }); onReach(of.id, true, true); }}
      onPointerLeave={(e) => e.nativeEvent.isTrusted && onReach(of.id, false)}
      onFocus={(e) => e.target.matches(":focus-visible") && onReach(of.id, true, true)}
    >
      <a href={`/components/${of.id}`} className={s.name}>{name}<span className="sr-only">: its page. What follows is the part itself</span></a>
      <div className={s.thing} style={{ "--w": `${of.w}px`, "--t": `${of.t}px`, "--z": of.z } as React.CSSProperties}>
        <i aria-hidden className={s.plate} style={{ "--day": `url(/art/plate-${of.art}.avif)`, "--night": `url(/art/plate-${of.art}-night.avif)`, left: `${x}%`, marginTop: `${y}%`, width: `${w}%`, aspectRatio: r } as React.CSSProperties} />
        <div ref={part} className={s.part} inert={!alive || undefined}>{up && (small && of.small ? of.small() : of.part ? of.part(small) : <Proof state={of.state ?? lightById[of.id].first} />)}</div>
      </div>
    </div>
  );
}

export function Plates() {
  /** What is alive, and what has been made ready to be. */
  const [alive, setAlive] = useState<string | null>(null);
  const [up, setUp] = useState<string[]>([]);
  const [last, setLast] = useState(TABLE[0].id);
  const [still, setStill] = useState(false);
  const [theirs, setTheirs] = useState(false);
  /** One column, under a finger: what comes to the middle of the window is what is alive. */
  const [small, setSmall] = useState(false);
  const table = useRef<HTMLDivElement>(null), pointer = useRef<SVGSVGElement>(null);
  const wake = useCallback((id: string) => { setUp((was) => (was.includes(id) ? was : [...was, id])); setAlive(id); setLast(id); }, []);

  useEffect(() => {
    const narrow = matchMedia("(max-width: 1100px)"), look = () => setSmall(narrow.matches);
    look();
    narrow.addEventListener("change", look);
    return () => narrow.removeEventListener("change", look);
  }, []);
  useEffect(() => {
    if (!small) return;
    const el = table.current!, all = [...el.querySelectorAll<HTMLElement>("[data-plate]")];
    let frame = 0, was = "", tidy = 0;
    const look = () => {
      frame = 0;
      const mid = innerHeight * (scrollY < 60 ? 0.12 : 0.5);
      let best = "", least = innerHeight * 0.5;
      for (const c of all) { const b = c.querySelector(`.${s.plate}`)!.getBoundingClientRect(), d = Math.abs(Math.min(Math.max(mid, b.top), b.bottom) - mid) + Math.abs((b.top + b.bottom) / 2 - mid) * 0.2; if (b.height && d < least) [best, least] = [c.dataset.plate!, d]; }
      if (!best || best === was) return;
      const b = all.find((c) => c.dataset.plate === best)!.getBoundingClientRect();
      Object.assign(touch, { x: b.left + b.width / 2, y: Math.max(b.top + 40, Math.min(mid, b.bottom)) });
      // a phone keeps only what it is showing: the last one is gone before the next is made
      setAlive(null); setLast(best);
      clearTimeout(tidy);
      tidy = window.setTimeout(() => { setUp([best]); setAlive(best); }, was ? 380 : 0);
      was = best;
    };
    const ask = () => { frame ||= requestAnimationFrame(look); };
    const t = setTimeout(look, 700);
    addEventListener("scroll", ask, { passive: true });
    return () => { clearTimeout(t); clearTimeout(tidy); cancelAnimationFrame(frame); removeEventListener("scroll", ask); };
  }, [small]);

  // each is made ready in a quiet moment, so that it answers at once when it is reached for
  useEffect(() => {
    if (small || matchMedia("(max-width: 1100px)").matches) return;
    let here = true;
    void (async () => { for (const { id } of TABLE) { await quiet(); if (!here) return; setUp((was) => (was.includes(id) ? was : [...was, id])); await new Promise((ok) => setTimeout(ok, 90)); } })();
    return () => void (here = false);
  }, [small]);

  // where nothing may move by itself, one thing is there from the start, so that it is plain what the rest are
  useEffect(() => {
    if (!small && matchMedia("(prefers-reduced-motion: reduce)").matches) wake(TABLE[0].id);
  }, [small, wake]);

  const back = useRef(0), meant = useRef(0);
  /** A hand that only crosses a thing on its way to another hasn't reached for it: it has to stay a moment, or press. */
  const reach = useCallback((id: string, on: boolean, now = false) => {
    clearTimeout(back.current);
    clearTimeout(meant.current);
    setTheirs(true);
    if (on) { if (now) return wake(id); meant.current = window.setTimeout(() => wake(id), 75); return; }
    back.current = window.setTimeout(() => { if (table.current?.contains(document.activeElement) && document.activeElement !== document.body) return; setTheirs(false); }, 2600);
  }, [wake]);
  useEffect(() => () => { clearTimeout(back.current); clearTimeout(meant.current); }, []);

  // one hand, which goes round the table for as long as nobody else does
  const from = useRef(0);
  useEffect(() => {
    const el = table.current;
    if (!el || still || theirs || small || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let over = false, hand: Hand | null = null, near = true;
    const io = new IntersectionObserver(([e]) => { near = e.intersectionRatio > 0.35; if (!near) hand?.stop(); }, { threshold: [0, 0.35] });
    io.observe(el);
    void (async () => {
      await new Promise((ok) => setTimeout(ok, 250));
      while (!over) {
        if (!near || document.hidden) { await new Promise((ok) => setTimeout(ok, 400)); continue; }
        const of = TABLE[from.current % TABLE.length], cell = el.querySelector<HTMLElement>(`[data-plate=${of.id}]`), act = of.act ?? ACTS[of.id];
        from.current++;
        if (!cell || !cell.offsetParent) continue;
        // the first time it comes from beside the words
        if (pointer.current && !pointer.current.dataset.x) Object.assign(pointer.current.dataset, { x: el.clientWidth * 0.34, y: 320 });
        hand = new Hand(el, cell.querySelector(`.${s.part}`)!, pointer.current);
        el.dataset.byHand = "";
        try {
          const box = cell.querySelector(`.${s.plate}`)!;
          await hand.to(box, ...(SPOT[of.id] ?? [0.5, 0.5]), from.current === 1 ? 560 : 850);
          const at = pointer.current!.getBoundingClientRect();
          Object.assign(touch, { x: at.left, y: at.top });
          wake(of.id);
          await hand.wait(620);
          await act?.(hand);
          await hand.wait(250);
        } catch (e) { if (!(e instanceof Stopped)) throw e; } finally { hand.stop(); delete el.dataset.byHand; }
      }
    })();
    return () => { over = true; hand?.stop(); io.disconnect(); };
  }, [still, theirs, small, wake]);

  return (
    <section aria-labelledby="first-title" className={s.table} data-theirs={theirs || undefined} data-still={still || undefined}>
      <div ref={table} className={s.first}>
        <Links className={s.links} />
        <div className={s.words}>
          <p className={s.brand}><Mark small className="size-[22px]" />Moonlit UI</p>
          <h1 id="first-title" className={h.head}>Try it <span>before <br />you copy it.</span></h1>
          <p className={cn(h.sub, s.sub)}>Free, <a href={SOURCE_URL}>open-source</a> React components. They’re drawings until you touch them.</p>
          <div className={s.go}>
            <a href="/components" className={h.button}>Browse components<ArrowRight aria-hidden /></a>
            <Command id={last} name={lightById[last].name} room={9} />
          </div>
          <Still still={still} onStill={setStill} what="the hand" className={s.stop} />
        </div>
        {TABLE.map((of) => <Thing key={of.id} of={of} alive={alive === of.id} up={up.includes(of.id)} small={small} onReach={reach} className={s[of.id]} />)}
        <svg ref={pointer} aria-hidden viewBox="0 0 20 20" className={s.hand}><path d="M2.2 1.6l14 6.5-5.9 1.8-2.6 5.6z" fill="#0c0d10" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" /></svg>
      </div>
    </section>
  );
}
/** Where the hand comes down on each: somewhere that is on the page, whatever runs off its edge. */
const SPOT: Record<string, [number, number]> = { globe: [0.3, 0.6], weather: [0.52, 0.62], dial: [0.6, 0.7], turntable: [0.5, 0.3], loupe: [0.45, 0.35], seats: [0.6, 0.15] };
