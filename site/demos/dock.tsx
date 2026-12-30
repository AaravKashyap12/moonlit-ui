"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Dock, DockCarry, DockGap, DockItem } from "@/registry/moonlit/dock";
import { BinArt, CalendarArt, HomeArt, MailArt, NotesArt, PhotosArt, PressArt, VoiceArt } from "./dock-icons";
import { Tip } from "./tip";
import type { Demo } from "./types";
import { part } from "@/site/parts/dock";

type Thing = { name: string; kind: "page" | "picture" | "sound"; size: string };
const things: Thing[] = [
  { name: "Cover.pdf", kind: "page", size: "2 pages" },
  { name: "Moonrise.png", kind: "picture", size: "4.1 MB" },
  { name: "Interview.m4a", kind: "sound", size: "12 min" },
];

/** What each file looks like. */
function Sheet({ kind }: { kind: Thing["kind"] }) {
  if (kind === "picture")
    return (
      <svg viewBox="0 0 92 68" aria-hidden className="block w-[92px] rounded-[6px] shadow-[0_0_0_1px_rgb(12_13_16/0.1),0_1px_2px_rgb(12_13_16/0.12)]">
        <rect width="92" height="68" rx="6" fill="#1c2a55" />
        <circle cx="62" cy="24" r="12" fill="#f3efe2" />
        <path d="M0 47c14-10 25-11 38-4 11 6 19 5 29 0 9-4 17-4 25-1v20a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6Z" fill="#0d1530" />
        <path d="M12 14h.01M28 9h.01M38 24h.01M82 12h.01M20 30h.01" stroke="#fff" strokeOpacity=".75" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  if (kind === "sound")
    return (
      <span className="grid h-[68px] w-[92px] place-items-center rounded-[6px] bg-[#15171d] dark:bg-[#2a2d36] shadow-[0_0_0_1px_rgb(12_13_16/0.1),0_1px_2px_rgb(12_13_16/0.12)]">
        <svg viewBox="0 0 72 32" aria-hidden className="w-[72px]">
          {[6, 12, 20, 9, 26, 16, 30, 12, 22, 8, 18, 28, 14, 7, 11].map((h, i) => (
            <path key={i} d={`M${3 + i * 4.7} ${16 - h / 2}v${h}`} stroke={i < 6 ? "#fff" : "#6d7280"} strokeWidth="2.2" strokeLinecap="round" />
          ))}
        </svg>
      </span>
    );
  return (
    <svg viewBox="0 0 62 80" aria-hidden className="block w-[62px] rounded-[4px] shadow-[0_0_0_1px_rgb(12_13_16/0.1),0_1px_2px_rgb(12_13_16/0.12)]">
      <rect width="62" height="80" rx="4" fill="#fff" />
      <circle cx="31" cy="27" r="13" fill="#0c0d10" />
      <path d="M27 38.800c-1-6 .5-10 4.500-12.500-2-3.500-2.500-6.500-1.500-8.500 2 1 3.200 3.500 3.600 7 1-3 2.600-5 4.600-5.500.4 3-.6 6-2.800 8.600 2.500 3 2.800 6.500 1.200 9.900A13 13 0 0 1 27 38.800Z" fill="#fff" />
      <path d="M13 51h36" stroke="#0c0d10" strokeWidth="3" strokeLinecap="round" />
      <path d="M13 59h36M13 64.500h36M13 70h22" stroke="#c9ccd6" strokeWidth="1.800" strokeLinecap="round" />
    </svg>
  );
}

const narrow = "(max-width: 480px)";
const useNarrow = () =>
  useSyncExternalStore(
    (run) => {
      const m = matchMedia(narrow);
      m.addEventListener("change", run);
      return () => m.removeEventListener("change", run);
    },
    () => matchMedia(narrow).matches,
    () => false,
  );

function Desk() {
  const phone = useNarrow();
  const [open, setOpen] = useState("Notes");
  const [mail, setMail] = useState(2);
  const it = (name: string) => ({ label: name, active: open === name || name === "Mail", onClick: () => setOpen(name) });
  return (
    <div className="mx-auto flex h-[440px] w-full max-w-[720px] flex-col rounded-[18px] bg-muted p-1.5 pb-5">
      <div className="flex min-h-0 flex-1 flex-col rounded-[13px] bg-card shadow-(--moon-elevation-sheet)">
        <div className="flex h-11 items-center justify-between gap-3 border-b px-4 text-[13px]/[18px]">
          <span className="font-medium text-foreground">Desk</span>
          <span className="truncate text-muted-foreground">
            <Tip touch="Tap a file, then an app.">Drag a file to the dock, or press it and choose.</Tip>
          </span>
        </div>
        <div className="flex flex-1 flex-wrap items-center justify-center gap-x-10 gap-y-3 px-3 max-sm:gap-x-3">
          {things.map((t) => (
            <DockCarry key={t.name} thing={t} label={t.name}>
              <span className="flex w-[104px] flex-col items-center gap-2.5 py-1 max-sm:w-[84px]">
                <span className="grid h-[84px] place-items-center max-sm:scale-[0.86]">
                  <Sheet kind={t.kind} />
                </span>
                <span className="text-center text-[12.5px]/[16px]">
                  <span className="block font-medium text-foreground">{t.name}</span>
                  <span className="block text-muted-foreground tabular-nums">{t.size}</span>
                </span>
              </span>
            </DockCarry>
          ))}
        </div>
      </div>
      <div className="mt-5">
        <Dock label="Apps">
          <DockItem {...it("Notes")} takes={(t: Thing) => (t.kind === "sound" ? "Write it out as text" : "Add to today’s note")} onTake={(t: Thing) => (t.kind === "sound" ? "Written out in Notes" : "Added to today’s note")}>
            <NotesArt />
          </DockItem>
          <DockItem
            {...it("Mail")}
            count={mail}
            takes={() => "Send in a message"}
            onTake={() => {
              setMail((n) => n + 1);
              return "Waiting in a new message";
            }}
          >
            <MailArt />
          </DockItem>
          {!phone && (
            <DockItem {...it("Calendar")}>
              <CalendarArt />
            </DockItem>
          )}
          <DockItem {...it("Photos")} takes={(t: Thing) => t.kind === "picture" && "Keep in Photos"} onTake={() => "Kept in Photos"}>
            <PhotosArt />
          </DockItem>
          <DockItem {...it("Recorder")} takes={(t: Thing) => t.kind === "sound" && "Play from the start"} onTake={() => "Playing"}>
            <VoiceArt />
          </DockItem>
          <DockItem {...it("Printer")} takes={(t: Thing) => t.kind !== "sound" && "Print one copy"} onTake={() => "Printing one copy"}>
            <PressArt />
          </DockItem>
          {!phone && <DockGap />}
          <DockItem {...it("Bin")} takes={() => "Throw away"} onTake={() => "In the bin"}>
            <BinArt />
          </DockItem>
        </Dock>
      </div>
    </div>
  );
}

const pages = [
  { name: "Home", Art: HomeArt, title: "Night walks, printed.", line: "Photographs from the coast road, and how each one was made." },
  { name: "Photographs", Art: PhotosArt, title: "Forty nights", line: "The ones worth keeping, in the order they were taken." },
  { name: "Notes", Art: NotesArt, title: "Notes", line: "Paper, exposure times, and where to park." },
  { name: "Write to me", Art: MailArt, title: "Write to me", line: "I answer on Sundays, usually with a cup of tea." },
];

function Links() {
  const [at, setAt] = useState(0);
  return (
    <div className="mx-auto flex h-[380px] w-full max-w-[720px] flex-col justify-between rounded-[18px] bg-card p-5 shadow-(--moon-elevation-sheet)">
      <div className="px-3 pt-6 max-sm:px-0">
        <p className="text-[34px]/[38px] font-medium tracking-[-0.035em] text-foreground max-sm:text-[27px]/[31px]">{pages[at].title}</p>
        <p className="mt-3 max-w-[38ch] text-[15px]/[22px] text-muted-foreground">{pages[at].line}</p>
      </div>
      <Dock label="Site" size={42} grow={1.4}>
        {pages.map(({ name, Art }, i) => (
          <DockItem
            key={name}
            label={name}
            href={`#${name.toLowerCase().replaceAll(" ", "-")}`}
            aria-current={at === i ? "page" : undefined}
            onClick={(e) => {
              e.preventDefault();
              setAt(i);
            }}
          >
            <Art />
          </DockItem>
        ))}
      </Dock>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "links" ? <Links /> : <Desk />;
}

/** Tile: the swell runs along the bar once and settles. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!run || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bar = box.current?.querySelector<HTMLElement>("[role='toolbar']");
    if (!bar) return;
    const t0 = performance.now();
    let frame = 0;
    const send = (type: string, x = 0) => bar.dispatchEvent(new PointerEvent(type, { bubbles: type !== "pointerleave", clientX: x, pointerType: "mouse" }));
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1500);
      const r = bar.getBoundingClientRect();
      send("pointermove", r.left + r.width * (0.1 + 0.72 * (1 - (1 - k) ** 2.4)));
      if (k < 1) frame = requestAnimationFrame(step);
      else timer = window.setTimeout(() => send("pointerout"), 900);
    };
    let timer = 0;
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      send("pointerout");
    };
  }, [run]);
  return (
    <div ref={box} className="w-[270px] pt-6">
      <Dock label="Apps" size={40}>
        <DockItem label="Notes" active><NotesArt /></DockItem>
        <DockItem label="Mail" active count={2}><MailArt /></DockItem>
        <DockItem label="Calendar"><CalendarArt /></DockItem>
        <DockItem label="Photos"><PhotosArt /></DockItem>
        <DockItem label="Recorder"><VoiceArt /></DockItem>
      </Dock>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
