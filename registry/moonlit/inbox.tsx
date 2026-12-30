"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Archive, ArrowLeft, ChevronDown, Clock, CornerUpLeft, FileText, Inbox as InboxIcon, MailOpen, MoreHorizontal, PenLine, Search, Send, Undo2 } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";
import { Moon } from "./badge";
import { Button } from "./button";
import { Composer } from "./composer";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu";
import { EmptyState } from "./empty-state";
import { Field, FieldError, FieldLabel } from "./field";
import { Input, InputAddon, InputGroup } from "./input";
import { Tabs, TabsList, TabsPanel, TabsTab } from "./tabs";
import { Tooltip } from "./tooltip";
import "./moonlit.css";
import "./block.css";
import "./inbox.css";

/*
 * An inbox that answers what it was asked.
 *
 * Most letters are a few questions with manners round them. Each question is marked where it stands in the
 * letter and lifted out beside the reply with its likely answers. Press one and its sentence is written into the
 * reply, on a line of its own, for you to change as you like. A moon in the list fills as the questions are
 * answered, so a letter you have half dealt with never looks finished.
 */

export type InboxPlace = "inbox" | "later" | "sent" | "filed";
export type InboxAsk = {
  id: string;
  /** The words that ask it, exactly as they stand in the letter: they are marked there. */
  quote: string;
  /** Likely answers: what the button says, and the sentence it writes in the reply. */
  answers: { label: string; reply: string }[];
};
export type InboxLetter = {
  id: string;
  from: string;
  email: string;
  /** Tells people apart at a glance: the ground of their initials. */
  tint?: string;
  subject: string;
  /** When it came, as it should be read: “10:42”, “Yesterday”. */
  at: string;
  /** The letter, a paragraph to a string. */
  body: string[];
  asks?: InboxAsk[];
  files?: { name: string; size: string }[];
  unread?: boolean;
  place?: InboxPlace;
};

export type InboxProps = Omit<React.ComponentProps<"section">, "children"> & {
  letters?: InboxLetter[];
  /** Whose inbox it is. The first name signs the replies. */
  owner?: { name: string; email: string; tint?: string };
  /** The name at the top of the side column. */
  title?: string;
  /** The letter open at first. Defaults to the first one. */
  defaultOpen?: string;
  /** Sends a reply. Return a promise and the reply waits for it; reject it and the draft is kept. */
  onSend?: (letter: InboxLetter, text: string, files: File[]) => void | Promise<unknown>;
  /** Sends a new letter. */
  onCompose?: (letter: { to: string; subject: string; text: string; files: File[] }) => void | Promise<unknown>;
  onMove?: (letter: InboxLetter, to: InboxPlace) => void;
};

type Dealt = { place?: InboxPlace; read?: boolean; answers: Record<string, string>; draft: string; sent?: string; until?: string };
const FRESH: Dealt = { answers: {}, draft: "" };

const PLACES: { id: InboxPlace; label: string; icon: typeof InboxIcon }[] = [
  { id: "inbox", label: "Inbox", icon: InboxIcon },
  { id: "later", label: "Later", icon: Clock },
  { id: "sent", label: "Sent", icon: Send },
  { id: "filed", label: "Filed", icon: Archive },
];
const NOTHING: Record<InboxPlace, [string, string]> = {
  inbox: ["Nothing left to read", "Everything has been answered or filed."],
  later: ["Nothing put off", "Letters you leave for later wait here."],
  sent: ["Nothing sent yet", "Your replies are kept here."],
  filed: ["Nothing filed", "Letters you are done with go here."],
};
const first = (name: string) => name.trim().split(/\s+/)[0];

/** Puts an answer's sentence in the reply: in place of the last one to that question, or on a line under the others. */
function write(draft: string, old: string | undefined, next: string | undefined, hello: string, sign: string) {
  if (old && draft.includes(old)) return next ? draft.replace(old, next) : draft.replace(`${old}\n`, "").replace(old, "");
  if (!next) return draft;
  if (!draft.trim()) return `${hello}\n${next}\n\n${sign}`;
  const at = draft.lastIndexOf(`\n\n${sign}`);
  return at < 0 ? `${draft.trimEnd()}\n${next}` : `${draft.slice(0, at)}\n${next}${draft.slice(at)}`;
}

/** Runs the new words into the draft as if they were being typed; anything you do yourself comes first. */
function usePen(set: (text: string) => void) {
  const reduced = useReducedMotion();
  const frame = useRef(0);
  const goal = useRef<string | null>(null);
  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    goal.current = null;
  }, []);
  useEffect(() => stop, [stop]);
  const run = (from: string, to: string) => {
    stop();
    let a = 0;
    while (a < from.length && from[a] === to[a]) a++;
    let z = 0;
    while (z < from.length - a && z < to.length - a && from[from.length - 1 - z] === to[to.length - 1 - z]) z++;
    const fresh = to.slice(a, to.length - z);
    if (reduced || !fresh) return set(to);
    goal.current = to;
    const time = Math.min(620, 180 + fresh.length * 8);
    let start = 0;
    const step = (now: number) => {
      start ||= now;
      const k = Math.min(1, (now - start) / time);
      set(k < 1 ? to.slice(0, a) + fresh.slice(0, Math.ceil(fresh.length * (1 - (1 - k) ** 1.7))) + to.slice(to.length - z) : to);
      if (k < 1) frame.current = requestAnimationFrame(step);
      else goal.current = null;
    };
    frame.current = requestAnimationFrame(step);
  };
  return { run, stop, goal };
}

const Tick = () => (
  <svg viewBox="0 0 12 12" className="moon-inbox-tick size-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M2.6 6.4 5 8.7 9.4 3.6" pathLength={1} />
  </svg>
);

/** A paragraph, with the questions in it marked. */
function Paragraph({ text, asks, answered, look, onLook, onPick }: { text: string; asks: InboxAsk[]; answered: Record<string, string>; look: string | null; onLook: (id: string | null) => void; onPick: (id: string) => void }) {
  const marks = asks.map((ask) => ({ ask, at: text.indexOf(ask.quote) })).filter((m) => m.at >= 0).sort((a, b) => a.at - b.at);
  const out: React.ReactNode[] = [];
  let done = 0;
  for (const { ask, at } of marks) {
    if (at < done) continue;
    out.push(
      text.slice(done, at),
      <a
        key={ask.id}
        href={`#${ask.id}`}
        className="moon-inbox-ask"
        data-answered={answered[ask.id] ? "" : undefined}
        data-look={look === ask.id ? "" : undefined}
        onPointerEnter={() => onLook(ask.id)}
        onPointerLeave={() => onLook(null)}
        onClick={(e) => {
          e.preventDefault();
          onPick(ask.id);
        }}
      >
        {ask.quote}
        <span className="sr-only">{answered[ask.id] ? `, answered: ${answered[ask.id]}` : ", choose an answer"}</span>
      </a>,
    );
    done = at + ask.quote.length;
  }
  return (
    <p className="text-pretty">
      {out}
      {text.slice(done)}
    </p>
  );
}

/** A whole inbox: places, letters, the letter in hand and its reply. */
export function Inbox({ letters = SAMPLE, owner = { name: "Ada Okafor", email: "ada@fieldnotes.example", tint: "#2f5bff" }, title = "Fieldnotes", defaultOpen, onSend, onCompose, onMove, className, ...props }: InboxProps) {
  const reduced = !!useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const searchBox = useRef<HTMLInputElement>(null);
  const uid = useId();
  const [dealt, setDealt] = useState<Record<string, Dealt>>({});
  const [written, setWritten] = useState<InboxLetter[]>([]);
  const [place, setPlace] = useState<InboxPlace>("inbox");
  const [only, setOnly] = useState<"asked" | "all">("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(defaultOpen ?? letters[0]?.id ?? null);
  /** On a narrow screen the letter covers the list; this says it is in front. */
  const [reading, setReading] = useState(false);
  const [look, setLook] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [undo, setUndo] = useState<{ text: string; back: () => void } | null>(null);

  const all = useMemo(() => [...written, ...letters], [written, letters]);
  const of = (l: InboxLetter): Dealt => dealt[l.id] ?? FRESH;
  const whereIs = (l: InboxLetter) => dealt[l.id]?.place ?? l.place ?? "inbox";
  const patch = useCallback((id: string, next: Partial<Dealt>) => setDealt((d) => ({ ...d, [id]: { ...(d[id] ?? FRESH), ...next } })), []);
  const left = (l: InboxLetter) => (of(l).sent ? 0 : (l.asks?.length ?? 0) - Object.keys(of(l).answers).length);

  const here = all.filter((l) => (place === "sent" ? l.place === "sent" || !!of(l).sent : whereIs(l) === place));
  const asked = here.filter((l) => !!l.asks?.length && !of(l).sent);
  const words = query.trim().toLowerCase();
  const shown = (place === "inbox" && only === "asked" ? asked : here).filter((l) => !words || `${l.from} ${l.subject} ${l.body.join(" ")}`.toLowerCase().includes(words));
  const open = all.find((l) => l.id === openId) ?? null;
  const count = (p: InboxPlace) => all.filter((l) => whereIs(l) === p).length;

  const show = (id: string | null, front = true) => {
    setOpenId(id);
    setLook(null);
    // side by side, the letter you are leaving has been in front of you, so it has been read
    if (openId && (reading || (root.current?.clientWidth ?? 0) >= 720)) patch(openId, { read: true });
    if (id) patch(id, { read: true });
    if (front) setReading(!!id);
  };
  const step = (by: number) => {
    const next = shown[Math.max(0, Math.min(shown.length - 1, shown.findIndex((l) => l.id === openId) + by))];
    if (!next) return;
    show(next.id, reading);
    root.current?.querySelector(`[data-letter="${CSS.escape(next.id)}"]`)?.scrollIntoView({ block: "nearest" });
  };
  const move = (l: InboxLetter, to: InboxPlace, until?: string) => {
    const was = whereIs(l);
    const at = shown.findIndex((x) => x.id === l.id);
    const next = shown[at + 1] ?? shown[at - 1] ?? null;
    patch(l.id, { place: to, until });
    onMove?.(l, to);
    show(next?.id ?? null, reading && !!next);
    setUndo({
      text: to === "filed" ? "Filed" : to === "later" ? `Back ${until?.toLowerCase() ?? "later"}` : "Moved",
      back: () => {
        patch(l.id, { place: was, until: undefined });
        onMove?.(l, was);
        show(l.id, reading);
        setUndo(null);
      },
    });
  };

  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 8000);
    return () => clearTimeout(t);
  }, [undo]);

  // J, K, E, R and /: only while the page's focus is in the inbox or nowhere at all, and never while typing
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    const at = e.target as HTMLElement;
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    if (at !== document.body && !root.current?.contains(at)) return;
    if (at.closest("input, textarea, [contenteditable], [role='menu']")) return;
    const run: Record<string, () => void> = {
      j: () => step(1),
      k: () => step(-1),
      e: () => open && move(open, whereIs(open) === "filed" ? "inbox" : "filed"),
      r: () => root.current?.querySelector<HTMLElement>("[data-reply] textarea")?.focus(),
      "/": () => searchBox.current?.focus(),
    };
    const go = run[e.key.toLowerCase()];
    if (!go) return;
    e.preventDefault();
    go();
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const list = shown.length ? (
    <ul className="px-1.5 pb-1.5">
      <AnimatePresence initial={false} mode="popLayout">
        {shown.map((l) => {
          const n = l.asks?.length ?? 0;
          const on = l.id === openId;
          const fresh = l.unread && !of(l).read;
          return (
            <motion.li
              key={l.id}
              layout={reduced ? false : "position"}
              exit={reduced ? { opacity: 0 } : { opacity: 0, x: 24 }}
              transition={{ duration: reduced ? 0.1 : 0.42, ease: [0.2, 0.8, 0.12, 1] }}
            >
              <button
                type="button"
                data-letter={l.id}
                aria-current={on || undefined}
                onClick={() => show(l.id)}
                className={cn(
                  "relative grid w-full grid-cols-[minmax(0,1fr)_auto] gap-x-3 rounded-[9px] py-2.5 ps-[22px] pe-2.5 text-start outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  on ? "@[720px]:bg-(--moon-well) @[720px]:[--moon-subtle-foreground:var(--muted-foreground)]" : "hover:bg-foreground/[0.028]",
                )}
              >
                {fresh && <span className={cn("absolute start-[9px] top-[17px] size-1.5 rounded-full bg-(--moon-brand)", on && "@[720px]:hidden")} />}
                <span className={cn("truncate text-[13px]/[18px]", fresh ? "font-[620]" : "font-[530]")}>{l.from}</span>
                <span className="justify-self-end text-[11.5px]/[18px] text-(--moon-subtle-foreground) tabular-nums">{of(l).until ?? l.at}</span>
                <span className="col-span-2 truncate text-[12.5px]/[18px]">{l.subject}</span>
                <span className="truncate text-[12.5px]/[18px] text-(--moon-subtle-foreground)">{of(l).sent && place === "sent" ? of(l).sent?.split("\n").slice(1).join(" ") : l.body.slice(1).join(" ")}</span>
                {n > 0 && (
                  <span className={cn("flex items-center gap-1.5 text-[11.5px]/[18px] font-[540] tabular-nums", left(l) ? "text-(--moon-brand-text)" : "text-(--moon-success)")}>
                    <Moon phase={(n - left(l)) / n} className="size-[11px]" />
                    {left(l) ? `${left(l)} to answer` : of(l).sent ? "Answered" : "Ready"}
                  </span>
                )}
                {fresh && <span className="sr-only">Unread</span>}
              </button>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  ) : (
    <EmptyState size="sm" reason={words ? "no-results" : "empty"} level={3} className={cn("py-14", !words && "@[720px]:hidden")} title={words ? "No letters match" : NOTHING[place][0]} description={words ? `Nothing here says “${query.trim()}”.` : NOTHING[place][1]} />
  );

  return (
    <section ref={root} data-slot="moon-inbox" aria-label="Inbox" className={cn("moon-tray @container relative flex h-[760px] min-w-0 gap-[5px] overflow-clip text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      {/* the side column */}
      <nav aria-label="Places" className="hidden w-[196px] shrink-0 flex-col p-1.5 text-[12.5px]/[18px] font-[480] @[1040px]:flex">
        <p className="flex h-8 items-center px-2 font-[600]">{title}</p>
        <Button variant="secondary" size="sm" className="mt-1.5 w-full" onClick={() => setWriting(true)}>
          <PenLine className="size-3.5!" />
          New letter
        </Button>
        <ul className="mt-4 space-y-px">
          {PLACES.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <button
                type="button"
                aria-current={place === id || undefined}
                onClick={() => {
                  setPlace(id);
                  setReading(false);
                }}
                className={cn("flex h-[30px] w-full items-center gap-2 rounded-[8px] px-2 outline-none focus-visible:outline-2 focus-visible:outline-ring", place === id ? "bg-(--moon-well) font-[560]" : "text-muted-foreground hover:text-foreground")}
              >
                <Icon className="size-3.5" aria-hidden />
                {label}
                <span className="ms-auto text-[11px] text-(--moon-subtle-foreground) tabular-nums">{id !== "sent" && count(id) ? count(id) : ""}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex items-center gap-2 px-2 py-1">
          <Avatar name={owner.name} tint={owner.tint} size="xs" />
          <span className="min-w-0 truncate font-[560]">{owner.name}</span>
        </div>
      </nav>

      {/* the letters */}
      <div className={cn("moon-panel min-h-0 min-w-0 flex-1 flex-col @[720px]:flex @[720px]:max-w-[336px] @[720px]:shrink-0", reading ? "hidden" : "flex")}>
        <div className="flex h-12 shrink-0 items-center gap-1 ps-3.5 pe-2">
          <h2 className="hidden text-[14px]/[20px] font-[580] @[1040px]:block">{PLACES.find((p) => p.id === place)?.label}</h2>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="-ml-2 @[1040px]:hidden" />}>
              {PLACES.find((p) => p.id === place)?.label}
              <ChevronDown className="size-3.5! text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {PLACES.map(({ id, label, icon: Icon }) => (
                <DropdownMenuItem key={id} onClick={() => setPlace(id)}>
                  <Icon />
                  {label}
                  {id !== "sent" && count(id) > 0 && <span className="ms-auto text-[12px] text-(--moon-subtle-foreground) tabular-nums">{count(id)}</span>}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="ghost" size="icon-sm" aria-label="New letter" className="ms-auto text-muted-foreground @[1040px]:hidden" onClick={() => setWriting(true)}>
            <PenLine />
          </Button>
        </div>
        <InputGroup className="mx-3 mb-2.5 h-8 w-auto! text-[13px]">
          <InputAddon>
            <Search className="size-3.5" aria-hidden />
          </InputAddon>
          <Input ref={searchBox} type="search" aria-label="Search letters" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Escape" && (setQuery(""), e.currentTarget.blur())} inputClassName="ps-0 [&::-webkit-search-cancel-button]:hidden" />
        </InputGroup>
        {place === "inbox" ? (
          <Tabs value={only} onValueChange={(v) => setOnly(v as typeof only)} className="min-h-0 flex-1 gap-1.5">
            <TabsList aria-label="Which letters" className="mx-3 shrink-0 bg-(--moon-tray)">
              <TabsTab value="all" className="h-6 gap-1.5 px-2.5 text-[12.5px]">
                All <span className="opacity-60 tabular-nums">{here.length}</span>
              </TabsTab>
              <TabsTab value="asked" className="h-6 gap-1.5 px-2.5 text-[12.5px]">
                To answer <span className="opacity-60 tabular-nums">{asked.length}</span>
              </TabsTab>
            </TabsList>
            <TabsPanel value={only} className="min-h-0 overflow-y-auto [scrollbar-width:thin]" tabIndex={-1}>
              {list}
            </TabsPanel>
          </Tabs>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">{list}</div>
        )}
        <div role="status" className="shrink-0">
          {undo && (
            <div className="moon-arrive flex h-10 items-center gap-2 border-t ps-3.5 pe-1.5 text-[12.5px] text-muted-foreground">
              {undo.text}
              <Button variant="ghost" size="sm" className="ms-auto h-7 text-[12.5px]" onClick={undo.back}>
                <Undo2 className="size-3.5!" />
                Undo
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* the letter in hand */}
      <div className={cn("moon-panel min-h-0 min-w-0 flex-1 flex-col @[720px]:flex", reading ? "flex" : "hidden")}>
        {open ? (
          <Reading
            key={open.id}
            uid={uid}
            letter={open}
            state={of(open)}
            place={whereIs(open)}
            owner={owner}
            look={look}
            onLook={setLook}
            onPatch={(p) => patch(open.id, p)}
            onBack={() => setReading(false)}
            onMove={(to, until) => move(open, to, until)}
            onSend={onSend}
          />
        ) : (
          <div className="grid flex-1 place-items-center">
            <EmptyState size="sm" reason="empty" title={here.length ? "No letter open" : NOTHING[place][0]} description={here.length ? "Choose one from the list." : NOTHING[place][1]} />
          </div>
        )}
      </div>

      <Compose
        open={writing}
        onOpenChange={setWriting}
        onSend={async (l) => {
          await onCompose?.(l);
          setWritten((w) => [{ id: `${uid}-${w.length}`, from: `To ${l.to}`, email: l.to, subject: l.subject || "No subject", at: "Now", body: ["", l.text], place: "sent" }, ...w]);
          setWriting(false);
        }}
      />
    </section>
  );
}

function Reading({ uid, letter, state, place, owner, look, onLook, onPatch, onBack, onMove, onSend }: { uid: string; letter: InboxLetter; state: Dealt; place: InboxPlace; owner: { name: string; tint?: string }; look: string | null; onLook: (id: string | null) => void; onPatch: (p: Partial<Dealt>) => void; onBack: () => void; onMove: (to: InboxPlace, until?: string) => void; onSend: InboxProps["onSend"] }) {
  const asks = letter.asks ?? [];
  const pen = usePen((draft) => onPatch({ draft }));
  const sheet = useRef<HTMLDivElement>(null);
  const wasSent = useRef(!!state.sent);
  // what you have just sent comes into sight under the letter it answers
  useEffect(() => {
    if (!state.sent || wasSent.current) return;
    wasSent.current = true;
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    for (const el of [sheet.current, sheet.current?.parentElement]) el?.scrollTo({ top: el.scrollHeight, behavior });
  }, [state.sent]);
  const done = asks.filter((a) => state.answers[a.id]).length;
  const mine = letter.place === "sent";
  const rowId = (id: string) => `${uid}-${letter.id}-${id}`;

  const answer = (ask: InboxAsk, label: string) => {
    const had = state.answers[ask.id];
    const next = { ...state.answers };
    if (had === label) delete next[ask.id];
    else next[ask.id] = label;
    const say = (l?: string) => ask.answers.find((a) => a.label === l)?.reply;
    // a sentence still being written is finished first, so none is lost by being quick
    const from = pen.goal.current ?? state.draft;
    onPatch({ answers: next });
    pen.run(state.draft, write(from, say(had), say(next[ask.id]), `Hi ${first(letter.from)},`, first(owner.name)));
  };

  return (
    <>
      <div className="flex h-12 shrink-0 items-center gap-0.5 border-b px-2">
        <Button variant="ghost" size="icon-sm" aria-label="Back to the letters" className="text-muted-foreground @[720px]:hidden" onClick={onBack}>
          <ArrowLeft className="rtl:-scale-x-100" />
        </Button>
        {!mine && (
          <>
            <Tooltip label={place === "filed" ? "Put back" : "File"} keys={["E"]}>
              <Button variant="ghost" size="icon-sm" aria-label={place === "filed" ? "Put back in the inbox" : "File"} className="text-muted-foreground" onClick={() => onMove(place === "filed" ? "inbox" : "filed")}>
                {place === "filed" ? <InboxIcon /> : <Archive />}
              </Button>
            </Tooltip>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Leave until later" className="text-muted-foreground" />}>
                <Clock />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {["This evening", "Tomorrow", "On Monday"].map((t) => (
                  <DropdownMenuItem key={t} onClick={() => onMove("later", t)}>
                    {t}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="More" className="ms-auto text-muted-foreground" />}>
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onPatch({ read: false })}>
              <MailOpen />
              Mark as unread
            </DropdownMenuItem>
            <DropdownMenuItem done="Copied" onClick={() => navigator.clipboard.writeText(letter.body.join("\n\n"))}>
              <FileText />
              Copy the letter
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* wide: the letter scrolls and the reply stays in sight under it. Narrow: one scrolls after the other */}
      <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin] @[720px]:flex @[720px]:flex-col @[720px]:overflow-hidden">
        <div ref={sheet} className="moon-inbox-letter @[720px]:min-h-0 @[720px]:flex-1 @[720px]:overflow-y-auto">
        <article className="mx-auto w-full max-w-[660px] px-4 pt-6 pb-6 @[480px]:px-7">
          <h3 className="text-[20px]/[26px] font-[580] tracking-[-0.022em] text-balance">{letter.subject}</h3>
          <div className="mt-3.5 flex items-center gap-2.5">
            <Avatar name={mine ? owner.name : letter.from} tint={mine ? owner.tint : letter.tint} size="sm" />
            <p className="min-w-0 flex-1 truncate">
              <span className="font-[560]">{letter.from}</span> <span className="text-(--moon-subtle-foreground)">{letter.email}</span>
            </p>
            <span className="shrink-0 text-[12px] text-(--moon-subtle-foreground) tabular-nums">{letter.at}</span>
          </div>
          <div className="mt-5 space-y-3 text-[14px]/[22px] [overflow-wrap:anywhere] whitespace-pre-line">
            {letter.body.filter(Boolean).map((text, i) => (
              <Paragraph
                key={i}
                text={text}
                asks={state.sent ? [] : asks}
                answered={state.answers}
                look={look}
                onLook={onLook}
                onPick={(id) => document.getElementById(rowId(id))?.querySelector("button")?.focus()}
              />
            ))}
          </div>
          {!!letter.files?.length && (
            <ul className="mt-5 flex flex-wrap gap-2">
              {letter.files.map((f) => (
                <li key={f.name} className="flex h-8 items-center gap-2 rounded-[9px] px-2.5 text-[12.5px] shadow-[0_0_0_1px_var(--border)]">
                  <FileText className="size-3.5 text-muted-foreground" aria-hidden />
                  {f.name}
                  <span className="text-(--moon-subtle-foreground) tabular-nums">{f.size}</span>
                </li>
              ))}
            </ul>
          )}

          {state.sent && (
            <div className="moon-arrive mt-6 border-t pt-5">
              <div className="flex items-center gap-2.5">
                <Avatar name={owner.name} tint={owner.tint} size="sm" />
                <p className="font-[560]">You</p>
                <span className="ms-auto text-[12px] text-(--moon-subtle-foreground)">Just now</span>
              </div>
              <p className="mt-3 text-[14px]/[22px] whitespace-pre-line">{state.sent}</p>
              {place === "inbox" && (
                <Button variant="secondary" size="sm" className="mt-5" onClick={() => onMove("filed")}>
                  <Archive className="size-3.5!" />
                  File it and open the next
                </Button>
              )}
            </div>
          )}
        </article>
        </div>
        {!state.sent && !mine && (
          <div className="mx-auto w-full max-w-[660px] shrink-0 overflow-y-auto px-2 pb-2 [scrollbar-width:none] @[480px]:px-3 @[480px]:pb-3 @[720px]:max-h-[62%]">
              <div data-reply className="moon-tray m-px">
                {asks.length > 0 && (
                  <div className="px-2.5 pt-2 pb-2.5">
                    <div className="flex items-center gap-2 text-[12.5px]/[18px]">
                      <p className="font-[560]">
                        {first(letter.from)} asks {asks.length === 1 ? "one thing" : `${asks.length} things`}
                      </p>
                      <span role="status" className={cn("ms-auto flex items-center gap-1.5 tabular-nums", done === asks.length ? "text-(--moon-success)" : "text-muted-foreground")}>
                        <Moon phase={done / asks.length} className="size-[11px]" />
                        {done === asks.length ? "All answered" : `${done} of ${asks.length}`}
                      </span>
                    </div>
                    <ol className="mt-1.5">
                      {asks.map((ask, i) => {
                        const chosen = state.answers[ask.id];
                        return (
                          <li
                            key={ask.id}
                            id={rowId(ask.id)}
                            onPointerEnter={() => onLook(ask.id)}
                            onPointerLeave={() => onLook(null)}
                            onFocus={() => onLook(ask.id)}
                            onBlur={() => onLook(null)}
                            className="flex flex-col gap-x-4 gap-y-1.5 border-t border-dashed py-2 first:border-t-0 last:pb-0 @[620px]:flex-row @[620px]:items-center"
                          >
                            <p className="flex min-w-0 flex-1 gap-2 text-[12.5px]/[18px]">
                              <span className={cn("mt-px grid size-4 shrink-0 place-items-center rounded-full text-[10px]/none font-[600] tabular-nums", chosen ? "bg-(--moon-success-soft) text-(--moon-success)" : "bg-(--moon-brand-soft) text-(--moon-brand-text)")}>
                                {chosen ? <Tick /> : i + 1}
                              </span>
                              <span className={cn("transition-colors duration-(--moon-tempo-swap)", chosen && "text-(--moon-subtle-foreground)")}>{ask.quote[0]?.toUpperCase() + ask.quote.slice(1)}</span>
                            </p>
                            <div role="group" aria-label={ask.quote} className="flex shrink-0 flex-wrap gap-1.5 ps-6 @[620px]:ps-0">
                              {ask.answers.map(({ label }) => (
                                <Button key={label} type="button" size="sm" register={false} variant={chosen === label ? "primary" : "secondary"} aria-pressed={chosen === label} className="h-7 text-[12.5px] pointer-coarse:h-9 [&>span]:px-2.5" onClick={() => answer(ask, label)}>
                                  {label}
                                </Button>
                              ))}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                )}
                <Composer
                  label={`Reply to ${letter.from}`}
                  placeholder={asks.length ? "Answer above, or write your own" : `Write to ${first(letter.from)}`}
                  sendOn="mod-enter"
                  minRows={asks.length ? Math.min(6, asks.length + 3) : 3}
                  maxRows={12}
                  value={state.draft}
                  onValueChange={(draft) => {
                    pen.stop();
                    onPatch({ draft });
                  }}
                  onSend={async ({ text, files }) => {
                    await onSend?.(letter, text, files);
                    pen.stop();
                    onPatch({ sent: text, draft: "" });
                  }}
                />
              </div>
          </div>
        )}
      </div>
    </>
  );
}

function Compose({ open, onOpenChange, onSend }: { open: boolean; onOpenChange: (open: boolean) => void; onSend: (l: { to: string; subject: string; text: string; files: File[] }) => Promise<unknown> }) {
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [wrong, setWrong] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New letter</DialogTitle>
          <DialogDescription className="sr-only">Say who it is for, then write it.</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <Field invalid={wrong}>
            <FieldLabel>To</FieldLabel>
            <Input ref={box} type="email" autoComplete="email" placeholder="name@company.com" value={to} onChange={(e) => (setTo(e.target.value), setWrong(false))} />
            <FieldError match={wrong}>Add who it is for, like name@company.com.</FieldError>
          </Field>
          <Field>
            <FieldLabel>Subject</FieldLabel>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
          </Field>
          <Composer
            label="Letter"
            placeholder="Write your letter"
            sendOn="mod-enter"
            minRows={5}
            onSend={async ({ text, files }) => {
              if (!/^\S+@\S+\.\S+$/.test(to.trim())) {
                setWrong(true);
                box.current?.focus();
                throw new Error("It needs someone to go to.");
              }
              await onSend({ to: to.trim(), subject, text, files });
              setTo("");
              setSubject("");
            }}
          />
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

const SAMPLE: InboxLetter[] = [
  {
    id: "launch",
    from: "Ines Moreau",
    email: "ines@fieldnotes.example",
    tint: "#e0407b",
    subject: "Launch day, three small things",
    at: "10:42",
    unread: true,
    body: [
      "Hi Ada,",
      "The 4.2 build is signed and everyone has it. Before I write the plan I need three small things from you.",
      "Can we move the launch to Thursday at 10? Tuesday clashes with the Lisbon talk, and the team there would like to watch it live.",
      "Theo will record the walkthrough if he has a script by tomorrow. Are you happy for him to write it himself?",
      "And last, who should sign the email, you or Mei?",
      "Thank you,\nInes",
    ],
    asks: [
      { id: "when", quote: "Can we move the launch to Thursday at 10?", answers: [{ label: "Yes, Thursday", reply: "Thursday at 10 is good for me." }, { label: "Keep Tuesday", reply: "Let’s keep Tuesday, and record it for Lisbon." }] },
      { id: "script", quote: "Are you happy for him to write it himself?", answers: [{ label: "Yes", reply: "Yes, Theo should write it himself." }, { label: "I’ll write it", reply: "I’ll write the script tonight and send it to Theo." }] },
      { id: "sign", quote: "who should sign the email, you or Mei?", answers: [{ label: "Me", reply: "I’ll sign the email." }, { label: "Mei", reply: "Mei should sign it. It’s her work." }] },
    ],
    files: [{ name: "launch-plan.pdf", size: "240 KB" }],
  },
  {
    id: "words",
    from: "Mei Tanaka",
    email: "mei@fieldnotes.example",
    tint: "#0f8a8a",
    subject: "Two words for the settings page",
    at: "09:58",
    unread: true,
    body: ["Hi Ada,", "The new switch works, but we have two names for it and the page can only have one. Should it say “Quiet hours” or “Do not disturb”?", "I lean towards the first. It says what you get, not what you are stopping.", "Mei"],
    asks: [{ id: "name", quote: "Should it say “Quiet hours” or “Do not disturb”?", answers: [{ label: "Quiet hours", reply: "“Quiet hours”, please. It’s kinder." }, { label: "Do not disturb", reply: "“Do not disturb”. People already know it." }] }],
  },
  {
    id: "interview",
    from: "Priya Nair",
    email: "priya@fieldnotes.example",
    tint: "#7a5af5",
    subject: "Monday’s interview",
    at: "09:15",
    body: ["Hi Ada,", "Jonah is coming in on Monday for the support role. Could you take the last half hour, from 3 to 3.30?", "He asked about working from Leeds two days a week. Can I tell him that’s fine?", "Priya"],
    asks: [
      { id: "half", quote: "Could you take the last half hour, from 3 to 3.30?", answers: [{ label: "Yes", reply: "I’ll take 3 to 3.30." }, { label: "Can’t on Monday", reply: "I can’t on Monday. Could Theo take it?" }] },
      { id: "leeds", quote: "Can I tell him that’s fine?", answers: [{ label: "Yes", reply: "Two days from Leeds is fine, do tell him." }, { label: "Let me check", reply: "Let me check with the team before you tell him." }] },
    ],
  },
  { id: "notes", from: "Hana Ito", email: "hana@fieldnotes.example", tint: "#d98200", subject: "Notes from the customer call", at: "Yesterday", body: ["Hi both,", "They like the new search and use it every morning. The one complaint was exports: long tables lose their last row. I have written it up as 421.", "They would be glad to try 4.2 early.", "Hana"], files: [{ name: "call-notes.md", size: "6 KB" }] },
  { id: "invoice", from: "Theo Lark", email: "theo@larkfilm.example", tint: "#12925a", subject: "Invoice for November", at: "Yesterday", body: ["Hello Ada,", "Here is November: two films and one day of editing, £1,840 in all. Is it all right to be paid on the 5th?", "Theo"], asks: [{ id: "pay", quote: "Is it all right to be paid on the 5th?", answers: [{ label: "Yes, the 5th", reply: "The 5th is fine. Thank you, Theo." }, { label: "The 12th", reply: "Could we make it the 12th? That’s our next pay run." }] }], files: [{ name: "INV-0118.pdf", size: "88 KB" }] },
  { id: "status", from: "Status", email: "status@fieldnotes.example", tint: "#5f626b", subject: "Search is back to normal", at: "Yesterday", body: ["Search was slow for 11 minutes from 16:04.", "It is back to normal and nothing was lost. The cause was a full disk on one of three machines, and there is now a warning long before that happens."] },
  { id: "talk", from: "Sol Reyes", email: "sol@smallmeet.example", tint: "#c2410c", subject: "Would you speak in Porto in March?", at: "Mon", body: ["Dear Ada,", "Smallmeet is on 14 March in Porto, for about ninety people. Would you give a twenty minute talk?", "We pay for the train and two nights, and there is no theme beyond what you have learned this year.", "Sol"], asks: [{ id: "speak", quote: "Would you give a twenty minute talk?", answers: [{ label: "I’d love to", reply: "I’d love to. Please count me in." }, { label: "Not this year", reply: "Thank you for asking. I can’t this year, but please ask me again." }] }] },
  { id: "receipt", from: "Billing", email: "billing@fieldnotes.example", tint: "#5f626b", subject: "Your receipt for December", at: "1 Dec", place: "filed", body: ["Twelve people, £9 each: £108.00.", "Paid by the card ending 4410."] },
];
