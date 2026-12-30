"use client";

import { ArrowRight, CalendarDays, ListChecks, MoreHorizontal, StickyNote, Undo2, Users, X } from "lucide-react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuGroup } from "./dropdown-menu";
import { InlineEdit } from "./inline-edit";
import "./moonlit.css";
import "./block.css";
import "./onboarding.css";

/*
 * Setting up, by pasting what you already have.
 *
 * Every other first screen asks five questions, one to a page, about things that are already written down somewhere:
 * in an email, in last week’s notes, on the back of something. So this one asks for that instead. Paste it as it is.
 * Each line goes to its place while you watch: people to people, dates to dates, jobs to whoever they were given to.
 * What it couldn’t read is kept as a note, and anything it got wrong is moved with one press.
 */

export type SortedKind = "person" | "date" | "job" | "note";
export type SortedItem = {
  id: string;
  kind: SortedKind;
  /** A name, what happens, what there is to do, or the line as it was. */
  text: string;
  email?: string;
  /** The day, as it is written on the page: “12 Jan”. */
  when?: string;
  /** Who a job was given to. */
  who?: string;
  /** The line it came from, counted from 0. */
  line: number;
};
export type Sorted = { name: string; items: SortedItem[] };

export type OnboardingProps = Omit<React.ComponentProps<"section">, "children" | "title"> & {
  title?: React.ReactNode;
  sub?: React.ReactNode;
  /** What is in the box at first. */
  defaultText?: string;
  /** Reads the mess. The default knows addresses, names, days and lists; put your own reader here if you have one. */
  read?: (text: string) => Sorted | Promise<Sorted>;
  onDone?: (sorted: Sorted) => void;
  action?: string;
};

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const MAIL = /(?:"?([^"<>,;@]+?)"?\s*<\s*)?([\w.+-]+@[\w-]+(?:\.[\w-]+)+)>?/g;
const WHEN = new RegExp(
  `\\b(?:by|on|before|due|from|until)?\\s*(?:(?:${DAYS.map((d) => `${d}|${d.slice(0, 3)}`).join("|")})\\s+)?(?:(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTHS.map((m) => `${m}[a-z]*`).join("|")})|(${MONTHS.map((m) => `${m}[a-z]*`).join("|")})\\s+(\\d{1,2})\\b)`,
  "i",
);
const DOING = /^(todo|to do|ask|send|call|write|book|fix|check|finish|order|pay|buy|find|tell|chase|print|make|count|email)\b/i;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const tidy = (s: string) => capital(s.replace(/\s+/g, " ").replace(/[!?.,;:\s-]+$/, "").replace(/^[,;:\s-]+/, ""));
const named = (email: string) =>
  email
    .split("@")[0]
    .split(/[._+-]+/)
    .map(capital)
    .join(" ");

/** Reads any list: addresses are people, days are dates, and what starts like a job is a job. */
export function readMess(text: string): Sorted {
  const lines = text.split("\n").map((l) => l.trim());
  const items: SortedItem[] = [];
  const add = (line: number, item: Omit<SortedItem, "id" | "line">) => items.push({ id: `${line}-${items.length}`, line, ...item });
  let name = "";

  // the people first, so that a job can be given to one of them wherever they are written down
  const people = lines.flatMap((l) => [...l.matchAll(MAIL)].map((m) => (m[1]?.trim() ? m[1].trim().split(/\s+/).map(capital).join(" ") : named(m[2]))));
  /** Names it has met are written as names, wherever they turn up. */
  const proper = (s: string) => people.reduce((t, p) => t.replace(new RegExp(`\\b${p.split(" ")[0].replace(/\W/g, "")}\\b`, "gi"), p.split(" ")[0]), s);
  const somebody = (word: string) => people.find((p) => p.toLowerCase().split(" ")[0] === word.toLowerCase());

  lines.forEach((l, i) => {
    if (!l) return;
    const mails = [...l.matchAll(MAIL)];
    if (mails.length) {
      for (const m of mails) add(i, { kind: "person", text: m[1]?.trim() ? m[1].trim().split(/\s+/).map(capital).join(" ") : named(m[2]), email: m[2].toLowerCase() });
      return;
    }
    const bullet = /^(?:[-*•–]|\[[ x]?\]|\d+[.)])\s*/i.exec(l);
    let rest = bullet ? l.slice(bullet[0].length) : l;
    const day = WHEN.exec(rest);
    let when: string | undefined;
    if (day) {
      const month = (day[2] ?? day[3]).slice(0, 3).toLowerCase();
      when = `${Number(day[1] ?? day[4])} ${capital(month)}`;
      rest = `${rest.slice(0, day.index)} ${rest.slice(day.index + day[0].length)}`;
    }
    const given = /^@?([a-z]+)(?:\s+to\s+|\s*:\s*|\s+-\s+)/i.exec(rest.trim());
    const who = given && somebody(given[1]);
    if (who) rest = rest.trim().slice(given[0].length);
    if (!name && !bullet && !when && !who && l.length < 48 && i === lines.findIndex(Boolean)) return void (name = tidy(l.replace(/^#+\s*/, "")));
    if (bullet || who || DOING.test(rest.trim())) return add(i, { kind: "job", text: proper(tidy(rest)), when, who: who || undefined });
    if (when) return add(i, { kind: "date", text: proper(tidy(rest)) || "Something", when });
    if (l.endsWith(":")) return;
    add(i, { kind: "note", text: proper(capital(l)) });
  });
  return { name: name || "My workspace", items };
}

/** Early in the year first, so a list of days reads in the order they come. */
const order = (when = "") => {
  const [d, m] = when.split(" ");
  return MONTHS.indexOf(m?.toLowerCase()) * 40 + Number(d);
};
const PLACES: { kind: SortedKind; label: string; icon: typeof Users }[] = [
  { kind: "person", label: "People", icon: Users },
  { kind: "date", label: "Dates", icon: CalendarDays },
  { kind: "job", label: "To do", icon: ListChecks },
  { kind: "note", label: "Notes", icon: StickyNote },
];
const TINTS = ["#0f8a8a", "#12925a", "#7a5af5", "#c02c68", "#a86400", "#2f5bff"];
const BEAT = 130;

/** A first screen with one box in it: paste anything, and it becomes a workspace. */
export function Onboarding({ title = "Bring what you have", sub = "An email, last week’s notes, a list from your phone. Paste it as it is and we’ll find everything a place.", defaultText = SAMPLE, read = readMess, onDone, action = "Make the workspace", className, ...props }: OnboardingProps) {
  const uid = useId();
  const reduced = useReducedMotion();
  const box = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(defaultText);
  const [sorted, setSorted] = useState<Sorted | null>(null);
  /** How many lines have gone to their places. */
  const [placed, setPlaced] = useState(0);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState(false);

  const lines = useMemo(() => text.split("\n"), [text]);
  const queue = useMemo(() => [...new Set(sorted?.items.map((i) => i.line))].sort((a, b) => a - b), [sorted]);
  const settled = !!sorted && placed >= queue.length;
  const gone = new Set(queue.slice(0, placed));

  useEffect(() => {
    if (!sorted || placed >= queue.length) return;
    if (reduced) return setPlaced(queue.length);
    const t = setTimeout(() => setPlaced((n) => n + 1), placed ? BEAT : 260);
    return () => clearTimeout(t);
  }, [sorted, placed, queue.length, reduced]);

  const sort = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    const next = await read(text);
    setBusy(false);
    setPlaced(0);
    setSorted(next);
  };
  const again = () => {
    setSorted(null);
    setMade(false);
    setPlaced(0);
    requestAnimationFrame(() => box.current?.focus());
  };
  const change = (id: string, kind: SortedKind | null) => setSorted((s) => s && { ...s, items: kind ? s.items.map((i) => (i.id === id ? { ...i, kind } : i)) : s.items.filter((i) => i.id !== id) });

  const inPlace = (kind: SortedKind) => {
    const all = (sorted?.items ?? []).filter((i) => i.kind === kind && (gone.has(i.line) || !queue.includes(i.line)));
    return kind === "date" ? [...all].sort((a, b) => order(a.when) - order(b.when)) : all;
  };
  const tint = (who?: string) => {
    const at = (sorted?.items ?? []).filter((i) => i.kind === "person").findIndex((p) => p.text === who);
    return TINTS[Math.max(0, at) % TINTS.length];
  };
  const firstOf = (i: SortedItem) => sorted?.items.find((x) => x.line === i.line)?.id === i.id;

  const row = (i: SortedItem) => (
    <motion.li
      key={i.id}
      layout={reduced ? false : "position"}
      layoutId={reduced || !firstOf(i) ? undefined : `${uid}-${i.line}`}
      transition={{ duration: 0.62, ease: [0.2, 0.8, 0.12, 1] }}
      className={cn("moon-mess-row flex min-h-[30px] items-start gap-2 py-[5px]", !firstOf(i) && "moon-arrive")}
    >
      {i.kind === "person" && <Avatar name={i.text} tint={tint(i.text)} size="xs" aria-hidden className="-mt-0.5" />}
      {i.kind === "date" && <span className="w-[46px] shrink-0 font-[560] text-(--moon-brand-text) tabular-nums">{i.when ?? "Some day"}</span>}
      {i.kind === "job" && <Checkbox aria-label={i.text} className="mt-px" />}
      <span className={cn("min-w-0 flex-1", i.kind === "person" && "flex items-baseline")}>
        <span className={cn(i.kind === "person" && "max-w-full shrink-0 truncate font-[540]", i.kind === "note" && "text-muted-foreground")}>{i.text}</span>
        {i.kind === "person" && i.email && <span className="ms-2 min-w-0 truncate text-[12px] text-(--moon-subtle-foreground)">@{i.email.split("@")[1]}</span>}
        {i.kind === "job" && i.when && <span className="ms-2 text-[12px] whitespace-nowrap text-(--moon-brand-text) tabular-nums">by {i.when}</span>}
      </span>
      {i.kind === "job" && i.who && <Avatar name={i.who} tint={tint(i.who)} size="xs" className="-mt-0.5" />}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Move ${i.text}`} className="-my-1.5 -me-1 text-muted-foreground" />}>
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuLabel>This is</DropdownMenuLabel>
            {PLACES.filter((p) => p.kind !== i.kind).map(({ kind, label, icon: Icon }) => (
              <DropdownMenuItem key={kind} onClick={() => change(i.id, kind)}>
                <Icon />
                {{ person: "A person", date: "A date", job: "Something to do", note: "A note" }[kind] ?? label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => change(i.id, null)}>
            <X />
            Leave it out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </motion.li>
  );

  return (
    <section data-slot="moon-onboarding" className={cn("@container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
      <h2 className="text-[clamp(30px,5.6cqw,46px)] leading-[1.08] font-[580] tracking-[-0.042em]">{title}</h2>
      {sub && <p className="mt-2.5 max-w-[38em] text-[16px]/[25px] tracking-[-0.011em] text-pretty text-muted-foreground">{sub}</p>}

      <LayoutGroup id={uid}>
        <div className="moon-tray mt-7 grid grid-cols-[minmax(0,1fr)] gap-[5px] text-[13px]/[20px] tracking-[-0.006em] @[820px]:grid-cols-[minmax(0,0.78fr)_minmax(0,1fr)]">
          {/* the mess */}
          <div className="flex min-h-[300px] flex-col rounded-[13px] @[820px]:min-h-[560px]">
            {sorted ? (
              <div className="flex-1 px-4 pt-3.5 pb-2 font-mono text-[12.5px]/[23px]" aria-label="What you pasted">
                {lines.map((l, i) => (
                  <p key={i} className="min-h-[23px] whitespace-pre-wrap">
                    {queue.includes(i) && !gone.has(i) ? (
                      <motion.span layoutId={reduced ? undefined : `${uid}-${i}`} className="inline-block">
                        {l}
                      </motion.span>
                    ) : (
                      <span className={cn((gone.has(i) || (!!l.trim() && !queue.includes(i))) && "moon-mess-gone")}>{l}</span>
                    )}
                  </p>
                ))}
              </div>
            ) : (
              <textarea
                ref={box}
                aria-label="Paste anything"
                placeholder="Paste anything"
                spellCheck={false}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.metaKey || e.ctrlKey) && void sort()}
                className="min-h-[300px] w-full flex-1 resize-none rounded-[13px] bg-transparent px-4 pt-3.5 pb-2 font-mono text-[12.5px]/[23px] outline-none placeholder:text-(--moon-subtle-foreground) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring pointer-coarse:text-[16px]"
              />
            )}
            <div className="flex min-h-[52px] items-center gap-2 px-2.5">
              {sorted ? (
                <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={again}>
                  <Undo2 className="size-3.5!" />
                  Start again
                </Button>
              ) : (
                <>
                  <Button loading={busy} disabled={!text.trim()} register={false} className="h-auto min-h-9 min-w-0 shrink [&>span]:py-1.5" onClick={() => void sort()}>
                    Sort it out
                    <ArrowRight className="rtl:-scale-x-100" />
                  </Button>
                  {text && (
                    <Button variant="ghost" className="text-muted-foreground" onClick={() => (setText(""), box.current?.focus())}>
                      Clear
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* a place for everything */}
          <div className={cn("moon-panel flex flex-col px-4 pt-3.5 pb-3 @[480px]:px-5", sorted && "order-first @[820px]:order-none")}>
            <div className="flex min-h-8 items-center gap-2.5">
              <span aria-hidden className={cn("grid size-7 shrink-0 place-items-center rounded-[8px] text-[13px] font-[650] transition-colors duration-(--moon-tempo-swap)", sorted ? "bg-foreground text-background" : "bg-(--moon-well) text-transparent")}>
                {sorted?.name[0] ?? "·"}
              </span>
              {sorted ? <InlineEdit as="h3" label="The workspace’s name" value={sorted.name} onSave={(name) => setSorted({ ...sorted, name })} textClassName="text-[16px]/[24px] font-[580] tracking-[-0.018em]" /> : <h3 className="text-[16px]/[24px] font-[580] tracking-[-0.018em] text-(--moon-subtle-foreground)">Your workspace</h3>}
            </div>
            <div className="mt-3 grid flex-1 content-start gap-x-8 gap-y-4 @[560px]:grid-cols-2">
              {PLACES.map(({ kind, label, icon: Icon }) => {
                const all = inPlace(kind);
                return (
                  <section key={kind} aria-label={label} className={cn("min-w-0", kind === "note" && !all.length && settled && "hidden")}>
                    <h4 className="flex items-center gap-2 border-b pb-1.5 text-[12.5px]/[18px] font-[560]">
                      <Icon className="size-3.5 text-muted-foreground" aria-hidden />
                      {label}
                      <span className="ms-auto font-[480] text-(--moon-subtle-foreground) tabular-nums">{all.length || ""}</span>
                    </h4>
                    <ul className="mt-1">
                      {all.map(row)}
                      {!all.length && !settled && [0, 1, 2].slice(0, kind === "note" ? 1 : 3).map((n) => <li key={n} aria-hidden className="moon-mess-place" />)}
                      {!all.length && settled && <li className="py-1.5 text-(--moon-subtle-foreground)">None yet</li>}
                    </ul>
                  </section>
                );
              })}
            </div>
            <div role="status" className="mt-4 flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
              {made ? (
                <p className="moon-arrive text-(--moon-success)">{sorted?.name} is ready.</p>
              ) : settled ? (
                <>
                  <p className="moon-arrive text-muted-foreground">Anything in the wrong place? Move it.</p>
                  <Button
                    register={false}
                    className="moon-arrive h-auto min-h-9 max-w-full min-w-0 shrink [&>span]:py-1.5"
                    onClick={() => {
                      setMade(true);
                      if (sorted) onDone?.(sorted);
                    }}
                  >
                    {action}
                  </Button>
                </>
              ) : null}
            </div>
          </div>
        </div>
      </LayoutGroup>
    </section>
  );
}

const SAMPLE = `Spring catalogue

mei.tanaka@smallhours.example, theo@smallhours.example
Priya Nair <priya@smallhours.example>
ines@smallhours.example

ines to book the photographer by 12 Jan
- theo: count the reading lamps
- chase the printer for a price!!
photographs back 26 January
- prices to check with priya before fri 30 jan
proofs 9 Feb
doors open 2nd of March
same paper as last year (uncoated)`;
