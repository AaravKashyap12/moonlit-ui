"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { Badge, Moon } from "./badge";
import { Button } from "./button";
import { CheckboxItem } from "./checkbox";
import { CopyButton } from "./copy-button";
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select";
import "./moonlit.css";
import "./block.css";
import "./changelog.css";

/*
 * A changelog that starts from where you are.
 *
 * People don't read a changelog, they look something up in it: is it worth it, and what will it break? So say which
 * version you have. A line is drawn under everything you have missed, what you already have folds away, and the
 * changes you must make by hand are gathered from every release in between into one list you can tick off, next to
 * the command that does the rest. Looking down the list of versions is enough to see it; you needn't choose one.
 */

export type ChangeKind = "new" | "better" | "fixed" | "breaks";
export type ReleaseChange = {
  kind: ChangeKind;
  text: string;
  /** For a change that breaks things: the code before, and after. */
  was?: string;
  now?: string;
};
export type Release = {
  version: string;
  /** An ISO date. */
  date: string;
  title: string;
  text?: string;
  changes: ReleaseChange[];
};
export type ChangelogProps = Omit<React.ComponentProps<"section">, "children" | "title"> & {
  /** Newest first. */
  releases?: Release[];
  title?: string;
  sub?: React.ReactNode;
  /** The version someone has. null shows everything as new to them. */
  have?: string | null;
  defaultHave?: string | null;
  onHaveChange?: (version: string | null) => void;
  /** The command that takes them to the latest. */
  command?: (from: string | null, to: string) => string;
  locale?: string;
};

const KINDS: Record<ChangeKind, { label: string; className: string }> = {
  breaks: { label: "By hand", className: "bg-(--moon-warning-soft) text-(--moon-warning)" },
  new: { label: "New", className: "bg-(--moon-brand-soft) text-(--moon-brand-text)" },
  better: { label: "Better", className: "bg-(--moon-success-soft) text-(--moon-success)" },
  fixed: { label: "Fixed", className: "bg-(--moon-well) text-muted-foreground" },
};
const ORDER: ChangeKind[] = ["breaks", "new", "better", "fixed"];
const ANY = "any";
const ROLL = { duration: 520, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" };

/** Releases, newest first, and what stands between someone's version and the latest. */
export function Changelog({
  releases = SAMPLE,
  title = "Changelog",
  sub = "What changed in Fieldnotes, and what to do about it.",
  have: haveProp,
  defaultHave = null,
  onHaveChange,
  command = (_, to) => `npm install fieldnotes@${to}`,
  locale = "en-GB",
  className,
  ...props
}: ChangelogProps) {
  const reduced = useReducedMotion();
  const [own, setOwn] = useState<string | null>(defaultHave);
  /** The version being looked at in the open list, before it is chosen. */
  const [seen, setSeen] = useState<string>();
  const [done, setDone] = useState<string[]>([]);
  const [opened, setOpened] = useState<string[]>([]);
  const chosen = haveProp !== undefined ? haveProp : own;
  const have = seen === undefined ? chosen : seen === ANY ? null : seen;
  const set = (v: string | null) => {
    if (haveProp === undefined) setOwn(v);
    onHaveChange?.(v);
  };

  const latest = releases[0]?.version ?? "";
  const mine = have === null ? releases.length : releases.findIndex((r) => r.version === have);
  const missed = mine < 0 ? releases : releases.slice(0, mine);
  const count = useMemo(() => Object.fromEntries(ORDER.map((k) => [k, missed.reduce((n, r) => n + r.changes.filter((c) => c.kind === k).length, 0)])), [missed]) as Record<ChangeKind, number>;
  // oldest first: that is the order to do them in
  const hand = have === null ? [] : [...missed].reverse().flatMap((r) => r.changes.filter((c) => c.kind === "breaks").map((c, i) => ({ ...c, id: `${r.version}-${i}`, version: r.version })));
  const kept = hand.filter((h) => done.includes(h.id)).length;
  const day = useMemo(() => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }), [locale]);
  const say = command(have, latest);

  return (
    <section data-slot="moon-changelog" className={cn("@container min-w-0 [overflow-wrap:anywhere] text-[14px]/[22px] tracking-[-0.008em] text-foreground", className)} {...props}>
      <h2 className="text-[clamp(30px,6cqw,44px)] leading-[1.08] font-[580] tracking-[-0.04em]">{title}</h2>
      {sub && <p className="mt-2 text-[16px]/[25px] tracking-[-0.011em] text-muted-foreground">{sub}</p>}

      <div className="moon-tray mt-7 text-[13px]/[19px]">
        <div className="moon-panel flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3">
          <label className="flex items-center gap-2.5 font-[540] @max-[520px]:w-full">
            I have
            <Select items={{ [ANY]: "Not sure", ...Object.fromEntries(releases.map((r) => [r.version, r.version])) }} value={chosen ?? ANY} onValueChange={(v) => set(v === ANY ? null : String(v))} onPreview={setSeen}>
              <SelectTrigger aria-label="The version you have" className="h-8 w-32 min-w-0 tabular-nums @max-[520px]:flex-1" />
              <SelectContent>
                <SelectItem value={ANY}>Not sure</SelectItem>
                {releases.map((r) => (
                  <SelectItem key={r.version} value={r.version} className="tabular-nums">
                    {r.version}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <p role="status" className="flex flex-1 flex-wrap gap-x-4 gap-y-1 text-muted-foreground tabular-nums">
            {missed.length ? (
              <NumberFlowGroup>
                <Figure n={missed.length} one="release" many="releases" reduced={reduced} strong />
                {count.breaks > 0 && <Figure n={count.breaks} one="to change by hand" many="to change by hand" reduced={reduced} warn />}
                <Figure n={count.new} one="new" many="new" reduced={reduced} />
                <Figure n={count.better + count.fixed} one="put right" many="put right" reduced={reduced} />
              </NumberFlowGroup>
            ) : (
              <span className="flex items-center gap-2 text-(--moon-success)">
                <Moon phase={1} className="size-[11px]" />
                You have the latest
              </span>
            )}
          </p>
        </div>

        <div className="moon-fold" data-shut={hand.length ? undefined : ""} inert={!hand.length}>
          <div>
            <div className="px-4 pt-3.5 pb-1.5">
              <p className="flex items-center gap-2 font-[560]">
                Change these by hand first
                <span className={cn("ms-auto flex items-center gap-1.5 text-[13px] font-[480] tabular-nums", kept === hand.length ? "text-(--moon-success)" : "text-muted-foreground")}>
                  <Moon phase={hand.length ? kept / hand.length : 0} className="size-[11px]" />
                  {kept === hand.length ? "All done" : `${kept} of ${hand.length}`}
                </span>
              </p>
              <ul className="mt-1.5">
                {hand.map((h) => (
                  <li key={h.id} className="grid gap-x-6 gap-y-2 border-t border-dashed py-2.5 first:border-t-0 @[760px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
                    <CheckboxItem variant="task" checked={done.includes(h.id)} onCheckedChange={(on) => setDone(on ? [...done, h.id] : done.filter((d) => d !== h.id))} labelClassName="text-[13px]/[20px]">
                      {h.text} <span className="text-(--moon-subtle-foreground) tabular-nums">{h.version}</span>
                    </CheckboxItem>
                    {h.was && <Code was={h.was} now={h.now} className={cn("transition-opacity duration-(--moon-tempo-swap)", done.includes(h.id) && "opacity-45")} />}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* with the latest there is nothing to install */}
        <div className="moon-fold" data-shut={missed.length ? undefined : ""} inert={!missed.length}>
          <div>
            <div data-copy-surface className="relative flex h-11 items-center gap-2 ps-4 pe-2">
              <code className="min-w-0 flex-1 truncate font-mono text-[13px] @max-[340px]:text-[12px]/[16px] @max-[340px]:whitespace-normal" aria-label="The command">
                {say}
              </code>
              <CopyButton value={say} variant="label" label="Copy the command" />
            </div>
          </div>
        </div>
      </div>

      <ol className="mt-10">
        {releases.map((r, i) => {
          const old = have !== null && i >= mine && mine >= 0;
          const open = !old || opened.includes(r.version);
          return (
            <li key={r.version}>
              {/* where you are */}
              <div className="moon-fold" data-shut={i === mine ? undefined : ""} aria-hidden={i !== mine}>
                <div>
                  <p className="flex items-center gap-3 pb-7 text-[13px]/[18px] font-[560] text-(--moon-brand-text) after:h-px after:flex-1 after:bg-(--moon-brand) after:opacity-40">You are here. You have what’s below.</p>
                </div>
              </div>
              <article className="group/release grid @[720px]:grid-cols-[148px_minmax(0,1fr)]">
                <div className="flex items-baseline gap-2.5 pb-1.5 @[720px]:block @[720px]:pb-0">
                  <h3 className={cn("text-[14px]/[22px] font-[580] tabular-nums transition-colors duration-(--moon-tempo-swap)", old && "text-muted-foreground")}>{r.version}</h3>
                  <time dateTime={r.date} className="text-[13px]/[20px] text-(--moon-subtle-foreground)">
                    {day.format(new Date(`${r.date}T00:00:00Z`))}
                  </time>
                </div>
                <div className={cn("relative border-s ps-6 transition-[padding] duration-(--moon-tempo-sheet) ease-(--moon-ease-quiet) @[720px]:ps-8", i === releases.length - 1 ? "pb-1" : open ? "pb-11" : "pb-6")}>
                  <span aria-hidden className="moon-changelog-dot" data-missed={old ? undefined : ""} />
                  <div className="flex min-h-[26px] items-start gap-3">
                    {old ? (
                      <button type="button" aria-expanded={open} onClick={() => setOpened(open ? opened.filter((v) => v !== r.version) : [...opened, r.version])} className="rounded-sm text-start text-[15px]/[24px] font-[530] text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring">
                        {r.title}
                      </button>
                    ) : (
                      <h4 className="text-[19px]/[25px] font-[580] tracking-[-0.022em] text-balance">{r.title}</h4>
                    )}
                    {!old && (
                      <Button variant="ghost" size="sm" onClick={() => set(r.version)} className="ms-auto -mt-0.5 h-7 shrink-0 transition-opacity duration-(--moon-tempo-hover) group-hover/release:opacity-100 focus-visible:opacity-100 pointer-fine:opacity-0 [&>span]:px-2.5 [&>span]:text-[13px] text-muted-foreground">
                        I have this
                      </Button>
                    )}
                  </div>
                  <div className="moon-fold" data-shut={open ? undefined : ""} inert={!open}>
                    <div className="-mx-px px-px pb-px">
                      {r.text && <p className="mt-2 max-w-[58ch] text-pretty text-muted-foreground">{r.text}</p>}
                      <ul className="mt-4 space-y-2.5">
                        {[...r.changes]
                          .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))
                          .map((c) => (
                            <li key={c.text} className="grid grid-cols-[62px_minmax(0,1fr)] items-start gap-3">
                              <Badge size="sm" className={cn("mt-px max-w-full justify-self-start overflow-hidden", KINDS[c.kind].className)}>
                                {KINDS[c.kind].label}
                              </Badge>
                              <div>
                                {c.text}
                                {c.was && have === null && <Code was={c.was} now={c.now} className="mt-2" />}
                              </div>
                            </li>
                          ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

const Figure = ({ n, one, many, reduced, strong, warn }: { n: number; one: string; many: string; reduced: boolean | null; strong?: boolean; warn?: boolean }) => (
  <span className={cn("flex items-center gap-1.5", strong && "text-foreground", warn && "text-(--moon-warning)")}>
    <NumberFlow value={n} animated={!reduced} transformTiming={ROLL} spinTiming={ROLL} className="font-[580]" />
    {n === 1 ? one : many}
  </span>
);

const Code = ({ was, now, className }: { was: string; now?: string; className?: string }) => (
  <pre tabIndex={0} role="group" aria-label="The code before and after" className={cn("overflow-x-auto rounded-[9px] bg-card font-mono text-[12px]/[24px] shadow-[0_0_0_1px_var(--border)] outline-none [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-ring", className)}>
    <code className="block w-max min-w-full">
      <span className="block bg-(--moon-destructive-soft) px-3 text-(--moon-destructive-text)">
        <span className="sr-only">Before: </span>
        <span aria-hidden>- </span>
        {was}
      </span>
      {now && (
        <span className="block bg-(--moon-success-soft) px-3 text-(--moon-success)">
          <span className="sr-only">After: </span>
          <span aria-hidden>+ </span>
          {now}
        </span>
      )}
    </code>
  </pre>
);

const SAMPLE: Release[] = [
  {
    version: "4.2.0",
    date: "2026-12-17",
    title: "Search that keeps up with you",
    text: "Results arrive as you type, in every workspace, however large. We moved the index closer to you and stopped asking it the same question twice.",
    changes: [
      { kind: "new", text: "Results as you type, with the matching words marked" },
      { kind: "better", text: "The first page loads in half the time it took" },
      { kind: "fixed", text: "Exports keep the last row of long tables" },
    ],
  },
  { version: "4.1.2", date: "2026-12-02", title: "Small repairs", changes: [{ kind: "fixed", text: "Dates near midnight are no longer a day behind" }, { kind: "fixed", text: "Pasting from a spreadsheet keeps its empty cells" }] },
  {
    version: "4.1.0",
    date: "2026-11-19",
    title: "Quiet hours",
    text: "Nothing is sent between the times you choose. What came in the night waits for the morning, as one message.",
    changes: [
      { kind: "breaks", text: "notify() now waits for quiet hours. Tell it when something can’t wait.", was: "notify(person)", now: "notify(person, { wait: false })" },
      { kind: "new", text: "Quiet hours, for a person or a whole team" },
      { kind: "new", text: "One message in the morning, in place of many in the night" },
    ],
  },
  { version: "4.0.3", date: "2026-10-30", title: "Small repairs", changes: [{ kind: "fixed", text: "Undo works again after a slow save" }, { kind: "better", text: "The editor uses a third less memory" }] },
  {
    version: "4.0.0",
    date: "2026-10-12",
    title: "One package instead of four",
    text: "The editor, the reader, the search and the sender are now one thing to install, and one version to think about.",
    changes: [
      { kind: "breaks", text: "Everything comes from one place.", was: 'import { Editor } from "@fieldnotes/editor"', now: 'import { Editor } from "fieldnotes"' },
      { kind: "breaks", text: "A theme is called a scheme, as it is in CSS.", was: '<Editor theme="dark" />', now: '<Editor scheme="dark" />' },
      { kind: "new", text: "Shared folders" },
      { kind: "better", text: "Half the size of the four put together" },
    ],
  },
  { version: "3.9.1", date: "2026-09-08", title: "The last of the threes", changes: [{ kind: "fixed", text: "Security repairs only. They will go on until March" }] },
];
