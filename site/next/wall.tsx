"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, FileText, Paperclip } from "lucide-react";
import { cn } from "@/lib/utils";
import { demos } from "@/site/demos";
import { partById } from "@/site/catalogue";
import { Lantern, type Voice } from "./lantern";
import styles from "./next.module.css";

/* A wall of parts, all of them at work. One question goes across it: it is typed, thought about, answered with its sources, and it asks before it does anything. */

const ASK = "Which invoices are late, and what should I do?";
const STEPS = [
  ["Read 12 invoices", "0.4 s"],
  ["Checked them against the bank", "1.1 s"],
  ["Looked at who pays late", "0.6 s"],
  ["Wrote three reminders", "0.9 s"],
] as const;
const ANSWER: (string | number)[] = [..."Three are late, £8,185 in all. Halden Press is the one to chase:".split(" "), 1, ..."it is 21 days over, and they paid in two days last time you rang.".split(" "), 2, ..."The other two are only a few days out, so a short note will do.".split(" ")];
const SOURCES = ["INV-2039, Halden Press", "Call notes, 4 November"];

type Beat = "type" | "think" | "answer" | "ask" | "hold" | "sent";

function useStory() {
  // the page opens in the middle of the work, not on an empty card
  const [beat, setBeat] = useState<Beat>("think");
  const [n, setN] = useState(2);
  const [here, setHere] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setHere(e.isIntersecting));
    if (host.current) io.observe(host.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!here) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      const t = setTimeout(() => { setBeat("ask"); setN(99); }, 0);
      return () => clearTimeout(t);
    }
    const next = (b: Beat, ms: number) => setTimeout(() => { setBeat(b); setN(0); }, ms);
    const count = (every: number, to: number, then: Beat, rest: number) => (n < to ? setTimeout(() => setN(n + 1), every) : next(then, rest));
    const t =
      beat === "type" ? count(n === 0 ? 900 : 46, ASK.length, "think", 520)
      : beat === "think" ? count(780, STEPS.length, "answer", 420)
      : beat === "answer" ? count(62, ANSWER.length, "ask", 700)
      : beat === "ask" ? next("hold", 1500)
      : beat === "hold" ? next("sent", 1500)
      : next("type", 4600);
    return () => clearTimeout(t);
  }, [beat, n, here]);
  return { beat, n, host };
}

const at = (b: Beat) => ["type", "think", "answer", "ask", "hold", "sent"].indexOf(b);

function Slab({ children, name, id, lift, className, style }: { children: React.ReactNode; name?: string; id?: string; lift?: boolean; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={cn(styles.slab, className)} data-lift={lift || undefined} style={style}>
      {children}
      {name && <a href={id ? `/components/${id}` : "#"} className={styles.name}>{name}</a>}
    </div>
  );
}

/** One of the library's own parts, going through its movement every so often. */
function Part({ id, run, h = 188, className }: { id: string; run: number; h?: number; className?: string }) {
  const Tile = demos[id].Tile;
  return (
    <Slab name={partById[id].name} id={id} className={className}>
      <div inert className="grid place-items-center overflow-clip rounded-[inherit]" style={{ height: h }}>
        <Tile run={run} />
      </div>
    </Slab>
  );
}

function Thread({ beat, n }: { beat: Beat; n: number }) {
  const asked = at(beat) > 0;
  const typed = beat === "type" ? ASK.slice(0, n) : "";
  const shown = beat === "answer" ? n : at(beat) > 2 ? ANSWER.length : 0;
  return (
    <Slab lift className="flex h-[476px] flex-col p-5">
      <div className="flex items-center justify-between text-[13px]/[18px]">
        <p className="font-medium">Northfield Studio</p>
        <p className="text-muted-foreground">Bookkeeping</p>
      </div>
      <div className="mt-5 min-h-0 flex-1 text-[15px]/[23px]">
        {!asked && (
          <p className={cn(styles.word, "pt-10 text-center font-editorial text-[26px]/[32px] tracking-[-0.02em]")}>
            <span className={styles.byDay}>Good afternoon.</span>
            <span className={styles.byNight}>Still up?</span>
            <span className="mt-1.5 block font-sans text-[13.5px]/[20px] tracking-normal text-muted-foreground">Your books are up to date as of 14:02.</span>
          </p>
        )}
        {asked && (
          <p className={cn(styles.word, "ml-auto w-fit max-w-[88%] rounded-[16px] rounded-br-[5px] bg-(--muted) px-3.5 py-2")}>{ASK}</p>
        )}
        {asked && (
          <p className={cn(styles.word, "mt-4 flex items-center gap-2 text-[13px]/[18px] text-muted-foreground")}>
            {beat === "think" ? <>Working<span className="tabular-nums">· step {Math.min(n + 1, STEPS.length)} of {STEPS.length}</span></> : <><Check className="size-3.5" />Four steps, 3.0 s</>}
          </p>
        )}
        <p className="mt-2 text-pretty">
          {ANSWER.slice(0, shown).map((w, i) =>
            typeof w === "number" ? (
              <span key={i} className={cn(styles.word, "mr-1.5 -ml-0.5 inline-flex size-[17px] items-center justify-center rounded-full align-[1px] text-[10.5px]/none font-semibold", styles.lamp)}>{w}</span>
            ) : (
              <span key={i} className={cn(styles.word, "inline-block whitespace-pre")}>{w} </span>
            ),
          )}
        </p>
        {at(beat) > 2 && (
          <ul className="mt-3 space-y-1">
            {SOURCES.map((s, i) => (
              <li key={s} className={cn(styles.tick, "flex items-center gap-2 text-[13px]/[20px] text-muted-foreground")} style={{ animationDelay: `${i * 90}ms` }}>
                <FileText className="size-3.5" />{s}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="rounded-[14px] bg-(--muted) p-3">
        <p className={cn("h-[22px] truncate text-[14.5px]/[22px]", !typed && "text-muted-foreground")}>
          {typed || (beat === "type" ? "" : "Ask about your books")}
          {beat === "type" && <i className={styles.caret} />}
        </p>
        <div className="mt-3 flex items-center justify-between">
          <span className="flex items-center gap-2 text-[13px]/[18px] text-muted-foreground"><Paperclip className="size-4" />12 invoices</span>
          <span className={cn("grid size-8 place-items-center rounded-full transition-[scale,opacity] duration-300", styles.lamp, beat === "type" && n < ASK.length && "scale-90 opacity-45")}><ArrowUp className="size-4" strokeWidth={2.4} /></span>
        </div>
      </div>
    </Slab>
  );
}

function Run({ beat, n }: { beat: Beat; n: number }) {
  const done = beat === "think" ? n : at(beat) > 1 ? STEPS.length : 0;
  return (
    <Slab className="p-5">
      <p className="text-[13px]/[18px] font-medium">What it did</p>
      <ol className="relative mt-3.5 space-y-3">
        <span aria-hidden className="absolute top-2 bottom-2 left-[7px] w-px bg-(--border)" />
        <span aria-hidden className="absolute top-2 left-[7px] w-px bg-(--lamp) transition-[height] duration-700 ease-(--ease-quiet)" style={{ height: `calc((100% - 16px) * ${Math.max(0, done - 1) / (STEPS.length - 1)})` }} />
        {STEPS.map(([what, took], i) => (
          <li key={what} className={cn("relative flex items-baseline gap-3 pl-7 text-[13.5px]/[18px] transition-opacity duration-500", i > done && "opacity-40")}>
            <span className={cn("absolute top-[1.5px] left-0 grid size-[15px] place-items-center rounded-full transition-[background-color,box-shadow] duration-500", i < done ? styles.lamp : "bg-(--card) shadow-[inset_0_0_0_1.5px_var(--moon-border-strong)]")}>
              {i < done && <Check className="size-2.5" strokeWidth={3.4} />}
            </span>
            <span className="flex-1">{what}</span>
            <span className={cn("text-[12px] text-muted-foreground tabular-nums transition-opacity duration-500", i >= done && "opacity-0")}>{took}</span>
          </li>
        ))}
      </ol>
    </Slab>
  );
}

function Approve({ beat, button }: { beat: Beat; button: React.RefObject<HTMLButtonElement | null> }) {
  const sent = beat === "sent";
  const ready = at(beat) > 2;
  return (
    <Slab lift={ready && !sent} className="p-5 transition-[box-shadow] duration-700">
      <p className="text-[13px]/[18px] text-muted-foreground">{sent ? "Done" : ready ? "Needs your say" : "Approvals"}</p>
      <p key={String(ready)} className={cn(styles.word, "mt-1 text-[16px]/[22px] font-medium")}>{ready ? "Send three reminders?" : "Nothing waiting for you"}</p>
      <div className={cn("mt-3 flex -space-x-2 transition-opacity duration-500", !ready && "opacity-30")}>
        {["ines", "kofi", "mei"].map((f) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={f} src={`/art/face-${f}.avif`} alt="" className="size-8 rounded-full object-cover shadow-[0_0_0_2px_var(--card)]" />
        ))}
      </div>
      <button ref={button} type="button" className={cn("relative mt-4 h-11 w-full overflow-clip rounded-[13px] text-[14.5px] font-medium transition-[background-color,color,opacity] duration-500", sent ? "bg-(--muted) text-foreground" : "bg-foreground text-background", !ready && "opacity-35")}>
        <span aria-hidden className={cn("absolute inset-0 origin-left", styles.lamp)} style={{ transform: `scaleX(${beat === "hold" ? 1 : 0})`, transition: beat === "hold" ? "transform 1300ms linear" : "transform 300ms", opacity: sent ? 0 : 1 }} />
        <span className={cn("relative inline-flex items-center gap-2 transition-colors duration-500", beat === "hold" && "text-(--lamp-ink)")}>{sent ? <><Check className="size-4" />Sent, 3 of 3</> : "Hold to send"}</span>
      </button>
    </Slab>
  );
}

const SAID: Record<Voice, string> = { listening: "“What’s due on Friday?”", thinking: "Looking at your week", speaking: "Two things, and one can wait." };
function Speaker() {
  const [voice, setVoice] = useState<Voice>("listening");
  useEffect(() => {
    const t = setTimeout(() => setVoice(voice === "listening" ? "thinking" : voice === "thinking" ? "speaking" : "listening"), voice === "thinking" ? 3600 : 4200);
    return () => clearTimeout(t);
  }, [voice]);
  return (
    <Slab className="flex flex-col items-center px-5 pt-6 pb-5">
      <Lantern voice={voice} />
      <p className="mt-4 text-[13px]/[18px] text-muted-foreground capitalize">{voice}</p>
      <p key={voice} className={cn(styles.word, "mt-0.5 font-editorial text-[18px]/[24px] italic")}>{SAID[voice]}</p>
    </Slab>
  );
}

const LIVE = ["peel", "upload", "prints", "chart", "date", "folder", "toast", "command", "score", "signature", "sortable", "witness", "table", "hours"];

export function Wall() {
  const { beat, n, host } = useStory();
  const [runs, setRuns] = useState<Record<string, number>>({});
  const button = useRef<HTMLButtonElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  // one at a time, somewhere on the wall, something moves
  useEffect(() => {
    let i = 0;
    const t = setInterval(() => {
      const id = LIVE[(i++ * 5) % LIVE.length];
      setRuns((r) => ({ ...r, [id]: (r[id] ?? 0) + 1 }));
    }, 1500);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const h = hand.current, w = host.current, b = button.current;
    if (!h || !w || !b) return;
    const o = w.getBoundingClientRect(), r = b.getBoundingClientRect();
    const x = r.left - o.left + r.width * 0.62, y = r.top - o.top + r.height * 0.5;
    if (beat === "ask") {
      h.style.transform = `translate(${x}px, ${y}px)`;
      h.dataset.here = "";
    } else if (beat === "hold") h.dataset.down = "";
    else {
      delete h.dataset.down;
      if (beat === "sent") h.style.transform = `translate(${x + 60}px, ${y + 90}px)`;
      const t = setTimeout(() => delete h.dataset.here, beat === "sent" ? 700 : 0);
      if (beat === "type") h.style.transform = `translate(${x + 190}px, ${y + 240}px)`;
      return () => clearTimeout(t);
    }
  }, [beat, host]);
  const p = (id: string, h?: number) => <Part key={id} id={id} run={runs[id] ?? 0} h={h} />;
  return (
    <div ref={host} className={styles.wall}>
      <div className={cn(styles.column, styles.outer, "w-[290px]")}>{p("prints", 206)}{p("date", 226)}{p("peel", 200)}{p("command", 220)}</div>
      <div className={cn(styles.column, styles.inner, "w-[310px]")}><Run beat={beat} n={n} />{p("chart", 210)}{p("signature", 180)}{p("table", 200)}</div>
      <div className={cn(styles.column, styles.middle, "w-[400px]")}><Thread beat={beat} n={n} />{p("score", 220)}{p("witness", 200)}</div>
      <div className={cn(styles.column, styles.inner, "w-[310px]")}><Approve beat={beat} button={button} /><Speaker />{p("folder", 220)}</div>
      <div className={cn(styles.column, styles.outer, "w-[290px]")}>{p("upload", 190)}{p("toast", 176)}{p("hours", 220)}{p("sortable", 220)}</div>
      <div ref={hand} aria-hidden className={styles.hand}>
        <svg viewBox="0 0 22 22"><path d="M3 2l15 7.2-6.4 1.9L8.6 17.4z" fill="#17171a" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg>
      </div>
    </div>
  );
}
