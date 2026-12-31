"use client";

import { Archive, Clock3, MailOpen } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SwipeList, SwipeRow } from "@/registry/moonlit/swipe-list";
import type { Demo } from "./types";
import { Tip } from "./tip";
import { part } from "@/site/parts/swipe-list";

const mail = [
  { id: "priya", who: "Priya", tone: "#c92c6c", when: "09:12", about: "The rough paper, or the smooth?", new: true },
  { id: "tide", who: "Tide tables", tone: "#26407f", when: "08:40", about: "High water at 07:12 and 19:40 tomorrow" },
  { id: "print", who: "Harbour Press", tone: "#12805a", when: "08:31", about: "Your sheets are dry and can be collected" },
  { id: "news", who: "The Paper Shop", tone: "#a35c00", when: "07:58", about: "Twelve new colours, and one we stopped" },
  { id: "bus", who: "Coast buses", tone: "#5f626b", when: "07:30", about: "The 14 is not running on Sunday" },
  { id: "tom", who: "Tom", tone: "#12805a", when: "Tue", about: "Yes, 22:00 to 07:00 makes sense" },
  { id: "kofi", who: "Kofi", tone: "#a35c00", when: "Tue", about: "I found the green door key", new: true },
];

type Mail = { id: string; who: string; tone: string; when: string; about: string; new?: boolean };
function Letter({ of }: { of: Mail }) {
  return (
    <span className="flex items-center gap-3 px-4 py-[11px]">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-semibold text-white" style={{ background: of.tone }}>{of.who.replace("The ", "")[0]}</span>
      <span className="grid min-w-0 flex-1">
        <span className="flex items-baseline gap-2"><span className={of.new ? "font-[570]" : "font-medium"}>{of.who}</span>{of.new && <span className="size-[7px] rounded-full bg-(--moon-brand)"><span className="sr-only">, new</span></span>}<span className="ms-auto text-[12px] text-muted-foreground tabular-nums">{of.when}</span></span>
        <span className="truncate text-[13px]/[18px] text-muted-foreground">{of.about}</span>
      </span>
    </span>
  );
}

function Post() {
  const [left, setLeft] = useState<Mail[]>(mail);
  const read = (id: string) => setLeft((l) => l.map((m) => (m.id === id ? { ...m, new: false } : m)));
  const away = (ids: string[]) => setLeft((l) => l.filter((m) => !ids.includes(m.id)));
  return (
    <div className="mx-auto w-full max-w-[430px]">
      <div className="rounded-[18px] bg-muted p-1.5 text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
        <div className="overflow-clip rounded-[13px] bg-card shadow-(--moon-elevation-sheet)">
          <div className="flex h-12 items-center justify-between border-b px-4">
            <h2 className="text-[15px] font-[570] tracking-[-0.01em]">Post</h2>
            <span className="text-[13px] text-muted-foreground tabular-nums">{left.length ? `${left.length} letters` : ""}</span>
          </div>
          {left.length ? (
            <SwipeList
              label="Post"
              start={{ label: "Archive", done: "Archived", icon: <Archive />, letter: "e", tone: "good", onAct: away }}
              end={{ label: "Later", done: "Put off", icon: <Clock3 />, letter: "l", tone: "wait", onAct: away }}
            >
              {left.map((m) => <SwipeRow key={m.id} id={m.id} onOpen={() => read(m.id)}><Letter of={m} /></SwipeRow>)}
            </SwipeList>
          ) : (
            <p className="grid justify-items-center gap-2.5 py-20 text-[13.5px] text-muted-foreground"><MailOpen aria-hidden className="size-5" /> All read. <button type="button" className="font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-ring" onClick={() => setLeft(mail)}>Put them back</button></p>
          )}
        </div>
      </div>
      <p className="px-3 pt-3 text-[13px]/[18px] text-muted-foreground"><Tip touch="Pull one aside, keep hold, and move down.">Pull one aside, keep hold, and move down. Or Shift and ↓, then E.</Tip></p>
    </div>
  );
}

function Proof() {
  return <Post />;
}

/** Tile: one is pulled, and two more come with it. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!run || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const face = box.current?.querySelector<HTMLElement>("[data-swipe='tide'] .moon-swipe-face");
    if (!face) return;
    const r = face.getBoundingClientRect();
    const send = (type: string, dx: number, dy: number, to: EventTarget = window) => to.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: r.left + 30 + dx, clientY: r.top + r.height / 2 + dy, pointerId: 79, button: 0 }));
    send("pointerdown", 0, 0, face);
    const t0 = performance.now();
    let frame = 0;
    const t: number[] = [];
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 1700);
      const x = 96 * (1 - (1 - Math.min(1, k * 2.4)) ** 3);
      send("pointermove", x, Math.max(0, (k - 0.42) / 0.58) * r.height * 2);
      if (k < 1) frame = requestAnimationFrame(step);
      else t.push(window.setTimeout(() => send("pointerup", 96, r.height * 2), 420), window.setTimeout(() => setRound((n) => n + 1), 3000));
    };
    frame = requestAnimationFrame(step);
    return () => (cancelAnimationFrame(frame), t.forEach(clearTimeout), void send("pointercancel", 0, 0));
  }, [run]);
  return (
    <div ref={box} className="-mx-6 w-[300px] scale-[0.82] overflow-clip rounded-[14px] bg-card text-foreground shadow-(--moon-elevation-float)">
      <SwipeList key={round} label="Post" start={{ label: "Archive", done: "Archived", icon: <Archive />, letter: "e", tone: "good" }}>
        {mail.slice(0, 4).map((m) => <SwipeRow key={m.id} id={m.id}><Letter of={m} /></SwipeRow>)}
      </SwipeList>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
