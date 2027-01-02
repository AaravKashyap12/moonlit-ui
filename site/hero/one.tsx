"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { sunOn } from "@/registry/moonlit/sun";
import { SAMPLE_LEGS, Trip } from "@/registry/moonlit/trip";
import { cn } from "@/lib/utils";
import { SOURCE_URL } from "@/site/config";
import { Hand, Stopped } from "@/site/table/hand";
import { Air } from "./air";
import { Command, Still } from "./command";
import { Top } from "./top";
import h from "./hero.module.css";
import s from "./one.module.css";

/*
 * One: a single part, as wide as the window.
 *
 * It is the Journey as anybody gets it, with its picture let out to the edges. Above it the page is the same sky: the
 * lines it is made of run on upwards, thinner and thinner, until they are paper. A hand pulls the first train late,
 * and the rest of the day slides on into the night. Reach in, and the trains are yours.
 */
const EARLIER = { leaves: new Date(2027, 2, 12, 8, 10), arrives: new Date(2027, 2, 12, 9, 52) };
/** The hours its picture goes from and to, worked out as the part does, so that the two skies are one. */
const SKY = (() => {
  const day = new Date(2027, 2, 12), hour = (t: Date) => (t.getTime() - day.getTime()) / 36e5;
  const start = hour(SAMPLE_LEGS[0].leaves), end = Math.max(...SAMPLE_LEGS.flatMap((l) => [l.arrives, ...(l.later ?? []).map((o) => o.arrives)].map(hour)));
  const from = Math.min(start - (end - start) * 0.075, hour(EARLIER.leaves) - 0.2);
  return { from, to: end + (end - from) * 0.104, sun: sunOn(day) };
})();

export function One() {
  const box = useRef<HTMLDivElement>(null), pointer = useRef<SVGSVGElement>(null);
  const [theirs, setTheirs] = useState(false), [still, setStill] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el || theirs || still || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let over = false, hand: Hand | null = null, near = true;
    const io = new IntersectionObserver(([e]) => { near = e.intersectionRatio > 0.2; if (!near) hand?.stop(); }, { threshold: [0, 0.2] });
    io.observe(el);
    void (async () => {
      await new Promise((ok) => setTimeout(ok, 900));
      // on a phone it does it once, and then it is the reader's
      for (let late = 0, times = innerWidth < 760 ? 1 : Infinity; !over && times > 0; times--) {
        if (!near || document.hidden) { await new Promise((ok) => setTimeout(ok, 400)); continue; }
        el.dataset.byHand = "";
        if (pointer.current && !pointer.current.dataset.x) Object.assign(pointer.current.dataset, { x: el.clientWidth * 0.24, y: 20 });
        hand = new Hand(el, el, pointer.current);
        try {
          const view = hand.find(".moon-trip-view")!, w = view.clientWidth, tall = view.clientHeight;
          // the first train, by its middle; and as far as makes it miss the next
          const at = [0.125 + (late * 0.0385), 0.72] as const, by = (late ? -1 : 1) * 0.0385;
          await hand.to(view, ...at, 900);
          await hand.wait(220);
          const [x, y] = hand.at(view, ...at);
          await hand.press();
          await hand.draw((k) => [x + by * w * k, y - Math.sin(k * 3) * tall * 0.01], late ? 1100 : 1500);
          await hand.wait(160);
          hand.release();
          late = late ? 0 : 1;
          await hand.to(view, at[0] + by + 0.03, 0.86, 700);
          await hand.wait(late ? 4200 : 3400);
        } catch (e) { if (!(e instanceof Stopped)) throw e; } finally { hand.stop(); delete el.dataset.byHand; }
      }
    })();
    return () => { over = true; hand?.stop(); io.disconnect(); };
  }, [theirs, still]);

  const reach = (e: { nativeEvent: Event }) => e.nativeEvent.isTrusted && setTheirs(true);
  return (
    <section aria-labelledby="first-title" className={s.one} data-theirs={theirs || still || undefined}>
      <Top className={s.top} />
      <div className={s.over}>
      <Air {...SKY} className={s.air} />
      <div className={s.words}>
        <h1 id="first-title" className={h.head}>This is one <span>component.</span></h1>
        <p className={cn(h.sub, s.sub)}>Moonlit UI is a library of free, <a href={SOURCE_URL}>open-source</a> React components. In this one, pull a train late and see where you’d end up.</p>
        <div className={s.go}>
          <a href="/components" className={h.button}>Browse components<ArrowRight aria-hidden /></a>
          <Command id="trip" name="Journey" />
          {/* it keeps its place when there is nothing left to stop, or the words would move */}
          <Still still={still} onStill={setStill} what="the hand" className={cn(s.stop, theirs && "invisible")} />
        </div>
      </div>
      </div>
      <div ref={box} className={s.part} onPointerEnter={reach} onPointerDownCapture={reach} onKeyDownCapture={reach}>
        <Trip legs={SAMPLE_LEGS} earlier={EARLIER} locale="en-GB" />
        <svg ref={pointer} aria-hidden viewBox="0 0 20 20" className={s.hand}><path d="M2.2 1.6l14 6.5-5.9 1.8-2.6 5.6z" fill="#0c0d10" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" /></svg>
      </div>
    </section>
  );
}
