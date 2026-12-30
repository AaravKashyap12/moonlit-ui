"use client";

import { Camera, Clock, Link2, MapPin, Share, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ShareSheet, ShareTags, type ShareExtra, type ShareTo } from "@/registry/moonlit/share-sheet";
import type { Demo } from "./types";
import { part } from "@/site/parts/share-sheet";

const Moonrise = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 150 180" preserveAspectRatio="xMidYMid slice" aria-hidden className={className}>
    <rect width="150" height="180" fill="#1c2a55" />
    {Array.from({ length: 18 }, (_, i) => <circle key={i} cx={(i * 47 + 9) % 150} cy={(i * 23 + 6) % 84} r={i % 5 ? 0.8 : 1.3} fill="#fff" opacity=".8" />)}
    <circle cx="96" cy="60" r="21" fill="#f3efe2" />
    <path d="M0 118h150v62H0z" fill="#142048" />
    <path d="M82 124h30M88 132h20M78 141h36M92 150h12" stroke="#f3efe2" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
    <path d="M0 108h66v7H0zM8 115h4v52H8zM28 115h4v46h-4zM48 115h4v40h-4z" fill="#0a1028" />
    <path d="M54 92h3v16h-3zM51 88h9l-1.500 5h-6z" fill="#0a1028" /><circle cx="55.500" cy="91" r="2.200" fill="#ffd36b" />
  </svg>
);
const extras: ShareExtra[] = [
  { id: "place", label: "Place", value: "The old pier", icon: <MapPin aria-hidden />, says: "the place" },
  { id: "time", label: "Time", value: "Tue 21:40", icon: <Clock aria-hidden />, says: "the time" },
  { id: "camera", label: "Camera", value: "Your phone", icon: <Camera aria-hidden />, says: "the camera" },
  { id: "name", label: "Name", value: "Ada Lindqvist", icon: <UserRound aria-hidden />, says: "your name" },
];
const Face = ({ of, c }: { of: string; c: string }) => <span style={{ background: c }} className="text-[16px] font-semibold text-white">{of}</span>;
const to: ShareTo[] = [
  { id: "priya", label: "Priya", picture: <Face of="PN" c="#c92c6c" /> },
  { id: "tom", label: "Tom", picture: <Face of="TL" c="#12805a" /> },
  { id: "kofi", label: "Kofi", picture: <Face of="KM" c="#a35c00" /> },
  { id: "link", label: "Anyone with the link", says: "anyone with the link", picture: <span className="bg-foreground text-background"><Link2 className="size-5" /></span>, without: ["place", "camera", "name"] },
];
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function Phone({ start, fails }: { start?: boolean; fails?: boolean }) {
  const [screen, setScreen] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const tries = useRef(0);
  // it opens once there is a screen to open in
  useEffect(() => {
    if (screen && start) setOpen(true);
  }, [screen, start]);
  return (
    <div className="mx-auto h-[620px] w-full max-w-[372px] rounded-[38px] bg-[#0c0d10] p-[7px] shadow-[0_0_0_1px_rgb(0_0_0/0.4),inset_0_0_0_1.5px_rgb(255_255_255/0.14)] max-sm:h-[590px] dark:bg-black dark:shadow-[0_0_0_1px_rgb(255_255_255/0.2)]">
      <div ref={setScreen} className="relative flex h-full flex-col overflow-clip rounded-[31px] bg-background text-foreground">
        <div className="min-h-0 flex-1 bg-[#0a1028]"><Moonrise className="block size-full" /></div>
        <div className="flex items-center gap-2 py-3 pe-3 ps-5">
          <div className="min-w-0 flex-1"><h2 className="text-[16px]/[22px] font-[570]">Moonrise.png</h2><p className="text-[13px]/[18px] text-muted-foreground">Tuesday, from the old pier</p></div>
          <button type="button" aria-label="Share Moonrise.png" aria-haspopup="dialog" onClick={() => setOpen(true)} className="grid size-11 place-items-center rounded-[13px] outline-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><Share aria-hidden className="size-5" /></button>
        </div>
        <ShareSheet
          title="Moonrise.png"
          preview={<Moonrise />}
          extras={extras}
          to={to}
          open={open}
          onOpenChange={setOpen}
          container={screen}
          onShare={async () => {
            await wait(500);
            if (fails && !tries.current++) throw new Error("no signal");
          }}
        />
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Phone key={state} start={state !== "page"} fails={state === "failed"} />;
}

/** Tile: the place is untied, then the name, and the line says what is left. */
function Tile({ run }: { run: number }) {
  const [off, setOff] = useState<string[]>([]);
  useEffect(() => {
    if (!run) return;
    setOff([]);
    const t = [["place"], ["place", "name"], ["place", "camera", "name"], []].map((o, i) => window.setTimeout(() => setOff(o), [600, 1400, 2200, 3900][i]));
    return () => t.forEach(clearTimeout);
  }, [run]);
  const says = extras.filter((e) => !off.includes(e.id)).map((e) => e.says!);
  return (
    <div onClick={(e) => e.preventDefault()} className="-mx-11 -my-6 w-[360px] scale-[0.76] rounded-[20px] bg-popover px-5 pb-4 pt-5 text-foreground shadow-(--moon-elevation-float)">
      <ShareTags preview={<Moonrise />} extras={extras} kept={(id) => !off.includes(id)} onKeep={(id, keep) => setOff((o) => (keep ? o.filter((x) => x !== id) : [...o, id]))} />
      <p className="mt-4 grid h-10 content-center text-balance text-center text-[14px]/[20px]">Priya will see {["the picture", ...says].slice(0, -1).join(", ")}{says.length ? ` and ${says[says.length - 1]}` : "the picture and nothing else"}.</p>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
