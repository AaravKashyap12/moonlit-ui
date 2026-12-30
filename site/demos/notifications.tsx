"use client";

import { BellOff, Check, MessageCircle, Send, UserPlus } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Notification, NotificationGroup, Notifications, laterFrom, type Later } from "@/registry/moonlit/notifications";
import type { Demo } from "./types";
import { Tip } from "./tip";
import { part } from "@/site/parts/notifications";

/** A Wednesday afternoon. Yours is `new Date()`. */
const NOW = new Date(2026, 11, 30, 15, 20);

function Face({ children, tone, badge }: { children: React.ReactNode; tone: string; badge?: React.ReactNode }) {
  return (
    <span className="relative grid size-9 place-items-center rounded-full text-[12.5px] font-semibold text-white" style={{ background: tone }}>
      {children}
      {badge && <span className="absolute -bottom-0.5 -end-1 grid size-[18px] place-items-center rounded-full bg-card text-foreground shadow-[0_0_0_1px_var(--border)] [&_svg]:size-[11px] [&_svg]:stroke-[2.4]">{badge}</span>}
    </span>
  );
}
const Job = ({ children, tone }: { children: React.ReactNode; tone: string }) => (
  <span className="grid size-9 place-items-center rounded-[11px] text-white [&_svg]:size-[17px] [&_svg]:stroke-[2.2]" style={{ background: tone }}>
    {children}
  </span>
);

const all = [
  { id: "priya", day: "Today", time: "4 min", unread: true, picture: <Face tone="#c92c6c" badge={<MessageCircle />}>PN</Face>, title: "Priya asked you to look at Faster search", more: "Can you check the empty state before Friday?" },
  { id: "ready", day: "Today", time: "18 min", unread: true, picture: <Job tone="#2f5bff"><Send /></Job>, title: "Release 4.2 is ready to send", more: "To 2,310 people. Nothing goes out until you say so." },
  { id: "tom", day: "Today", time: "1 h", picture: <Face tone="#12805a" badge={<MessageCircle />}>TL</Face>, title: "Tom answered you in Quiet hours", more: "Yes, 22:00 to 07:00 makes sense." },
  { id: "export", day: "Yesterday", time: "16:04", picture: <Job tone="#12805a"><Check /></Job>, title: "Your export is finished", more: "Readers in December, 4,102 rows." },
  { id: "press", day: "Yesterday", time: "11:30", picture: <Face tone="#a35c00" badge={<UserPlus />}>KM</Face>, title: "Kofi added you to the press list" },
];

function Centre({ ids, asking, }: { ids?: string[]; asking?: string }) {
  const later = useMemo(() => laterFrom(NOW), []);
  const [told, setTold] = useState<string | null>(null);
  const [read, setRead] = useState<string[]>([]);
  const list = all.filter((n) => !ids || ids.includes(n.id));
  const days = [...new Set(list.map((n) => n.day))];
  return (
    <div className="w-full max-w-[404px]">
      <div className="rounded-[18px] bg-muted p-2 pt-2.5 shadow-[inset_0_0_0_1px_var(--border)]">
        <Notifications
          later={later}
          onLater={(_, when: Later) => setTold(`Put away. ${when.says}.`)}
          onClear={() => setTold("Cleared.")}
          empty={
            <span className="grid justify-items-center gap-2.5">
              <BellOff aria-hidden className="size-5" /> Nothing waiting. Enjoy it.
            </span>
          }
          action={!!list.length && (
            <button type="button" onClick={() => setRead(all.map((n) => n.id))} className="h-8 rounded-[9px] px-2.5 text-[13px] font-medium text-muted-foreground outline-none hover:bg-foreground/5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
              Mark all read
            </button>
          )}
        >
          {days.map((day) => (
            <NotificationGroup key={day} label={day}>
              {list.filter((n) => n.day === day).map((n) => (
                <Notification key={n.id} id={n.id} picture={n.picture} title={n.title} time={n.time} unread={n.unread && !read.includes(n.id)} defaultLater={asking === n.id} onOpen={() => setRead((r) => [...r, n.id])}>
                  {n.more}
                </Notification>
              ))}
            </NotificationGroup>
          ))}
        </Notifications>
      </div>
      <p className="mt-3 px-2.5 text-[13px]/[18px] text-muted-foreground">
        {told ?? (list.length ? <Tip touch="Pull one to the right and watch the time.">Pull one to the right and watch the time, or press L.</Tip> : "New ones arrive at the top.")}
      </p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return (
    <div className="flex w-full justify-center">
      <Centre key={state} ids={state === "empty" ? [] : undefined} asking={state === "times" ? "ready" : undefined} />
    </div>
  );
}

/** Tile: one is pulled along the ruler to tomorrow, and comes back. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  const later = useMemo(() => laterFrom(NOW), []);
  useEffect(() => {
    if (!run || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const face = box.current?.querySelector<HTMLElement>("[data-note='ready'] .moon-note-face");
    if (!face) return;
    const send = (type: string, x: number) => face.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: 10, pointerId: 77, button: 0, isPrimary: true }));
    send("pointerdown", 0);
    const t0 = performance.now();
    let frame = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1500);
      send("pointermove", 178 * (1 - (1 - k) ** 3));
      if (k < 1) frame = requestAnimationFrame(step);
      else {
        timer = window.setTimeout(() => send("pointerup", 178), 260);
        back = window.setTimeout(() => setRound((r) => r + 1), 2600);
      }
    };
    let timer = 0;
    let back = 0;
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      clearTimeout(back);
      send("pointercancel", 0);
    };
  }, [run]);
  return (
    <div ref={box} className="-mx-[24px] w-[300px] scale-[0.86]">
      <Notifications key={round} later={later} title="Today" className="[&_header]:mb-0">
        <ul className="grid gap-[5px]">
          {all.slice(1, 3).map((n) => (
            <Notification key={n.id} id={n.id} picture={n.picture} title={n.title} time={n.time} unread={n.unread}>
              {n.more}
            </Notification>
          ))}
        </ul>
      </Notifications>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
