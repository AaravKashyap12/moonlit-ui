"use client";

import { ArrowUp, AtSign, BellOff, EyeOff, Moon, Users } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import "./moonlit.css";
import "./mention-field.css";

/*
 * Mention field that says who it will reach, and when.
 *
 * You type a name and press Send, and find out next day that Jun was asleep, that Wren can't open this page, and
 * that @studio woke eleven people. All of that was known before you pressed. So it is said under the message while
 * you write: who sees it now, who sees it when their morning comes, and who won't see it at all.
 *
 * The value is plain text. A mention is the name after an @, and it is taken out whole.
 */

export type Mentionable = {
  id: string;
  /** What is written after the @. */
  name: string;
  detail?: string;
  /** Where they are: "Asia/Tokyo". */
  zone?: string;
  /** When they are at work there, by the 24-hour clock. Nine to six if left out. */
  hours?: [number, number];
  /** They are away until then: "Monday". */
  away?: string;
  /** Why they won't see it: "can’t open this page". */
  blocked?: string;
  /** For a group: the ids in it. */
  members?: string[];
};
export type MentionFieldProps = {
  people: Mentionable[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (text: string, mentioned: Mentionable[]) => void;
  /** Gives the message a Send button, and Enter sends it. */
  onSend?: (text: string, mentioned: Mentionable[]) => void;
  /** Lets somebody in who was blocked. Give back a promise and it waits. Without this there is no button. */
  onLetIn?: (who: Mentionable) => void | Promise<unknown>;
  label?: string;
  placeholder?: string;
  /** Holds the clock still, for pictures and tests. */
  now?: Date;
  className?: string;
};

type When = { kind: "now" | "later" | "away" | "never"; who: Mentionable; says: string; wait: number };

function reach(p: Mentionable, now: Date): When {
  if (p.blocked) return { kind: "never", who: p, says: p.blocked, wait: Infinity };
  if (p.away) return { kind: "away", who: p, says: `away until ${p.away}`, wait: 1e6 };
  if (!p.zone) return { kind: "now", who: p, says: "", wait: 0 };
  const at = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: p.zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  const h = Number(at.hour) + Number(at.minute) / 60;
  const [from, to] = p.hours ?? [9, 18];
  if (h >= from && h < to) return { kind: "now", who: p, says: "", wait: 0 };
  const wait = (from - h + 24) % 24;
  // how long from now, and not a time: a time leaves you wondering whose
  return { kind: "later", who: p, says: wait < 1 ? `in ${Math.max(5, Math.round((wait * 60) / 5) * 5)} min` : `in ${Math.round(wait)} h`, wait };
}
const first = (n: string) => n.split(" ")[0];
const listed = (n: string[]) => (n.length > 3 ? `${n.slice(0, 2).join(", ")} and ${n.length - 2} more` : n.length > 1 ? `${n.slice(0, -1).join(", ")} and ${n.at(-1)}` : (n[0] ?? ""));

/** The people named in a message, each once and in order. The longest name wins, so "@Ines Moreau" is not "@Ines". */
export function findMentions(text: string, people: Mentionable[]) {
  const names = [...people].sort((a, b) => b.name.length - a.name.length);
  const out: { at: number; end: number; who: Mentionable }[] = [];
  for (let i = text.indexOf("@"); i >= 0; i = text.indexOf("@", i + 1)) {
    const who = names.find((p) => text.startsWith(p.name, i + 1) && !/[\p{L}\p{N}]/u.test(text[i + 1 + p.name.length] ?? ""));
    if (who) out.push({ at: i, end: i + 1 + who.name.length, who });
  }
  return out;
}

export function MentionField({ people: given, value: valueProp, defaultValue = "", onValueChange, onSend, onLetIn, label = "Message", placeholder = "Write a message. @ names someone", now: still, className }: MentionFieldProps) {
  const [own, setOwn] = useState(defaultValue);
  const text = valueProp ?? own;
  /** Those let in from here, and those still being asked for. */
  const [inside, setInside] = useState<Record<string, "asking" | "in">>({});
  const people = useMemo(() => given.map((p) => (inside[p.id] === "in" ? { ...p, blocked: undefined } : p)), [given, inside]);
  const letIn = async (who: Mentionable) => {
    setInside((s) => ({ ...s, [who.id]: "asking" }));
    try {
      await onLetIn?.(who);
      setInside((s) => ({ ...s, [who.id]: "in" }));
    } catch {
      setInside((s) => Object.fromEntries(Object.entries(s).filter(([id]) => id !== who.id)));
    }
    area.current?.focus();
  };
  const [now, setNow] = useState<Date | null>(still ?? null);
  const [caret, setCaret] = useState<number | null>(null);
  const [shut, setShut] = useState(-1);
  const [pick, setPick] = useState(0);
  const area = useRef<HTMLTextAreaElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [spot, setSpot] = useState({ x: 0, y: 0 });
  const go = useRef<number | null>(null);
  const [width, setWidth] = useState(0);
  const id = useId();

  useEffect(() => {
    if (still) return setNow(still);
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, [still]);

  const found = useMemo(() => findMentions(text, people), [text, people]);
  const clock = now ?? new Date(0);
  /** Everybody named, groups opened up, each once. */
  const everyone = useMemo(() => {
    const out = new Map<string, Mentionable>();
    for (const { who } of found) for (const p of who.members ? people.filter((x) => who.members!.includes(x.id)) : [who]) out.set(p.id, p);
    return [...out.values()];
  }, [found, people]);
  const told = useMemo(() => everyone.map((p) => reach(p, now ?? new Date(0))), [everyone, now]);

  const change = (next: string) => {
    if (valueProp === undefined) setOwn(next);
    const who = findMentions(next, people).map((m) => m.who);
    onValueChange?.(next, [...new Set(who)]);
  };

  /* the @ being written, if the caret is in one */
  const open = useMemo(() => {
    if (caret === null) return null;
    const at = text.lastIndexOf("@", caret - 1);
    if (at < 0 || at === shut || /[\p{L}\p{N}]/u.test(text[at - 1] ?? "")) return null;
    const q = text.slice(at + 1, caret);
    if (q.length > 24 || q.includes("\n") || found.some((m) => m.at === at && caret >= m.end)) return null;
    const words = q.toLowerCase().split(" ").filter(Boolean);
    const fits = people.filter((p) => words.every((w) => `${p.name} ${p.detail ?? ""}`.toLowerCase().split(" ").some((n) => n.startsWith(w))));
    // @pr is Priya before it is Jun, who is in Printing
    const named = (p: Mentionable) => (words.every((w) => p.name.toLowerCase().split(" ").some((n) => n.startsWith(w))) ? 0 : 1);
    return fits.length ? { at, q, fits: fits.sort((a, b) => named(a) - named(b)).slice(0, 6) } : null;
  }, [caret, text, people, found, shut]);
  const chosen = open ? Math.min(pick, open.fits.length - 1) : 0;
  const key = open ? `${open.at}:${open.q}` : "";
  useEffect(() => setPick(0), [key]);

  useLayoutEffect(() => {
    const el = area.current;
    if (!el || !mirror.current) return;
    el.style.height = "0";
    el.style.height = `${Math.min(220, Math.max(72, el.scrollHeight))}px`;
    mirror.current.scrollTop = el.scrollTop;
    if (go.current !== null) {
      el.setSelectionRange(go.current, go.current);
      setCaret(go.current);
      go.current = null;
    }
    const at = mirror.current.querySelector<HTMLElement>("[data-at]");
    if (at) {
      const room = mirror.current.clientWidth;
      setSpot({ x: Math.max(0, Math.min(at.offsetLeft - 10, room - 262)), y: at.offsetTop + at.offsetHeight - mirror.current.scrollTop });
    }
  }, [text, key, width]);
  useEffect(() => {
    // narrower means more lines
    const seen = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    if (area.current) seen.observe(area.current);
    // and so may the real letters, when they arrive
    void document.fonts?.ready.then(() => setWidth((w) => w + 0.5));
    return () => seen.disconnect();
  }, []);

  const put = (p: Mentionable) => {
    if (!open || caret === null) return;
    const after = text.slice(caret);
    const next = `${text.slice(0, open.at)}@${p.name}${/^[\s.,!?:;]/.test(after) ? "" : " "}${after}`;
    go.current = open.at + p.name.length + 2;
    change(next);
  };
  const send = () => {
    if (!onSend || !text.trim()) return;
    onSend(text.trim(), [...new Set(found.map((m) => m.who))]);
    if (valueProp === undefined) setOwn("");
    setCaret(0);
  };

  /* the text again, under the field, with the names in ink */
  const parts: React.ReactNode[] = [];
  let from = 0;
  const cuts = [...found.map((m) => ({ ...m, here: false })), ...(open ? [{ at: open.at, end: caret!, who: null, here: true }] : [])].sort((a, b) => a.at - b.at);
  for (const c of cuts) {
    if (c.at < from) continue;
    parts.push(text.slice(from, c.at));
    parts.push(
      c.here ? (
        <span key={c.at} data-at>
          {text.slice(c.at, c.end)}
        </span>
      ) : (
        <mark key={c.at} data-kind={c.who!.members ? "group" : now ? reach(c.who!, clock).kind : "now"}>
          {text.slice(c.at, c.end)}
        </mark>
      ),
    );
    from = c.end;
  }
  parts.push(text.slice(from), "\u200b");

  const by = (k: When["kind"]) => told.filter((t) => t.kind === k);
  const later = by("later").sort((a, b) => a.wait - b.wait);
  const crowd = told.length > 4;
  const lines: { kind: When["kind"]; icon: React.ReactNode; who: string; says: string; shut?: Mentionable }[] = [];
  const nowNames = by("now").map((t) => first(t.who.name));
  if (nowNames.length) lines.push({ kind: "now", icon: null, who: crowd ? `${nowNames.length} ${nowNames.length === 1 ? "person" : "people"}` : listed(nowNames), says: nowNames.length > 1 ? "see it now" : "sees it now" });
  // those who start at the same time are told together
  const times = new Map<string, string[]>();
  for (const l of later) times.set(l.says, [...(times.get(l.says) ?? []), first(l.who.name)]);
  for (const [says, who] of times) lines.push({ kind: "later", icon: <Moon />, who: crowd && who.length > 2 ? `${who.length} people` : listed(who), says });
  for (const a of by("away")) lines.push({ kind: "away", icon: <BellOff />, who: first(a.who.name), says: a.says });
  for (const a of by("never")) lines.push({ kind: "never", icon: <EyeOff />, who: first(a.who.name), says: a.says, shut: a.who });

  // once it is sent there is nothing to send, and the next thing is to write again
  const keep = useKeepFocus<HTMLDivElement>((el) => el.querySelector("textarea"));
  return (
    <div ref={keep} className={cn("moon-mention", className)} data-slot="moon-mention">
      <div className="moon-mention-panel">
        <div ref={mirror} className="moon-mention-text" aria-hidden>
          {parts}
        </div>
        <textarea
          ref={area}
          className="moon-mention-text"
          aria-label={label}
          aria-describedby={`${id}-told`}
          aria-haspopup="listbox"
          aria-controls={open ? `${id}-list` : undefined}
          aria-autocomplete="list"
          aria-activedescendant={open ? `${id}-${open.fits[chosen].id}` : undefined}
          placeholder={placeholder}
          value={text}
          onChange={(e) => {
            setShut(-1);
            setCaret(e.target.selectionStart);
            change(e.target.value);
          }}
          onSelect={(e) => setCaret(e.currentTarget.selectionStart === e.currentTarget.selectionEnd ? e.currentTarget.selectionStart : null)}
          onBlur={() => setCaret(null)}
          onScroll={(e) => mirror.current && (mirror.current.scrollTop = e.currentTarget.scrollTop)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (open) {
              const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
              if (step) return e.preventDefault(), setPick((chosen + step + open.fits.length) % open.fits.length);
              if (e.key === "Enter" || e.key === "Tab") return e.preventDefault(), put(open.fits[chosen]);
              if (e.key === "Escape") return e.stopPropagation(), setShut(open.at);
            }
            if (e.key === "Backspace" && e.currentTarget.selectionStart === e.currentTarget.selectionEnd) {
              const m = found.find((x) => x.end === e.currentTarget.selectionStart);
              if (m) {
                e.preventDefault();
                go.current = m.at;
                return change(text.slice(0, m.at) + text.slice(m.end));
              }
            }
            if (e.key === "Enter" && !e.shiftKey && onSend) (e.preventDefault(), send());
          }}
        />
        {open && (
          <ul ref={list} id={`${id}-list`} role="listbox" aria-label="People" className="moon-mention-list" style={{ insetInlineStart: spot.x, top: spot.y }}>
            {open.fits.map((p, i) => {
              const w = now && !p.members ? reach(p, clock) : null;
              const n = p.members?.length ?? 0;
              return (
                <li key={p.id} id={`${id}-${p.id}`} role="option" aria-selected={i === chosen} data-kind={w?.kind} onPointerMove={() => i !== chosen && setPick(i)} onPointerDown={(e) => (e.preventDefault(), put(p))}>
                  <b>{p.name}</b>
                  <span>{p.detail}</span>
                  <i>
                    {p.members ? (
                      <>
                        <Users aria-hidden /> {n}
                      </>
                    ) : w?.kind === "later" ? (
                      <>
                        <Moon aria-hidden /> {w.says}
                      </>
                    ) : w?.kind === "never" ? (
                      <>
                        <EyeOff aria-hidden /> Won’t see it
                      </>
                    ) : w?.kind === "away" ? (
                      <>
                        <BellOff aria-hidden /> {p.away}
                      </>
                    ) : null}
                  </i>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="moon-mention-foot">
        <div id={`${id}-told`} className="moon-mention-told" role="status">
          {lines.length ? (
            lines.map((l) => (
              <span key={l.kind + l.who + l.says} data-kind={l.kind}>
                {l.icon}
                <b>{l.who}</b> {l.says}
                {l.shut && onLetIn && (
                  <button type="button" className="moon-target" aria-label={inside[l.shut.id] === "asking" ? `One moment: ${l.who}` : `Let them in: ${l.who}`} disabled={inside[l.shut.id] === "asking"} onClick={() => void letIn(l.shut!)}>
                    {inside[l.shut.id] === "asking" ? "One moment" : "Let them in"}
                  </button>
                )}
              </span>
            ))
          ) : (
            <span data-idle>Nobody is named</span>
          )}
        </div>
        <button
          type="button"
          className="moon-mention-at moon-target"
          aria-label="Name someone"
          title="Name someone"
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => {
            const el = area.current!;
            el.focus();
            const at = el.selectionStart;
            const gap = at && !/\s/.test(text[at - 1]) ? " @" : "@";
            go.current = at + gap.length;
            setShut(-1);
            change(text.slice(0, at) + gap + text.slice(at));
          }}
        >
          <AtSign aria-hidden />
        </button>
        {onSend && (
          <button type="button" className="moon-mention-send moon-target" aria-label="Send" disabled={!text.trim()} onClick={send}>
            <ArrowUp aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
