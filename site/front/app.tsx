"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, BookOpen, ChevronsUpDown, FileText, GitPullRequest, Inbox, LayoutGrid, Mail, Search, Settings2, Users } from "lucide-react";
import { Answer, type AnswerPart } from "@/registry/moonlit/answer";
import { Approval, type ApprovalReach, type ApprovalValue } from "@/registry/moonlit/approval";
import { Avatar } from "@/registry/moonlit/avatar";
import { Badge } from "@/registry/moonlit/badge";
import { PromptBox } from "@/registry/moonlit/prompt-box";
import { Run, type RunStep } from "@/registry/moonlit/run";
import { Sidebar, SidebarBody, SidebarFooter, SidebarGroup, SidebarHeader, SidebarItem, SidebarLayout, SidebarPage, SidebarToggle } from "@/registry/moonlit/sidebar";
import { Stat } from "@/registry/moonlit/stat";
import type { WitnessSource } from "@/registry/moonlit/witness";
import { cn } from "@/lib/utils";
import { Hand, Stopped } from "@/site/table/hand";
import table from "@/site/table/table.module.css";
import s from "./front.module.css";

/*
 * A whole screen made of the library's own parts, in use: a team's release,
 * and an assistant that asks before it sends anything. It opens in the middle
 * of the work, so there is something to see before a script has run. A hand
 * then says yes to the email and asks for one more thing. Reach in, and it is
 * yours: the hand goes, and nothing starts again by itself.
 */

const SOURCES: WitnessSource[] = [
  { id: "412", icon: <GitPullRequest />, title: "Pull request 412", detail: "Search as you type", passage: "Results now arrive as you type, in every workspace. The old search button is gone." },
  { id: "418", icon: <GitPullRequest />, title: "Pull request 418", detail: "Quiet hours", passage: "Nothing is sent between the times each person chooses. What was held back arrives together in the morning." },
  { id: "421", icon: <GitPullRequest />, title: "Pull request 421", detail: "Exports", passage: "Exports no longer lose the last row of a table longer than 500 rows." },
];
const NOTES: AnswerPart[] = [
  { text: "**Faster search.** " },
  { text: "Results arrive as you type, in every workspace.", cites: [{ source: "412", quote: "Results now arrive as you type, in every workspace." }] },
  { text: "\n\n**Quiet hours.** " },
  { text: "Nothing is sent between the times you choose.", cites: [{ source: "418", quote: "Nothing is sent between the times each person chooses." }] },
  { text: "\n\n**Fixed.** " },
  { text: "Exports keep the last row of long tables.", cites: [{ source: "421", quote: "Exports no longer lose the last row of a table longer than 500 rows." }] },
];
const SHORT: AnswerPart[] = [
  { text: "4.2 is out: " },
  { text: "search answers as you type", cites: [{ source: "412", quote: "Results now arrive as you type, in every workspace." }] },
  { text: ", and " },
  { text: "nothing buzzes in quiet hours", cites: [{ source: "418", quote: "Nothing is sent between the times each person chooses." }] },
  { text: ". Thank you, everyone who tried it first." },
];
const T = 1_798_600_000_000;
const did = (id: string, doing: string, said: string, icon: React.ReactNode, from: number, to: number, note?: string): RunStep => ({ id, doing, did: said, icon, note, state: "done", spans: [{ from: T + from, to: T + to }] });
const WORK: RunStep[] = [
  did("read", "Reading 14 changes", "Read 14 changes", <GitPullRequest />, 0, 2600, "3 that people will notice"),
  did("sort", "Checking the docs", "Checked the wording against the docs", <FileText />, 1400, 5200),
  did("write", "Writing the notes", "Wrote the notes and the email", <Mail />, 5200, 11000, "94 words"),
];
const EMAIL: ApprovalValue[] = [
  { id: "to", label: "To", value: "Everyone on 4.1, 2,310 people", editable: false },
  { id: "subject", label: "Subject", value: "Search got a lot quicker" },
];
const REACHES: ApprovalReach[] = [
  { id: "release", label: "Releases", words: "Release emails, to people on the version before", frees: { subject: true } },
  { id: "any", label: "Any email", words: "Any email, to anyone", frees: { subject: true, to: true }, wide: true },
];
const ASK = "Now tell the team, in two lines.";
const FACES = [["Ada Okafor", "#2f5bff"], ["Tom Lind", "#12925a"], ["Priya Nair", "#e0407b"]] as const;

/** The app's own mark: a leaf from a notebook. */
const Leaf = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="-m-[3px] !size-6">
    <rect width="24" height="24" rx="7" className="fill-foreground" />
    <path d="M7.5 7.5h6.2l2.8 2.8v6.2h-9Z" className="fill-background" />
    <path d="M9.5 12H14M9.500 14.300h3" className="stroke-foreground" strokeWidth="1.300" strokeLinecap="round" />
  </svg>
);
const Meter = ({ value, max }: { value: number; max: number }) => (
  <div aria-hidden className="mt-3 h-1.5 overflow-clip rounded-full bg-muted"><div className="h-full rounded-full bg-(--moon-brand) transition-[width] duration-[1200ms] ease-(--moon-ease-quiet)" style={{ width: `${(100 * value) / max}%` }} /></div>
);
const Bubble = ({ children }: { children: string }) => <p className="ms-auto w-fit max-w-[85%] rounded-[14px] rounded-ee-[5px] bg-muted px-3.5 py-2 text-[13.5px]/[20px]">{children}</p>;

/** The second thing it is asked for, done for real: the run works, and then the reply is written. */
function Second({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<RunStep>(() => ({ id: "short", doing: "Reading the notes again", did: "Read the notes again", icon: <FileText />, state: "working", spans: [{ from: Date.now() }] }));
  const [parts, setParts] = useState<AnswerPart[]>([]);
  const [writing, setWriting] = useState(true);
  const done = useRef(onDone);
  useEffect(() => void (done.current = onDone));
  useEffect(() => {
    let n = 0, timer = 0;
    const whole = SHORT.reduce((t, p) => t + p.text.length, 0);
    const write = () => {
      n = Math.min(whole, n + 3 + ((n * 7) % 5));
      let left = n;
      setParts(SHORT.flatMap((p) => { const text = p.text.slice(0, Math.max(0, left)); left -= p.text.length; return text ? [{ ...p, text }] : []; }));
      if (n < whole) timer = window.setTimeout(write, 46);
      else { setWriting(false); done.current(); }
    };
    timer = window.setTimeout(() => {
      setStep((was) => ({ ...was, state: "done", spans: [{ from: was.spans![0]!.from, to: Date.now() }] }));
      write();
    }, 1500);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <Run steps={[step]} state={step.state === "done" ? "done" : "working"} summary="Read the notes again" />
      {parts.length > 0 && <Answer parts={parts} sources={SOURCES.slice(0, 2)} state={writing ? "writing" : "done"} layout="inset" className="text-[14px]/[22px]" />}
    </>
  );
}

export function App({ className }: { className?: string }) {
  const [page, setPage] = useState("Releases");
  const [asked, setAsked] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [theirs, setTheirs] = useState(false);
  /** Once the email has gone, how many have opened it: quickly to begin with, then slower and slower. */
  const [opened, setOpened] = useState<number | null>(null);
  useEffect(() => {
    if (opened === null || opened > 860) return;
    const t = setTimeout(() => setOpened(Math.round(opened + (930 - opened) * 0.17 + ((opened * 7) % 11))), opened ? 1500 : 700);
    return () => clearTimeout(t);
  }, [opened]);
  const frame = useRef<HTMLDivElement>(null), inside = useRef<HTMLDivElement>(null), pointer = useRef<SVGSVGElement>(null), talk = useRef<HTMLDivElement>(null);
  const go = (name: string) => ({ label: name, active: page === name, onClick: () => setPage(name) });

  const send = useCallback((text: string) => {
    setAsked((was) => [...was, text]);
    setDraft("");
    setBusy(true);
  }, []);
  // what has just been said is kept in sight
  useEffect(() => {
    const el = talk.current;
    if (!el || !asked.length) return;
    const ro = new ResizeObserver(() => el.scrollTo({ top: el.scrollHeight, behavior: "smooth" }));
    ro.observe(el.firstElementChild!);
    return () => ro.disconnect();
  }, [asked.length]);

  // once through: yes to the email, then one more request
  useEffect(() => {
    const el = frame.current;
    if (!el || theirs || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let hand: Hand | null = null, over = false;
    // it begins once most of the window can be seen, and stops when it has gone
    let begin = () => {};
    const seen = new Promise<void>((ok) => (begin = ok));
    const io = new IntersectionObserver(([e]) => (e.intersectionRatio > 0.55 ? begin() : e.isIntersecting || hand?.stop()), { threshold: [0, 0.56] });
    io.observe(el);
    (async () => {
      await seen;
      await new Promise((ok) => setTimeout(ok, 1500));
      if (over) return;
      el.dataset.byHand = "";
      hand = new Hand(el, inside.current!, pointer.current);
      try {
        await hand.click(hand.all("[data-slot=moon-approval-allow]").find((b) => b.offsetParent), 0.6, 0.6);
        await hand.wait(4600);
        await hand.to(hand.find("[data-slot=moon-prompt] textarea"), 0.3, 0.5);
        for (let i = 1; i <= ASK.length; i++) { setDraft(ASK.slice(0, i)); await hand.wait(i % 7 ? 46 : 110); }
        await hand.wait(300);
        await hand.click(hand.find("[data-slot=moon-prompt] button[type=submit]"), 0.6, 0.6);
        await hand.to(talk.current, 0.93, 0.9);
      } catch (e) {
        if (!(e instanceof Stopped)) throw e;
      } finally {
        hand?.stop();
        delete el.dataset.byHand;
        if (pointer.current) delete pointer.current.dataset.here;
      }
    })();
    return () => { over = true; hand?.stop(); io.disconnect(); };
  }, [theirs]);

  const approval = (
    <Approval
      title="Send this email?"
      from="Assistant, using Mail"
      icon={<Mail />}
      values={EMAIL}
      reaches={REACHES}
      words={{ once: "Send once", always: "Always send", no: "Not yet", holding: "Sending to 2,310 people", running: "Sending", done: "Sent to 2,310 people", denied: "Not sent", undone: "Called back" }}
      grace={2600}
      onAllow={async () => { await new Promise((ok) => setTimeout(ok, 900)); setTimeout(() => setOpened(0), 700); }}
      onDeny={() => {}}
      onUndo={() => setOpened(null)}
    />
  );
  const reach = (e: { nativeEvent: Event }) => e.nativeEvent.isTrusted && !theirs && setTheirs(true);
  return (
    <div ref={frame} data-example className={cn(s.window, className)} data-theirs={theirs || undefined} onPointerEnter={reach} onPointerDownCapture={reach} onKeyDownCapture={reach}>
      <div ref={inside}>
        <SidebarLayout shortcut={null} className="h-[580px] w-full rounded-[20px] bg-(--window) text-foreground">
          <Sidebar label="Fieldnotes" defaultWidth={226}>
            <SidebarHeader>
              <SidebarItem label="Fieldnotes" icon={<Leaf />} end={<ChevronsUpDown />} className="font-[580] text-foreground" />
              <SidebarItem field label="Search" icon={<Search />} />
            </SidebarHeader>
            <SidebarBody>
              <SidebarGroup>
                <SidebarItem {...go("Inbox")} icon={<Inbox />} count={3} />
                <SidebarItem {...go("Releases")} icon={<LayoutGrid />} />
                <SidebarItem {...go("Changes")} icon={<GitPullRequest />} count={14} />
                <SidebarItem {...go("Updates")} icon={<Bell />} />
                <SidebarItem {...go("People")} icon={<Users />} />
              </SidebarGroup>
              <SidebarGroup label="Recent">
                {[["Release 4.2", "#2f5bff"], ["Search, second pass", "#12925a"], ["Welcome email", "#e0407b"], ["Status page", "#d98200"]].map(([name, c]) => (
                  <SidebarItem key={name} {...go(name)} icon={<span className="size-2 rounded-full" style={{ background: c }} />} />
                ))}
              </SidebarGroup>
            </SidebarBody>
            <SidebarFooter>
              <SidebarItem label="Ada Okafor" note="ada@fieldnotes.example" icon={<span className="-m-[3px] grid size-6 place-items-center rounded-full bg-[#2f5bff] text-[10px] font-semibold text-white">AO</span>} end={<Settings2 />} className="text-foreground" />
            </SidebarFooter>
          </Sidebar>
          <SidebarPage className="m-1.5 ms-0 grid min-h-0 grid-cols-[minmax(0,1fr)] overflow-clip rounded-[15px] bg-card shadow-(--moon-elevation-sheet) @max-[639px]:ms-1.5 lg:grid-cols-[minmax(0,1fr)_312px]">
            <div className="flex min-h-0 min-w-0 flex-col">
              <header className="flex h-[52px] shrink-0 items-center gap-2 border-b px-3">
                <SidebarToggle />
                <h2 className="truncate text-[14px]/[20px] font-[560]">{page === "Releases" ? "Release 4.2" : page}</h2>
                <Badge tone="success" size="sm">Ready</Badge>
                <span className="grow" />
                <span className="flex -space-x-1.5 max-sm:hidden">{FACES.map(([name, tint]) => <Avatar key={name} size="xs" name={name} tint={tint} className="rounded-full shadow-[0_0_0_2px_var(--card)]" />)}</span>
              </header>
              <div ref={talk} className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 max-sm:px-3.5", s.talk)}>
                <div className="grid gap-3.5 py-4">
                  <Bubble>Write the notes for 4.2, and an email people will read.</Bubble>
                  <Run steps={WORK} state="done" summary="The notes and the email are written" />
                  <Answer parts={NOTES} sources={SOURCES} layout="inset" className="text-[14px]/[22px]" />
                  <div className="lg:hidden">{approval}</div>
                  {asked.map((text, i) => (
                    <div key={i} className={cn("grid gap-3.5", s.in)}>
                      <Bubble>{text}</Bubble>
                      <Second onDone={() => setBusy(false)} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="shrink-0 px-3 pb-3">
                <PromptBox value={draft} onValueChange={setDraft} busy={busy} onStop={() => setBusy(false)} onSend={(m) => send(m.text)} tools={[{ id: "check", label: "Check the docs", icon: <BookOpen />, cues: ["check"] }]} words={{ placeholder: "Ask for a change" }} />
              </div>
            </div>
            <aside className="hidden min-h-0 flex-col gap-3 border-s p-3 lg:flex">
              {approval}
              {opened !== null && (
                <div className={cn("rounded-[14px] p-4 shadow-[inset_0_0_0_1px_var(--border)]", s.in)}>
                  <Stat label="Opened so far" value={opened} locale="en-GB" />
                  <Meter value={opened} max={2310} />
                </div>
              )}
              <div className="rounded-[14px] p-4 shadow-[inset_0_0_0_1px_var(--border)]">
                <Stat label="Opened within a day" value={0.614} format={{ style: "percent", minimumFractionDigits: 1 }} locale="en-GB" change={0.082} period="on the last one" data={[38, 41, 40, 44, 43, 47, 46, 51, 53, 52, 58, 61]} />
              </div>
            </aside>
          </SidebarPage>
        </SidebarLayout>
      </div>
      <svg ref={pointer} aria-hidden viewBox="0 0 20 20" className={cn(table.hand, "!z-20")}>
        <path d="M2.2 1.6l14 6.5-5.9 1.8-2.6 5.6z" fill="#0c0d10" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
