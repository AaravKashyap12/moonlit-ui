"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate } from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { CopyLine } from "@/site/copy-line";
import { Nav } from "@/site/nav";
import { demos } from "@/site/demos";
import { partById, parts } from "@/site/catalogue";
import { installCommand } from "@/site/prompt";
import { closest, needOf, SHOWN } from "./needs";
import styles from "./one.module.css";

/*
 * An empty page, one sentence and one thing. Say what you need and the thing
 * becomes it. Left alone, the page asks for something else every few seconds.
 * There is one sheet of paper: it is never swapped, it changes its size, and
 * what is on it changes with it.
 */

/** What the page asks for by itself, in order. After the theme toggle it is night until the list comes round. */
const TOUR = ["date", "signature", "score", "table", "confirm", "witness", "theme-toggle", "chart", "command", "prints", "hours", "otp"];
const DWELL = 5600;
const TYPE = 38;
const WIPE = 15;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number, s: AbortSignal) => new Promise<void>((ok, no) => {
  const t = setTimeout(ok, ms);
  s.addEventListener("abort", () => (clearTimeout(t), no(new DOMException("", "AbortError"))), { once: true });
});

/** The sheet a part comes on, if it comes on one: the outermost thing in it with a ground and a shadow. */
function sheetOf(root: HTMLElement) {
  for (const e of root.querySelectorAll<HTMLElement>("*")) {
    const s = getComputedStyle(e);
    if (e.offsetWidth < 150 || e.offsetHeight < 50) continue;
    if (s.boxShadow !== "none" && !/rgba?\([^)]*, 0\)|transparent/.test(s.backgroundColor)) return e;
  }
  return null;
}
type Box = { x: number; y: number; w: number; h: number; r: number };

function Stage({ id }: { id: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const last = useRef<Box | null>(null);
  const holders = useRef(new Map<string, HTMLDivElement>());
  const [on, setOn] = useState([{ id, key: 0 }]);
  const n = useRef(0);

  useEffect(() => {
    setOn((now) => (now.at(-1)!.id === id ? now : [...now.slice(-1), { id, key: ++n.current }]));
  }, [id]);

  const newest = on.at(-1)!;
  useLayoutEffect(() => {
    const el = holders.current.get(String(newest.key));
    const paper = sheet.current, room = stage.current;
    if (!el || !paper || !room) return;
    let gone = false;
    const running: { stop: () => void }[] = [];
    const first = newest.key === 0 && !last.current;
    el.style.opacity = first ? "1" : "0";
    const place = () => {
      const o = room.getBoundingClientRect();
      const card = sheetOf(el);
      const r = (card ?? el).getBoundingClientRect();
      return { box: { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, r: card ? parseFloat(getComputedStyle(card).borderTopLeftRadius) || 12 : 14 }, card: !!card };
    };
    const go = () => {
      if (gone) return;
      // too tall for the window, it is shown a little smaller
      el.style.zoom = "1";
      const fit = Math.min(1, room.clientHeight / Math.max(1, el.offsetHeight));
      if (innerWidth > 1000 && fit < 1) el.style.zoom = String(Math.max(0.7, fit));
      const { box, card } = place();
      const from = last.current;
      last.current = box;
      if (first || calm()) {
        el.style.opacity = "1";
        setOn((now) => now.slice(-1));
        return;
      }
      const old = holders.current.get(String(on.at(-2)?.key));
      if (from) {
        Object.assign(paper.style, { opacity: "1", width: `${from.w}px`, height: `${from.h}px`, transform: `translate(${from.x}px, ${from.y}px)`, borderRadius: `${from.r}px` });
        running.push(animate(0, 1, {
          type: "spring", bounce: 0.12, visualDuration: 0.52,
          onUpdate: (k) => {
            const m = (a: number, b: number) => a + (b - a) * k;
            paper.style.width = `${Math.max(0, m(from.w, box.w))}px`;
            paper.style.height = `${Math.max(0, m(from.h, box.h))}px`;
            paper.style.transform = `translate(${m(from.x, box.x)}px, ${m(from.y, box.y)}px)`;
            paper.style.borderRadius = `${m(from.r, box.r)}px`;
          },
        }));
      }
      if (old) running.push(animate(old, { opacity: 0, filter: "blur(6px)" }, { duration: 0.2 }));
      running.push(animate(el, { opacity: [0, 1], filter: ["blur(8px)", "blur(0px)"] }, { duration: 0.42, delay: 0.24, ease: [0.2, 0.8, 0.12, 1], onComplete: () => {
        if (gone) return;
        el.style.filter = "";
        paper.style.opacity = "0";
        setOn((now) => now.slice(-1));
      } }));
      // what comes without a sheet leaves the paper behind
      if (!card) running.push(animate(paper, { opacity: 0 }, { duration: 0.3, delay: 0.16 }));
    };
    // a part's code may still be on its way: begin when there is something to see
    let tries = 0;
    const look = () => {
      if (gone) return;
      if (el.firstElementChild && el.offsetHeight > 24 && el.querySelector("*")) return go();
      if (++tries < 240) requestAnimationFrame(look);
    };
    look();
    return () => {
      gone = true;
      running.forEach((a) => a.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newest.key]);

  return (
    <div ref={stage} className={styles.stage}>
      <div ref={sheet} aria-hidden className={styles.sheet} />
      {on.map((o, i) => {
        const Part = demos[o.id].Proof;
        return (
          <div key={o.key} ref={(e) => void (e ? holders.current.set(String(o.key), e) : holders.current.delete(String(o.key)))} inert={i < on.length - 1} className={cn(styles.thing, "relative z-[1]")}>
            <Part state={SHOWN[o.id] ?? partById[o.id].states[0]?.id ?? "default"} />
          </div>
        );
      })}
    </div>
  );
}

function Edge({ id, onPick }: { id: string; onPick: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const said = useRef<HTMLParagraphElement>(null);
  const here = parts.findIndex((p) => p.id === id);
  const lift = useCallback((to: number) => {
    ref.current?.querySelectorAll<HTMLElement>("span").forEach((s, i) => s.style.setProperty("--k", Math.exp(-(((i - to) / 2.4) ** 2)).toFixed(3)));
  }, []);
  useEffect(() => lift(here), [here, lift]);
  const at = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return Math.max(0, Math.min(parts.length - 1, Math.floor(((e.clientX - r.left) / r.width) * parts.length)));
  };
  const show = (i: number) => {
    lift(i);
    const p = said.current!, r = ref.current!;
    p.textContent = parts[i].name;
    const x = ((i + 0.5) / parts.length) * r.clientWidth;
    p.style.transform = `translateX(${Math.max(0, Math.min(r.clientWidth - p.offsetWidth, x - p.offsetWidth / 2))}px)`;
  };
  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="Every component"
      aria-valuemin={1}
      aria-valuemax={parts.length}
      aria-valuenow={here + 1}
      aria-valuetext={partById[id].name}
      className={styles.edge}
      onPointerMove={(e) => {
        const i = at(e);
        show(i);
        if (e.buttons && e.currentTarget.hasPointerCapture(e.pointerId) && parts[i].id !== id) onPick(parts[i].id);
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.dataset.held = "";
        show(at(e));
        onPick(parts[at(e)].id);
      }}
      onPointerUp={(e) => delete e.currentTarget.dataset.held}
      onPointerCancel={(e) => delete e.currentTarget.dataset.held}
      onPointerLeave={() => lift(here)}
      onKeyDown={(e) => {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (!by) return;
        e.preventDefault();
        onPick(parts[(here + by + parts.length) % parts.length].id);
      }}
    >
      {parts.map((p, i) => <span key={p.id} data-here={i === here || undefined} />)}
      <p ref={said} aria-hidden className={styles.said} />
    </div>
  );
}

export function One() {
  const [id, setId] = useState(TOUR[0]);
  const [night, setNight] = useState(false);
  const [busy, setBusy] = useState(false);
  const [theirs, setTheirs] = useState(false);
  const asked = useRef<HTMLSpanElement>(null);
  const over = useRef(false);
  const alone = useRef(true);
  const task = useRef<AbortController | null>(null);

  useEffect(() => setNight(document.documentElement.classList.contains("dark")), []);

  /** Rubs out what is there and writes the next thing; the thing itself begins to change before the full stop. */
  const say = useCallback(async (to: string, s: AbortSignal, quick = false) => {
    const el = asked.current!;
    const text = needOf(to);
    void demos[to].Proof;
    if (calm() || quick) {
      el.textContent = text;
      return setId(to);
    }
    setBusy(true);
    const old = el.textContent ?? "";
    let keep = 0;
    while (keep < old.length && old[keep] === text[keep]) keep++;
    for (let i = old.length; i > keep; i -= 1) {
      el.textContent = old.slice(0, i - 1);
      await wait(WIPE, s);
    }
    await wait(120, s);
    const turn = Math.floor(keep + (text.length - keep) * 0.55);
    for (let i = keep + 1; i <= text.length; i++) {
      el.textContent = text.slice(0, i);
      if (i === turn) setId(to);
      await wait(TYPE + (text[i - 1] === " " ? 26 : 0) + Math.random() * 22, s);
    }
    setBusy(false);
  }, []);

  useEffect(() => {
    const c = new AbortController();
    task.current = c;
    (async () => {
      let i = 0;
      for (;;) {
        for (let t = 0; t < DWELL; t += 200) {
          await wait(200, c.signal);
          // being used, looked at or out of sight, it stays as it is
          if (over.current || document.hidden || scrollY > innerHeight * 0.5) t = Math.min(t, DWELL - 1600);
        }
        i = (i + 1) % TOUR.length;
        await say(TOUR[i], c.signal);
        if (TOUR[i] === "theme-toggle") {
          await wait(1500, c.signal);
          setNight((n) => !n);
        }
      }
    })().catch(() => {});
    return () => c.abort();
  }, [say]);

  const take = () => {
    alone.current = false;
    task.current?.abort();
    setBusy(false);
    setTheirs(true);
  };
  const pick = (to: string) => {
    take();
    asked.current!.textContent = needOf(to);
    setId(to);
  };
  const part = partById[id];

  return (
    <div className={cn(styles.page, night ? "dark" : "light")}>
      <Nav current="home" />
      <main id="main" className={styles.main}>
        <div className="min-w-0">
          <p className="mb-7 text-[15px]/[22px] text-muted-foreground">Free, open-source React components.</p>
          <h1 className="sr-only">Moonlit UI. Small things, made beautifully.</h1>
          <div className={cn("display", styles.sentence, styles.hold)}>
            <span className={styles.need}>I need</span>
            <span
              ref={asked}
              role="textbox"
              aria-label="What do you need?"
              contentEditable="plaintext-only"
              suppressContentEditableWarning
              spellCheck={false}
              className={styles.asked}
              onFocus={(e) => {
                take();
                const el = e.currentTarget;
                requestAnimationFrame(() => getSelection()?.selectAllChildren(el));
              }}
              onInput={(e) => {
                const near = closest(e.currentTarget.textContent ?? "");
                if (near) setId(near);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  location.href = `/components/${id}`;
                } else if (e.key === "Escape") e.currentTarget.blur();
              }}
            >
              {needOf(TOUR[0])}
            </span>
            {!theirs && <i aria-hidden data-busy={busy || undefined} className={styles.caret} />}
          </div>
          <div className="mt-10 max-w-[520px]">
            <CopyLine value={installCommand(id)} className="max-w-full [&>*]:h-12 [&>*]:rounded-full [&>*]:pr-4 [&>*]:pl-5" />
            <a href={`/components/${id}`} className="group/go mt-5 inline-flex items-center gap-2 text-[15px]/[22px] font-medium">
              {part.name}
              <ArrowRight aria-hidden className="size-4 drift group-hover/go:translate-x-0.5" />
            </a>
          </div>
        </div>
        <div onPointerEnter={() => (over.current = true)} onPointerLeave={() => (over.current = false)} onFocus={() => (over.current = true)}>
          <Stage id={id} />
        </div>
      </main>
      <Edge id={id} onPick={pick} />
    </div>
  );
}
