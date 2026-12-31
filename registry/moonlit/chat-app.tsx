"use client";

import { ArrowLeft, Check, ChevronDown, ChevronUp, Hash, ListChecks, ThumbsUp } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { Composer } from "./composer";
import { Input } from "./input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover";
import "./moonlit.css";
import "./block.css";
import "./chat-app.css";

/*
 * A chat that can be finished.
 *
 * In every other one, what was decided is a message like any other, and a day later it is under two hundred more.
 * Here somebody says “settle it”. The talk that led there folds up behind one line, which says what was decided and
 * can be opened again by anyone who wants to know why. So a room reads as what has been agreed, with only the talk
 * that is still going left open underneath. Agreeing is the one reaction there is, and enough of it offers to settle.
 */

export type ChatPerson = { id: string; name: string; tint?: string; /** A picture of them. Without one, their initials on their colour. */ src?: string };
export type ChatMessage = {
  id: string;
  from: string;
  /** When, as it should be read: “10:42”. */
  at: string;
  text: string;
  /** Who agrees with it. */
  agree?: string[];
};
export type ChatDecision = {
  id: string;
  /** What was decided, in a line. */
  text: string;
  /** The first and the last message of the talk behind it. */
  from: string;
  to: string;
  by: string;
};
export type ChatRoom = { id: string; name: string; messages: ChatMessage[]; decided?: ChatDecision[]; unread?: number };
export type ChatAppProps = Omit<React.ComponentProps<"section">, "children"> & {
  name?: string;
  rooms?: ChatRoom[];
  people?: ChatPerson[];
  /** Whose screen it is: a person’s id. */
  you?: string;
  defaultRoom?: string;
  onSend?: (room: ChatRoom, text: string, files: File[]) => void | Promise<unknown>;
  onSettle?: (room: ChatRoom, decision: ChatDecision) => void;
  onAgree?: (room: ChatRoom, message: ChatMessage, agree: boolean) => void;
};

/** This many who agree is enough to ask whether it’s settled. */
const ENOUGH = 2;
const minutes = (t: string) => Number(t.split(":")[0]) * 60 + Number(t.split(":")[1]);
const first = (name: string) => name.split(" ")[0];
/** What was asked, without the good morning in front of it. */
const asked = (text: string) => text.match(/[^.!?]*\?/)?.[0].trim() || text;

/** Rooms, the talk in one of them, and everything that has been decided there. */
export function ChatApp({ name = "Fieldnotes", rooms: given = ROOMS, people = PEOPLE, you = "ada", defaultRoom, onSend, onSettle, onAgree, className, ...props }: ChatAppProps) {
  const uid = useId();
  const [rooms, setRooms] = useState(given);
  const [roomId, setRoomId] = useState(defaultRoom ?? given[0]?.id);
  /** On a narrow screen the room covers the list; this says it is in front. */
  const [inside, setInside] = useState(false);
  const [seen, setSeen] = useState<string[]>([]);
  const [open, setOpen] = useState<string[]>([]);
  const [found, setFound] = useState<string | null>(null);
  /** A talk being folded: where it begins, the message that settled it, and what to call it. */
  const [settling, setSettling] = useState<{ from: number; to: number; text: string } | null>(null);
  const talk = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  const room = rooms.find((r) => r.id === roomId) ?? rooms[0];
  const who = (id: string) => people.find((p) => p.id === id) ?? { id, name: id };
  const patch = (next: (r: ChatRoom) => ChatRoom) => setRooms((all) => all.map((r) => (r.id === room.id ? next(r) : r)));

  // a room opens at its newest
  useEffect(() => {
    talk.current?.scrollTo({ top: talk.current.scrollHeight });
  }, [roomId, inside]);

  /** The room as it is read: what was decided, each with its talk folded behind it, and the talk still going. */
  const laid = useMemo(() => {
    const out: ({ kind: "said"; at: number } | { kind: "decided"; d: ChatDecision; from: number; to: number })[] = [];
    const all = room?.messages ?? [];
    for (let i = 0; i < all.length; i++) {
      const d = room?.decided?.find((x) => x.from === all[i].id);
      const to = d ? all.findIndex((m) => m.id === d.to) : -1;
      if (d && to >= i) {
        out.push({ kind: "decided", d, from: i, to });
        i = to;
      } else out.push({ kind: "said", at: i });
    }
    return out;
  }, [room]);

  if (!room) return null;
  const all = room.messages;
  /** The first message after whatever was settled before this one. */
  const floor = (at: number) => {
    let i = at;
    while (i > 0 && laid.some((l) => l.kind === "said" && l.at === i - 1)) i--;
    return i;
  };
  const begin = (at: number) => {
    const low = floor(at);
    // the talk most likely began at the last thing somebody asked
    let from = at;
    for (let i = at - 1; i >= low; i--) if (/\?\s*$/.test(all[i].text) && all[i].text.length > 24) { from = i; break; }
    if (from === at) from = Math.max(low, at - 6);
    setSettling({ from, to: at, text: all[at].text.split(/[.!]\s/)[0].replace(/[.!]+$/, "") });
  };
  const settle = () => {
    if (!settling?.text.trim()) return;
    const d: ChatDecision = { id: `${uid}${++seq.current}`, text: settling.text.trim(), from: all[settling.from].id, to: all[settling.to].id, by: you };
    patch((r) => ({ ...r, decided: [...(r.decided ?? []), d] }));
    onSettle?.(room, d);
    setSettling(null);
    // it is drawn open, as it was, and then it folds
    setOpen((o) => [...o, d.id]);
    requestAnimationFrame(() => requestAnimationFrame(() => setOpen((o) => o.filter((x) => x !== d.id))));
  };
  const agree = (m: ChatMessage) => {
    const yes = !m.agree?.includes(you);
    patch((r) => ({ ...r, messages: r.messages.map((x) => (x.id === m.id ? { ...x, agree: yes ? [...(x.agree ?? []), you] : x.agree?.filter((a) => a !== you) } : x)) }));
    onAgree?.(room, m, yes);
  };
  const enter = (id: string) => {
    setRoomId(id);
    setInside(true);
    setSettling(null);
    setSeen((s) => [...s, id]);
  };
  const find = (d: ChatDecision) => {
    document.getElementById(`${uid}-${d.id}`)?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setFound(d.id);
    setTimeout(() => setFound(null), 1600);
  };

  const said = (i: number, folded?: boolean) => {
    const m = all[i];
    const p = who(m.from);
    const prev = all[i - 1];
    const starts = laid.some((l) => l.kind === "decided" && (l.to === i - 1 || l.from === i));
    const same = !starts && prev?.from === m.from && minutes(m.at) - minutes(prev.at) < 4;
    const within = settling && !folded && i >= settling.from && i <= settling.to;
    const edge = within ? (settling.from === settling.to ? "only" : i === settling.from ? "first" : i === settling.to ? "last" : "mid") : undefined;
    const agreed = m.agree ?? [];
    const mine = agreed.includes(you);
    return (
      <div key={m.id} className={cn("moon-chat-message group/m px-4 @[720px]:px-5", same ? "pt-[3px] pb-[3px]" : "pt-2 pb-[3px]")} data-in={edge}>
        <div className="flex gap-2.5">
          <span className="w-8 shrink-0">{!same && <Avatar name={p.name} tint={p.tint} src={p.src} size="sm" aria-hidden />}</span>
          <div className="min-w-0 flex-1">
            {!same && (
              <p className="flex items-baseline gap-2">
                <span className="font-[570]">{p.name}</span>
                <span className="text-[12px] text-(--moon-subtle-foreground) tabular-nums">{m.at}</span>
              </p>
            )}
            <p className="text-[14px]/[21px] text-pretty whitespace-pre-line">{m.text}</p>
            {agreed.length > 0 && (
              <div className="mt-1 mb-1 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={mine}
                  disabled={folded}
                  onClick={() => agree(m)}
                  className={cn("moon-target flex h-[26px] items-center gap-1.5 rounded-full ps-2 pe-2.5 text-[12px] font-[540] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", mine ? "bg-(--moon-brand-soft) text-(--moon-brand-text)" : "bg-(--moon-well) text-muted-foreground")}
                >
                  <ThumbsUp className="size-3.5" aria-hidden />
                  <span className="tabular-nums">{agreed.length}</span>
                  {agreed.length === 1 ? "agrees" : "agree"}
                  <span className="sr-only">: {agreed.map((a) => first(who(a).name)).join(", ")}</span>
                </button>
                {agreed.length >= ENOUGH && !folded && !settling && (
                  <Button variant="ghost" size="sm" className="moon-arrive h-[26px] text-[13px] text-(--moon-brand-text) [&>span]:px-2" onClick={() => begin(i)}>
                    Settle it
                  </Button>
                )}
              </div>
            )}
          </div>
          {!folded && !settling && agreed.length < ENOUGH && (
            <span className="moon-chat-act -mt-0.5 flex shrink-0 items-start">
              {!agreed.length && (
                <Button variant="ghost" size="icon-sm" aria-label={`Agree with ${first(p.name)}`} className="text-muted-foreground" onClick={() => agree(m)}>
                  <ThumbsUp className="size-3.5!" />
                </Button>
              )}
              <Button variant="ghost" size="icon-sm" aria-label={`Settle it with “${m.text.slice(0, 40)}”`} className="text-muted-foreground" onClick={() => begin(i)}>
                <Check className="size-3.5!" />
              </Button>
            </span>
          )}
        </div>
        {settling?.to === i && !folded && (
          <form
            className="moon-tray moon-arrive ms-[42px] mt-2 mb-2 p-2"
            onSubmit={(e) => {
              e.preventDefault();
              settle();
            }}
            onKeyDown={(e) => e.key === "Escape" && setSettling(null)}
          >
            <div className="flex items-center gap-1 px-1 pb-2">
              <p role="status" className="flex-1 text-[13px]/[18px] font-[540]">
                Fold {settling.to - settling.from + 1} {settling.to === settling.from ? "message" : "messages"} behind this
              </p>
              <Button type="button" variant="ghost" size="icon-sm" className="size-7 text-muted-foreground" aria-label="Begin one message earlier" disabled={settling.from <= floor(settling.to)} onClick={() => setSettling({ ...settling, from: settling.from - 1 })}>
                <ChevronUp />
              </Button>
              <Button type="button" variant="ghost" size="icon-sm" className="size-7 text-muted-foreground" aria-label="Begin one message later" disabled={settling.from >= settling.to} onClick={() => setSettling({ ...settling, from: settling.from + 1 })}>
                <ChevronDown />
              </Button>
            </div>
            <Input aria-label="What was decided" autoFocus value={settling.text} onChange={(e) => setSettling({ ...settling, text: e.target.value })} className="h-9 text-[14px]" />
            <div className="flex justify-end gap-1.5 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setSettling(null)}>
                Not yet
              </Button>
              <Button type="submit" size="sm" register={false} disabled={!settling.text.trim()}>
                Settle it
              </Button>
            </div>
          </form>
        )}
      </div>
    );
  };

  const decidedList = (
    <ul className="space-y-0.5">
      {[...(room.decided ?? [])].reverse().map((d) => (
        <li key={d.id} className="moon-arrive">
          <button type="button" onClick={() => find(d)} className="flex w-full gap-2.5 rounded-[9px] px-2 py-2 text-start outline-none hover:bg-foreground/[0.03] focus-visible:outline-2 focus-visible:outline-ring">
            <span aria-hidden className="mt-px grid size-4 shrink-0 place-items-center rounded-full bg-(--moon-success-soft) text-(--moon-success)">
              <Check className="size-3" strokeWidth={3} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px]/[18px] font-[540] text-pretty">{d.text}</span>
              <span className="block text-[12px]/[17px] text-muted-foreground tabular-nums">
                {first(who(d.by).name)}, {all.find((m) => m.id === d.to)?.at}
              </span>
            </span>
          </button>
        </li>
      ))}
      {!room.decided?.length && <li className="px-2 py-2 text-[13px]/[19px] text-pretty text-muted-foreground">Nothing yet. When something is agreed, press “Settle it” on the message that did it.</li>}
    </ul>
  );

  return (
    <section data-slot="moon-chat-app" aria-label="Chat" className={cn("moon-tray @container flex h-[720px] min-w-0 gap-[5px] overflow-clip [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      {/* the rooms: each says the last thing that was decided in it */}
      <nav aria-label="Rooms" className={cn("min-h-0 w-full flex-col p-1.5 @[720px]:flex @[720px]:w-[232px] @[720px]:shrink-0", inside ? "hidden" : "flex")}>
        <p className="flex h-9 items-center px-2 text-[14px] font-[600]">{name}</p>
        <ul className="mt-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto [scrollbar-width:none]">
          {rooms.map((r) => {
            const last = r.decided?.at(-1);
            const fresh = seen.includes(r.id) || r.id === roomId ? 0 : r.unread;
            return (
              <li key={r.id}>
                <button type="button" aria-current={r.id === roomId || undefined} onClick={() => enter(r.id)} className={cn("flex w-full gap-2 rounded-[10px] px-2 py-2 text-start outline-none focus-visible:outline-2 focus-visible:outline-ring", r.id === roomId ? "@[720px]:bg-(--moon-well)" : "hover:bg-foreground/[0.028]")}>
                  <Hash aria-hidden className="mt-[3px] size-3.5 shrink-0 text-(--moon-subtle-foreground)" />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate", fresh ? "font-[620]" : "font-[540]")}>{r.name}</span>
                    <span className="flex items-center gap-1.5 text-[12px]/[17px] text-muted-foreground">
                      {last && <Check aria-label="Decided:" className="size-3 shrink-0 text-(--moon-success)" strokeWidth={3} />}
                      <span className="truncate">{last ? last.text : r.messages.length ? `${first(who(r.messages.at(-1)!.from).name)}: ${r.messages.at(-1)!.text}` : "Nothing said yet"}</span>
                    </span>
                  </span>
                  {!!fresh && (
                    <span className="mt-0.5 grid h-[18px] min-w-[18px] shrink-0 place-items-center rounded-full bg-(--moon-brand) px-1 text-[11px] font-[600] text-(--moon-brand-foreground) tabular-nums">
                      {fresh}
                      <span className="sr-only"> new</span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-2 px-2 pt-2 pb-1">
          <Avatar name={who(you).name} tint={who(you).tint} src={who(you).src} size="xs" aria-hidden />
          <span className="truncate font-[560]">{who(you).name}</span>
        </div>
      </nav>

      {/* the talk */}
      <div className={cn("moon-panel min-h-0 min-w-0 flex-1 flex-col @[720px]:flex", inside ? "flex" : "hidden")}>
        <header className="flex h-12 shrink-0 items-center gap-1 border-b ps-2 pe-2.5 @[720px]:ps-5">
          <Button variant="ghost" size="icon-sm" aria-label="Back to the rooms" className="text-muted-foreground @[720px]:hidden" onClick={() => setInside(false)}>
            <ArrowLeft className="rtl:-scale-x-100" />
          </Button>
          <h2 className="min-w-0 flex-1 truncate text-[14px]/[20px] font-[580]">{room.name}</h2>
          <Popover>
            <PopoverTrigger render={<Button variant="ghost" size="sm" className="text-muted-foreground @[1040px]:hidden" />}>
              <ListChecks className="size-3.5!" />
              {room.decided?.length ?? 0} decided
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[280px] p-2">
              <PopoverTitle className="px-2 pt-1 pb-1.5 text-[13px]/[18px] font-[560]">Decided here</PopoverTitle>
              {decidedList}
            </PopoverContent>
          </Popover>
        </header>
        <div ref={talk} role="log" aria-label={`The talk in ${room.name}`} tabIndex={0} className="min-h-0 flex-1 overflow-y-auto pt-3 pb-3 outline-none [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
          {!all.length && (
            <div className="grid h-full min-h-[180px] place-content-center px-6 pb-6 text-center">
              <p className="text-[15px]/[22px] font-[570] tracking-[-0.013em]">Nothing has been said in {room.name}</p>
              <p className="mt-1 max-w-[34ch] text-pretty text-muted-foreground">Ask something. When it’s settled, press the answer, and the talk folds away behind it.</p>
            </div>
          )}
          {laid.map((l) => {
            if (l.kind === "said") return said(l.at);
            const { d, from, to } = l;
            const wide = open.includes(d.id);
            const talkers = [...new Set(all.slice(from, to + 1).map((m) => m.from))];
            const long = minutes(all[to].at) - minutes(all[from].at);
            return (
              <article key={d.id} id={`${uid}-${d.id}`} className="moon-chat-decided mx-2.5 my-2.5 rounded-[13px] bg-(--moon-tray) p-1 shadow-[0_0_0_1px_var(--border)] @[720px]:mx-3.5" data-found={found === d.id ? "" : undefined}>
                <div className="moon-panel flex items-start gap-2.5 rounded-[10px] px-3 py-2.5">
                  <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-(--moon-success-soft) text-(--moon-success)">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  <div className="min-w-0 flex-1">
                    {from !== to && <p className="text-[13px]/[18px] text-pretty text-muted-foreground">{asked(all[from].text)}</p>}
                    <h3 className="text-[15px]/[21px] font-[570] tracking-[-0.013em] text-pretty">{d.text}</h3>
                  </div>
                </div>
                <button type="button" aria-expanded={wide} onClick={() => setOpen(wide ? open.filter((x) => x !== d.id) : [...open, d.id])} className="flex w-full items-center gap-2 rounded-[9px] px-2.5 py-2 text-start text-[13px]/[18px] text-muted-foreground outline-none hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ring">
                  <span className="flex -space-x-1.5 rtl:space-x-reverse" aria-hidden>
                    {talkers.slice(0, 4).map((t) => (
                      <Avatar key={t} name={who(t).name} tint={who(t).tint} src={who(t).src} size="xs" className="rounded-full shadow-[0_0_0_2px_var(--moon-tray)]" />
                    ))}
                  </span>
                  <span className="flex-1 tabular-nums">
                    {to - from + 1} {from === to ? "message" : "messages"}
                    {long > 0 && `, ${long} min`}
                  </span>
                  {wide ? "Fold it up" : "Open the talk"}
                  <ChevronDown aria-hidden className={cn("size-3.5 transition-[rotate] duration-(--moon-tempo-mark) ease-(--moon-ease-quiet)", wide && "rotate-180")} />
                </button>
                <div className="moon-fold" data-shut={wide ? undefined : ""} inert={!wide}>
                  <div>
                    <div className="pb-2">{all.slice(from, to + 1).map((_, k) => said(from + k, true))}</div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <div className="shrink-0 px-2.5 pb-2.5 @[720px]:px-3.5 @[720px]:pb-3.5">
          <Composer
            key={room.id}
            label={`Write in ${room.name}`}
            placeholder={`Write in ${room.name}`}
            minRows={1}
            maxRows={6}
            onSend={async ({ text, files }) => {
              await onSend?.(room, text, files);
              const d = new Date();
              patch((r) => ({ ...r, messages: [...r.messages, { id: `${uid}m${++seq.current}`, from: you, at: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`, text }] }));
              requestAnimationFrame(() => talk.current?.scrollTo({ top: talk.current.scrollHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
            }}
          />
        </div>
      </div>

      <aside aria-label="Decided here" className="hidden w-[252px] shrink-0 flex-col overflow-y-auto p-1.5 [scrollbar-width:none] @[1040px]:flex">
        <h2 className="flex h-9 shrink-0 items-center px-2 font-[580]">
          Decided here <span className="ms-auto font-[480] text-muted-foreground tabular-nums">{room.decided?.length || ""}</span>
        </h2>
        {decidedList}
      </aside>
    </section>
  );
}

const PEOPLE: ChatPerson[] = [
  { id: "ada", name: "Ada Okafor", tint: "#2f5bff" },
  { id: "ines", name: "Ines Moreau", tint: "#c02c68" },
  { id: "theo", name: "Theo Lark", tint: "#12925a" },
  { id: "mei", name: "Mei Tanaka", tint: "#0f8a8a" },
  { id: "priya", name: "Priya Nair", tint: "#b4472e" },
  { id: "hana", name: "Hana Ito", tint: "#a86400" },
];
const ROOMS: ChatRoom[] = [
  {
    id: "launch",
    name: "Launch",
    messages: [
      { id: "a1", from: "mei", at: "09:12", text: "The new switch has two names in the app. Which one do we keep, “Quiet hours” or “Do not disturb”?" },
      { id: "a2", from: "theo", at: "09:14", text: "“Do not disturb” is what phones call it." },
      { id: "a3", from: "hana", at: "09:15", text: "People ask me about “the night thing”, if that helps." },
      { id: "a4", from: "mei", at: "09:19", text: "Quiet hours, then. It says what you get, not what you’re stopping.", agree: ["theo", "hana", "ada"] },
      { id: "b1", from: "ines", at: "10:02", text: "Morning. 4.2 is built and signed. Which day do we launch?" },
      { id: "b2", from: "theo", at: "10:04", text: "Tuesday is free for me." },
      { id: "b3", from: "mei", at: "10:05", text: "Tuesday clashes with the Lisbon talk, and the team there would like to watch." },
      { id: "b4", from: "theo", at: "10:06", text: "Ah. Wednesday?" },
      { id: "b5", from: "priya", at: "10:08", text: "Wednesday is pay day. Support is always busy." },
      { id: "b6", from: "ines", at: "10:11", text: "Thursday at 10. Lisbon will be at its desks by then.", agree: ["theo", "mei", "priya"] },
      { id: "c1", from: "hana", at: "10:20", text: "Another thing: who signs the email, Ada or Mei?" },
      { id: "c2", from: "theo", at: "10:21", text: "Ada usually does." },
      { id: "c3", from: "hana", at: "10:23", text: "It’s Mei’s work, though." },
    ],
    decided: [{ id: "d1", text: "It’s called “Quiet hours”", from: "a1", to: "a4", by: "mei" }],
  },
  {
    id: "design",
    name: "Design",
    unread: 2,
    messages: [
      { id: "e1", from: "hana", at: "08:50", text: "Are we keeping the old icons for the settings page, or drawing new ones?" },
      { id: "e2", from: "mei", at: "08:58", text: "New ones, and only the six we use.", agree: ["hana", "ada"] },
      { id: "e3", from: "mei", at: "09:40", text: "First two are in the folder." },
      { id: "e4", from: "hana", at: "09:44", text: "The bell is lovely." },
    ],
    decided: [{ id: "d2", text: "Six new icons, drawn by Mei", from: "e1", to: "e2", by: "hana" }],
  },
  {
    id: "support",
    name: "Support",
    unread: 5,
    messages: [
      { id: "f1", from: "priya", at: "09:30", text: "Three letters this morning about exports losing the last row. Do we tell people now, or wait for 4.2?" },
      { id: "f2", from: "ines", at: "09:36", text: "Tell them now, with the day it will be mended.", agree: ["priya"] },
    ],
  },
  { id: "everyone", name: "Everyone", messages: [{ id: "g1", from: "theo", at: "08:31", text: "There is cake by the window." }] },
];
