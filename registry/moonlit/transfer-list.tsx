"use client";

import { Check, Lock, Minus, Plus, Search, Undo2 } from "lucide-react";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import "./moonlit.css";
import "./transfer-list.css";

/*
 * Transfer list that shows what will change.
 *
 * Two lists and a count tell you how things stand. They don't tell you what you have done, and that is what you need
 * to know before you press Save. So a row that is moved leaves its outline behind in the old list, where a press puts
 * it back, and the tray says it in a sentence: "Adds Ines and Theo. Removes Sara." Saving closes up the gaps.
 */

export type TransferItem = {
  id: string;
  label: string;
  detail?: string;
  /** It can't be moved, and this is why: "Kofi owns the studio." */
  locked?: string;
};
export type TransferChange = { added: TransferItem[]; removed: TransferItem[] };
export type TransferListProps = {
  items: TransferItem[];
  /** The ids on the right. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], change: TransferChange) => void;
  /** What was last saved, if it isn't what it starts with. */
  saved?: string[];
  /** Pressing Save. Give back a promise and it waits. */
  onSave?: (value: string[], change: TransferChange) => void | Promise<unknown>;
  /** The names of the two lists. */
  from?: string;
  to?: string;
  /** After the sentence: what the change comes to. */
  note?: (change: TransferChange) => React.ReactNode;
  /** What to say when the right list is empty. */
  empty?: string;
  className?: string;
};

const LIVE = 0.45;
const QUIET = "cubic-bezier(0.22, 1, 0.36, 1)";
const still = () => typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const named = (list: TransferItem[]) => {
  const n = list.map((i) => i.label);
  const some = n.length < 4 ? n : [...n.slice(0, 2), `${n.length - 2} more`];
  // the last by itself: a name may have a comma of its own
  return some.length < 2 ? some.join() : `${some.slice(0, -1).join(", ")} and ${some.at(-1)}`;
};

export function TransferList({ items, value: valueProp, defaultValue = [], onValueChange, saved: savedProp, onSave, from = "Not chosen", to = "Chosen", note, empty = "Nobody yet. Press a name to add it.", className }: TransferListProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const [base, setBase] = useState(savedProp ?? value);
  const [find, setFind] = useState("");
  const [why, setWhy] = useState("");
  const [saving, setSaving] = useState<"" | "busy" | "done" | "failed">("");
  const root = useRef<HTMLDivElement>(null);
  const air = useRef<HTMLDivElement>(null);
  /** Taken just before a change: where every row was, and which of them are to fly. */
  const before = useRef<{ tops: Map<string, number>; fly: { id: string; rect: DOMRect; copy: HTMLElement }[]; focus: string } | null>(null);
  const [at, setAt] = useState<{ a: string; b: string }>({ a: "", b: "" });
  const id = useId();

  const now = useMemo(() => new Set(value), [value]);
  const was = useMemo(() => new Set(base), [base]);
  const change = useMemo<TransferChange>(
    () => ({
      // the last one moved is on top
      added: value.filter((v) => !was.has(v)).reverse().flatMap((v) => items.find((i) => i.id === v) ?? []),
      removed: items.filter((i) => was.has(i.id) && !now.has(i.id)),
    }),
    [items, value, now, was],
  );
  const changed = change.added.length + change.removed.length;
  const q = find.trim().toLowerCase();
  const fits = (i: TransferItem) => !q || `${i.label} ${i.detail ?? ""}`.toLowerCase().includes(q);

  const sides = [
    { key: "a" as const, title: from, count: items.length - value.length, was: items.length - base.length, came: change.removed.filter(fits), home: items.filter((i) => !was.has(i.id) && fits(i)), here: (i: TransferItem) => !now.has(i.id) },
    { key: "b" as const, title: to, count: value.length, was: base.length, came: change.added, home: items.filter((i) => was.has(i.id)), here: (i: TransferItem) => now.has(i.id) },
  ];

  const row = (side: string, item: string) => root.current?.querySelector<HTMLElement>(`[data-row="${side}:${CSS.escape(item)}"]`) ?? null;
  const look = (fly: string[], focus = "") => {
    const tops = new Map<string, number>();
    root.current?.querySelectorAll<HTMLElement>("[data-row]").forEach((el) => tops.set(el.dataset.row!, el.getBoundingClientRect().top));
    before.current = {
      tops,
      focus,
      fly: still() ? [] : fly.slice(0, 7).flatMap((i) => {
        const el = row(now.has(i) ? "b" : "a", i);
        const box = el?.closest("ul")?.getBoundingClientRect();
        const rect = el?.getBoundingClientRect();
        // one that is scrolled out of sight has nowhere to fly from
        return el && rect && box && rect.bottom > box.top && rect.top < box.bottom ? [{ id: i, rect, copy: el.cloneNode(true) as HTMLElement }] : [];
      }),
    };
  };
  const set = (next: string[]) => {
    setWhy("");
    if (saving !== "busy") setSaving("");
    if (valueProp === undefined) setOwn(next);
    const s = new Set(next);
    onValueChange?.(next, { added: items.filter((i) => s.has(i.id) && !was.has(i.id)), removed: items.filter((i) => !s.has(i.id) && was.has(i.id)) });
  };
  const move = (item: TransferItem, side: string) => {
    if (saving === "busy") return;
    if (item.locked) return setWhy(item.locked);
    // from its outline or from where it is: either way it goes to the other list
    const goes = now.has(item.id) ? "a" : "b";
    look([item.id], side === goes ? "" : was.has(item.id) === (side === "b") ? "" : `${goes}:${item.id}`);
    set(now.has(item.id) ? value.filter((v) => v !== item.id) : [...value, item.id]);
  };
  const all = (side: "a" | "b") => {
    const list = side === "a" ? items.filter((i) => !now.has(i.id) && !i.locked && fits(i)) : items.filter((i) => now.has(i.id) && !i.locked);
    look(list.map((i) => i.id));
    set(side === "a" ? [...value, ...list.map((i) => i.id)] : value.filter((v) => !list.some((i) => i.id === v)));
  };

  useLayoutEffect(() => {
    const b = before.current;
    before.current = null;
    if (!b || !root.current || !air.current) return;
    if (b.focus) root.current.querySelector<HTMLElement>(`[data-row="${b.focus.slice(0, 2)}${CSS.escape(b.focus.slice(2))}"]`)?.focus({ preventScroll: true });
    if (still()) return;
    const frame = root.current.getBoundingClientRect();
    const zoom = frame.width / root.current.offsetWidth || 1;
    b.fly.forEach(({ id: item, rect, copy }, i) => {
      const side = now.has(item) ? "b" : "a";
      const el = row(side, item);
      const list = el?.closest("ul");
      if (!el || !list) return;
      const box = list.getBoundingClientRect();
      if (el.getBoundingClientRect().top < box.top || el.getBoundingClientRect().bottom > box.bottom) el.scrollIntoView({ block: "nearest" });
      const end = el.getBoundingClientRect();
      copy.removeAttribute("data-row");
      copy.removeAttribute("id");
      copy.dataset.flying = "";
      Object.assign(copy.style, { left: `${(rect.left - frame.left) / zoom}px`, top: `${(rect.top - frame.top) / zoom}px`, width: `${rect.width / zoom}px` });
      air.current!.append(copy);
      const [dx, dy] = [(end.left - rect.left) / zoom, (end.top - rect.top) / zoom];
      const time = { duration: 480, delay: i * 38, easing: QUIET, fill: "both" as const };
      // the text in it doesn't stretch, so only its width goes to the new width
      copy.animate([{ transform: "none", width: `${rect.width / zoom}px` }, { transform: `translate(${dx * LIVE}px, ${dy * LIVE - 7}px) scale(1.025)`, offset: 0.3 }, { transform: `translate(${dx}px, ${dy}px)`, width: `${end.width / zoom}px` }], time).finished.then(() => copy.remove(), () => copy.remove());
      el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.86 }, { opacity: 1 }], { ...time, easing: "linear" });
    });
    // the rest make room
    root.current.querySelectorAll<HTMLElement>("[data-row]").forEach((el) => {
      const old = b.tops.get(el.dataset.row!);
      const by = old === undefined ? 0 : (old - el.getBoundingClientRect().top) / zoom;
      if (Math.abs(by) > 0.5) el.animate([{ transform: `translateY(${by}px)` }, { transform: "none" }], { duration: 380, easing: QUIET });
    });
  }, [value, base, now]);

  const save = async () => {
    setSaving("busy");
    try {
      await onSave?.(value, change);
      look([]);
      setBase(value);
      setSaving("done");
      setTimeout(() => setSaving((s) => (s === "done" ? "" : s)), 2200);
    } catch {
      setSaving("failed");
    }
  };

  const sentence = [change.added.length && `Adds ${named(change.added)}.`, change.removed.length && `Removes ${named(change.removed)}.`].filter(Boolean).join(" ");
  const extra = changed ? note?.(change) : null;

  // with everything on one side there is nothing left to add
  const keep = useKeepFocus<HTMLDivElement>(undefined, root);
  return (
    <div ref={keep} className={cn("moon-transfer", className)} data-slot="moon-transfer">
      <div className="moon-transfer-lists">
        {sides.map(({ key, title, count, was: old, came, home, here }) => {
          const rows = [...came, ...home];
          const keys = rows.map((i) => `${key}:${i.id}`);
          const tab = keys.includes(at[key]) ? at[key] : keys[0];
          const able = key === "a" ? rows.some((i) => here(i) && !i.locked) : rows.some((i) => here(i) && !i.locked);
          return (
            <section key={key} className="moon-transfer-side" aria-labelledby={`${id}-${key}`}>
              <header>
                <h3 id={`${id}-${key}`}>{title}</h3>
                <bdi>
                  {count}
                  {count !== old && `, was ${old}`}
                </bdi>
                <button type="button" className="moon-target" disabled={!able} onClick={() => all(key)}>
                  {key === "a" ? (q ? "Add these" : "Add all") : "Remove all"}
                </button>
              </header>
              {key === "a" && items.length > 8 && (
                <label className="moon-transfer-find">
                  <Search aria-hidden />
                  <input type="search" aria-label={`Find in ${title}`} placeholder="Find" value={find} onChange={(e) => setFind(e.target.value)} />
                </label>
              )}
              <ul
                onKeyDown={(e) => {
                  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
                  const mine = (e.target as HTMLElement).dataset.row;
                  if (!mine) return;
                  const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
                  const over = e.key === (rtl ? "ArrowLeft" : "ArrowRight") ? "b" : e.key === (rtl ? "ArrowRight" : "ArrowLeft") ? "a" : "";
                  let to = step ? keys[keys.indexOf(mine) + step] : e.key === "Home" ? keys[0] : e.key === "End" ? keys.at(-1) : undefined;
                  if (over && over !== key) to = root.current?.querySelector<HTMLElement>(`[data-row^="${over}:"][tabindex="0"]`)?.dataset.row;
                  if (!to) return step || over ? e.preventDefault() : undefined;
                  e.preventDefault();
                  root.current?.querySelector<HTMLElement>(`[data-row="${to.slice(0, 2)}${CSS.escape(to.slice(2))}"]`)?.focus();
                }}
              >
                {rows.map((i, n) => {
                  const k = `${key}:${i.id}`;
                  const gone = !here(i);
                  const verb = i.locked ? "" : gone ? "Put back" : key === "a" ? "Add" : "Remove";
                  return (
                    <li key={k}>
                      <button type="button" data-row={k} data-gone={gone ? "" : undefined} data-new={n < came.length ? "" : undefined} data-locked={i.locked ? "" : undefined} title={i.locked} tabIndex={k === tab ? 0 : -1} onFocus={() => setAt((s) => ({ ...s, [key]: k }))} onClick={() => move(i, key)}>
                        <span className="moon-transfer-label">{i.label}</span>
                        {i.detail && !gone && <span className="moon-transfer-detail">{i.detail}</span>}
                        {gone ? (
                          <span className="moon-transfer-back">
                            Put back <Undo2 aria-hidden />
                          </span>
                        ) : (
                          <>
                            <span className="sr-only">{i.locked ?? verb}</span>
                            <span className="moon-transfer-act" aria-hidden>
                              {i.locked ? <Lock /> : key === "a" ? <Plus /> : <Minus />}
                            </span>
                          </>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {!rows.length && <p className="moon-transfer-none">{key === "a" ? (q ? `Nothing here is called “${find.trim()}”.` : "All of them are in.") : empty}</p>}
            </section>
          );
        })}
      </div>
      <div className="moon-transfer-foot">
        <p role="status" data-idle={!changed && !why && !saving ? "" : undefined} data-bad={saving === "failed" ? "" : undefined}>
          {why ? (
            why
          ) : saving === "failed" ? (
            "It wasn’t saved. Your changes are still here."
          ) : saving === "done" && !changed ? (
            <>
              <Check aria-hidden /> Saved
            </>
          ) : changed ? (
            <>
              {sentence}
              {extra && <i> {extra}</i>}
            </>
          ) : (
            "Nothing changed yet"
          )}
        </p>
        <button
          type="button"
          className="moon-transfer-undo moon-target"
          disabled={!changed || saving === "busy"}
          onClick={() => {
            look([...change.added, ...change.removed].map((i) => i.id));
            set(base);
          }}
        >
          Undo
        </button>
        <button type="button" className="moon-transfer-save moon-target" disabled={!changed || saving === "busy"} onClick={() => void save()}>
          {saving === "busy" ? "Saving" : "Save"}
        </button>
      </div>
      <div ref={air} className="moon-transfer-air" aria-hidden />
    </div>
  );
}
