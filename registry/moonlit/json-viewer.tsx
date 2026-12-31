"use client";

import { Check, ChevronRight, Copy, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp } from "./plot";
import "./moonlit.css";
import "./json-viewer.css";

/*
 * JSON viewer that folds what is alike.
 *
 * Most of what comes back from a server is a long list of the same thing. Opening it shows two
 * hundred brackets, and whatever is wrong is in one of them. So a list of things that are alike is
 * shown as one of them: each field with what it holds across them all, its range, its values and
 * how many of each, or one for example.
 *
 * And the ones that are not alike are named, under the field where they differ: missing in 3, text
 * in 2, a word that turns up once. Open that and there they are.
 */

export type JsonViewerProps = Omit<React.ComponentProps<"div">, "children"> & {
  value: unknown;
  /** Names it for assistive technology. */
  label: string;
  /** What the whole is called, at the start of a path. */
  root?: string;
  /** How many levels are open to begin with. */
  depth?: number;
  /** The most height it takes before it scrolls. */
  maxHeight?: number | string;
  /** Leave out the box to find something. */
  hideFind?: boolean;
  locale?: string;
};

type Kind = "text" | "number" | "true or false" | "nothing" | "group" | "list";
type Item = readonly [index: number, value: unknown];
type Row = {
  id: string;
  level: number;
  name?: string;
  /** What is written after the name. */
  text?: React.ReactNode;
  branch: boolean;
  open: boolean;
  path: string;
  value?: unknown;
  odd?: boolean;
  /** Press it for more of a long list. */
  more?: { list: string; to: number };
};

const PAGE = 50;
const kindOf = (v: unknown): Kind => (v === null || v === undefined ? "nothing" : Array.isArray(v) ? "list" : typeof v === "object" ? "group" : typeof v === "number" ? "number" : typeof v === "boolean" ? "true or false" : "text");
const isGroup = (v: unknown): v is Record<string, unknown> => kindOf(v) === "group";
const alike = (v: unknown): v is unknown[] => Array.isArray(v) && v.length >= 4 && v.filter(isGroup).length >= v.length * 0.8;
const step = (path: string, key: string | number) => (typeof key === "number" ? `${path}[${key}]` : /^[A-Za-z_$][\w$]*$/.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`);
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}([T ]|$)/.test(s);

/** One value, as it is written. */
function Value({ v }: { v: unknown }) {
  const kind = kindOf(v);
  if (kind === "text") return <span className="moon-json-text">"{String(v)}"</span>;
  if (kind === "number") return <span className="moon-json-number">{String(v)}</span>;
  return <span className="moon-json-plain">{v === undefined ? "undefined" : String(v)}</span>;
}

/** Anything made of JSON, to open and look through. Long lists of like things are shown as one, with the odd ones named. */
export function JsonViewer({ value, label, root = "data", depth = 2, maxHeight = 460, hideFind, locale = "en-GB", className, ...props }: JsonViewerProps) {
  const count = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const near = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 4, useGrouping: false }), [locale]);
  const [turned, setTurned] = useState<Record<string, boolean>>({});
  const [shown, setShown] = useState<Record<string, number>>({});
  const [on, setOn] = useState("");

  /* ---- the lines, as they are open now ---- */
  const rows = useMemo(() => {
    const out: Row[] = [];
    const isOpen = (id: string, usual: boolean) => turned[id] ?? usual;

    const plain = (v: unknown, id: string, path: string, level: number, name?: string) => {
      const kind = kindOf(v);
      const size = kind === "list" ? (v as unknown[]).length : kind === "group" ? Object.keys(v as object).length : 0;
      if (!size) return void out.push({ id, level, name, path, value: v, branch: false, open: false, text: kind === "list" ? <span className="moon-json-plain">an empty list</span> : kind === "group" ? <span className="moon-json-plain">an empty group</span> : <Value v={v} /> });
      const folds = alike(v);
      const open = isOpen(id, level < depth || (folds && level <= depth));
      const odd = folds ? oddities(v).reduce((s, o) => s + o.who.length, 0) : 0;
      out.push({
        id,
        level,
        name,
        path,
        value: v,
        branch: true,
        open,
        text: (
          <span className="moon-json-note">
            {kind === "list" ? `${count.format(size)} ${folds ? (odd ? `alike, but for ${count.format(odd)}` : "alike") : size === 1 ? "thing" : "things"}` : open ? "" : Object.keys(v as object).slice(0, 4).join(", ") + (size > 4 ? `, ${size - 4} more` : "")}
          </span>
        ),
      });
      if (!open) return;
      if (folds) {
        fold(v.map((x, i) => [i, x] as const), v, id, path, `${path}[*]`, level + 1);
        const every = `${id}#all`;
        out.push({ id: every, level: level + 1, path, value: v, branch: true, open: isOpen(every, false), text: <span className="moon-json-note">All {count.format(size)}, one by one</span> });
        if (isOpen(every, false)) some(v.map((x, i) => [i, x] as const), every, path, level + 2);
      } else if (Array.isArray(v)) some(v.map((x, i) => [i, x] as const), id, path, level + 1);
      else for (const [k, x] of Object.entries(v as object)) plain(x, `${id}/${k}`, step(path, k), level + 1, k);
    };
    /** Things by number, a page at a time. */
    const some = (list: Item[], id: string, path: string, level: number) => {
      const to = shown[id] ?? PAGE;
      for (const [i, x] of list.slice(0, to)) plain(x, `${id}/${i}`, step(path, i), level, String(i));
      if (list.length > to) out.push({ id: `${id}#more`, level, path, branch: false, open: false, more: { list: id, to: to + PAGE * 4 }, text: <span className="moon-json-note">Show {count.format(Math.min(PAGE * 4, list.length - to))} more</span> });
    };
    /** Many alike as one: what each field holds, and who is different. */
    const fold = (list: Item[], whole: unknown[], id: string, path: string, star: string, level: number) => {
      const { fields, strays } = fieldsOf(list);
      for (const f of fields) {
        const here = `${id}/*${f.key}`;
        const nested = f.kind === "group";
        const open = nested && isOpen(here, true);
        out.push({ id: here, level, name: f.key, path: step(star, f.key), value: f.values.map(([, v]) => v), branch: nested, open, text: nested ? <span className="moon-json-note">{f.rare ? `in ${count.format(f.values.length)} of ${count.format(list.length)}` : ""}</span> : <Across field={f} of={list.length} say={(v) => near.format(v)} count={(v) => count.format(v)} /> });
        if (open) fold(f.values.filter(([, v]) => isGroup(v)), whole, here, path, step(star, f.key), level + 1);
        for (const o of f.odd) odd(o, whole, `${here}#${o.key}`, path, level + 1);
      }
      if (strays) odd(strays, whole, `${id}#stray`, path, level);
    };
    const odd = (o: Oddity, whole: unknown[], id: string, path: string, level: number) => {
      const open = isOpen(id, false);
      out.push({ id, level, path, value: o.who.map((i) => whole[i]), branch: true, open, odd: true, text: <span>{o.short(count.format(o.who.length))}</span> });
      if (open) some(o.who.map((i) => [i, whole[i]] as const), id, path, level + 1);
    };
    plain(value, "$", root, 0, root);
    return out;
  }, [value, turned, shown, depth, root, count, near]);

  const at = Math.max(0, rows.findIndex((r) => r.id === on));
  const here = rows[at];
  const lines = useRef(new Map<string, HTMLDivElement>());
  const go = (k: number) => {
    const r = rows[clamp(k, 0, rows.length - 1)];
    if (!r) return;
    setOn(r.id);
    lines.current.get(r.id)?.focus({ preventScroll: true });
    lines.current.get(r.id)?.scrollIntoView({ block: "nearest" });
  };
  const press = (r: Row) => {
    if (r.more) setShown({ ...shown, [r.more.list]: r.more.to });
    else if (r.branch) setTurned({ ...turned, [r.id]: !r.open });
  };
  const typed = useRef({ text: "", at: 0 });
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!here) return;
    const parent = () => {
      for (let k = at - 1; k >= 0; k--) if (rows[k]!.level < here.level) return k;
      return at;
    };
    if (e.key.length > 1) typed.current.text = "";
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "c" && !getSelection()?.toString()) copy(e.shiftKey ? "path" : "value");
    else if (e.metaKey || e.ctrlKey || e.altKey) return;
    else if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(rows.length - 1);
    else if (e.key === "ArrowRight") here.branch && !here.open ? press(here) : go(at + (here.branch ? 1 : 0));
    else if (e.key === "ArrowLeft") here.branch && here.open ? press(here) : go(parent());
    else if (e.key === "Enter" || e.key === " ") press(here);
    else if (e.key.length === 1) {
      // typing goes to the next name that begins so
      typed.current = { text: e.timeStamp - typed.current.at < 700 ? typed.current.text + e.key.toLowerCase() : e.key.toLowerCase(), at: e.timeStamp };
      const from = typed.current.text.length > 1 ? at : at + 1;
      const k = rows.findIndex((_, i) => rows[(from + i) % rows.length]!.name?.toLowerCase().startsWith(typed.current.text));
      if (k >= 0) go((from + k) % rows.length);
    } else return;
    e.preventDefault();
  };

  /* ---- finding ---- */
  const [sought, setSought] = useState("");
  const [turn, setTurn] = useState(-1);
  const found = useMemo(() => {
    const t = sought.trim().toLowerCase();
    const out: (string | number)[][] = [];
    if (!t) return out;
    const look = (v: unknown, path: (string | number)[]) => {
      if (out.length >= 1000) return;
      const name = path[path.length - 1];
      const leaf = v === null || typeof v !== "object";
      if ((typeof name === "string" && name.toLowerCase().includes(t)) || (leaf && String(v).toLowerCase().includes(t))) out.push(path);
      if (!leaf) for (const [k, x] of Object.entries(v as object)) look(x, [...path, Array.isArray(v) ? Number(k) : k]);
    };
    look(value, []);
    return out;
  }, [sought, value]);
  const waiting = useRef<string | null>(null);
  const reveal = (k: number) => {
    if (!found.length) return;
    const to = (k + found.length) % found.length;
    setTurn(to);
    // everything on the way to it is opened; in a list of like things, that is one by one
    const [open, long] = [{ ...turned }, { ...shown }];
    let id = "$";
    let v: unknown = value;
    for (const key of found[to]!) {
      open[id] = true;
      if (alike(v)) {
        id = `${id}#all`;
        open[id] = true;
      }
      if (typeof key === "number" && key >= (long[id] ?? PAGE)) long[id] = key + PAGE;
      id = `${id}/${key}`;
      v = (v as Record<string | number, unknown>)[key];
    }
    setTurned(open);
    setShown(long);
    setOn(id);
    waiting.current = id;
  };
  useEffect(() => {
    if (!waiting.current) return;
    lines.current.get(waiting.current)?.scrollIntoView({ block: "center" });
    waiting.current = null;
  }, [rows, on]);

  const [copied, setCopied] = useState<"path" | "value" | null>(null);
  const [refused, setRefused] = useState(false);
  const copy = (what: "path" | "value") => {
    if (!here) return;
    const text = what === "path" ? here.path : typeof here.value === "string" ? here.value : (JSON.stringify(here.value, null, 2) ?? "");
    // the browser may say no, or have no clipboard at all
    const say = (no: boolean) => (setRefused(no), setCopied(what));
    void Promise.resolve()
      .then(() => navigator.clipboard.writeText(text))
      .then(() => say(false), () => say(true));
  };
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  /* ---- the longest list of like things, in a sentence ---- */
  const words = useMemo(() => {
    let best: { name: string; list: unknown[] } | null = null;
    const look = (v: unknown, name: string, deep: number) => {
      if (deep > 4 || v === null || typeof v !== "object") return;
      if (alike(v) && v.length > (best?.list.length ?? 0)) best = { name, list: v };
      if (!Array.isArray(v)) for (const [k, x] of Object.entries(v)) look(x, k, deep + 1);
    };
    look(value, root, 0);
    if (!best) return null;
    const { name, list } = best as { name: string; list: unknown[] };
    const odd = oddities(list).map((o) => o.long(count.format(o.who.length)));
    return `${count.format(list.length)} ${name}, ${odd.length ? `alike but for ${odd.length > 4 ? `${odd.slice(0, 3).join(", ")} and ${odd.length - 3} more kinds` : odd.length < 2 ? odd[0] : `${odd.slice(0, -1).join(", ")} and ${odd[odd.length - 1]}`}` : "all alike"}.`;
  }, [value, root, count]);

  return (
    <div data-slot="moon-json-viewer" className={cn("moon-json min-w-0", className)} {...props}>
      {!hideFind && (
        <div className="moon-json-find">
          <Search aria-hidden />
          <input
            type="search"
            aria-label="Find a name or a value"
            placeholder="Find a name or a value"
            value={sought}
            onChange={(e) => {
              setSought(e.target.value);
              setTurn(-1);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") reveal(turn + (e.shiftKey ? -1 : 1));
              else if (e.key === "Escape" && sought) setSought("");
              else return;
              e.preventDefault();
            }}
          />
          <span role="status">{sought.trim() ? (found.length ? `${turn >= 0 ? `${count.format(turn + 1)} of ` : ""}${count.format(found.length)}${found.length >= 1000 ? " or more" : ""}${turn < 0 ? ", press Enter" : ""}` : "Not here") : ""}</span>
        </div>
      )}
      {words && <p className="moon-json-words">{words}</p>}
      <div role="tree" aria-label={label} dir="ltr" className="moon-json-tree" style={{ maxHeight }} onKeyDown={onKeyDown}>
        {rows.map((r, k) => (
          <div
            key={r.id}
            ref={(el) => {
              if (el) lines.current.set(r.id, el);
              else lines.current.delete(r.id);
            }}
            role="treeitem"
            aria-level={r.level + 1}
            aria-expanded={r.branch ? r.open : undefined}
            aria-selected={k === at}
            tabIndex={k === at ? 0 : -1}
            className="moon-json-line"
            data-odd={r.odd || undefined}
            data-on={(on !== "" && k === at) || undefined}
            style={{ "--level": r.level } as React.CSSProperties}
            onClick={() => {
              setOn(r.id);
              if (!getSelection()?.toString()) press(r);
            }}
            onFocus={() => setOn(r.id)}
          >
            <i aria-hidden>{r.branch && <ChevronRight data-open={r.open || undefined} />}</i>
            <span>
              {r.name !== undefined && <b>{r.name}</b>} {r.text}
            </span>
          </div>
        ))}
      </div>
      <div className="moon-json-foot">
        <code>{here?.path}</code>
        {(["path", "value"] as const).map((what) => (
          <button key={what} type="button" className="moon-target" onClick={() => copy(what)}>
            {copied !== what ? <Copy aria-hidden /> : refused ? <X aria-hidden /> : <Check aria-hidden />}
            {copied === what ? (refused ? "Refused" : "Copied") : what === "path" ? "Path" : "Value"}
            <span className="sr-only">{copied === what ? "" : ", copy it"}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---- what many have in common ---- */

type Oddity = { key: string; who: number[]; short: (n: string) => string; long: (n: string) => string };
type Field = { key: string; kind: Kind; values: Item[]; /** Present in too few to call the others odd. */ rare: boolean; seen: Map<string, number>; odd: Oddity[] };

const cache = new WeakMap<object, { fields: Field[]; strays: Oddity | null }>();
function fieldsOf(list: Item[]): { fields: Field[]; strays: Oddity | null } {
  const groups = list.filter(([, v]) => isGroup(v)) as (readonly [number, Record<string, unknown>])[];
  const keys = new Map<string, Item[]>();
  for (const [i, g] of groups) for (const k of Object.keys(g)) {
    if (!keys.has(k)) keys.set(k, []);
    keys.get(k)!.push([i, g[k]]);
  }
  const few = Math.max(1, list.length * 0.1);
  const fields = [...keys].map(([key, values]): Field => {
    const kinds = new Map<Kind, Item[]>();
    for (const it of values) {
      const k = kindOf(it[1]);
      if (!kinds.has(k)) kinds.set(k, []);
      kinds.get(k)!.push(it);
    }
    const [kind, most] = [...kinds].reduce((a, b) => (b[1].length > a[1].length ? b : a));
    const odd: Oddity[] = [];
    const absent = groups.length - values.length;
    if (absent && absent <= few) {
      const have = new Set(values.map(([i]) => i));
      odd.push({ key: "missing", who: groups.flatMap(([i]) => (have.has(i) ? [] : [i])), short: (n) => `Missing in ${n}`, long: (n) => `${n} with no ${key}` });
    }
    for (const [k, its] of kinds) if (k !== kind && its.length <= few) odd.push({ key: k, who: its.map(([i]) => i), short: (n) => `${k === "nothing" ? "Nothing" : k === "text" ? "Text" : k === "number" ? "A number" : k === "list" ? "A list" : k === "group" ? "A group" : "True or false"} in ${n}`, long: (n) => `${n} whose ${key} is ${k === "text" || k === "nothing" ? k : k === "true or false" ? "true or false" : `a ${k}`}` });
    const seen = new Map<string, number>();
    if (kind === "text" || kind === "true or false") for (const [, v] of most) seen.set(String(v), (seen.get(String(v)) ?? 0) + 1);
    // among a few words used over and over, one that turns up once or twice is a slip, more often than not
    if (kind === "text" && most.length >= 30 && seen.size > 1 && seen.size <= 12)
      for (const [word, n] of seen) if (n <= Math.max(1, most.length * 0.01)) odd.push({ key: `is ${word}`, who: most.flatMap(([i, v]) => (v === word ? [i] : [])), short: (c) => `“${word}” in ${c}`, long: (c) => `${c} whose ${key} is “${word}”` });
    return { key, kind, values: most, rare: absent > few, seen, odd };
  });
  const others = list.filter(([, v]) => !isGroup(v));
  return { fields, strays: others.length ? { key: "stray", who: others.map(([i]) => i), short: (n) => `Not like the rest, ${n}`, long: (n) => `${n} of another kind` } : null };
}
/** Everybody who is different, in groups within groups too. */
function oddities(list: unknown[]): Oddity[] {
  const from = (items: Item[]): Oddity[] => {
    const { fields, strays } = fieldsOf(items);
    return [...fields.flatMap((f) => [...f.odd, ...(f.kind === "group" ? from(f.values) : [])]), ...(strays ? [strays] : [])];
  };
  const known = cache.get(list) as unknown as Oddity[] | undefined;
  if (known) return known;
  const out = from(list.map((v, i) => [i, v] as const));
  cache.set(list, out as never);
  return out;
}

/** What one field holds, across all of them. */
function Across({ field, of, say, count }: { field: Field; of: number; say: (v: number) => string; count: (v: number) => string }) {
  const { kind, values, seen, rare } = field;
  const part = rare ? <span className="moon-json-note"> in {count(values.length)} of {count(of)}</span> : null;
  if (kind === "number") {
    const v = values.map(([, x]) => x as number);
    const [lo, hi] = v.reduce(([a, b], x) => [Math.min(a, x), Math.max(b, x)], [Infinity, -Infinity]);
    if (lo === hi) return <><Value v={lo} /> <span className="moon-json-note">in every one</span></>;
    const bins = Array.from({ length: 16 }, () => 0);
    for (const x of v) bins[Math.min(15, Math.floor(((x - lo) / (hi - lo)) * 16))]!++;
    const top = Math.max(...bins);
    return (
      <>
        <span className="moon-json-number">{say(lo)}</span> <span className="moon-json-note">to</span> <span className="moon-json-number">{say(hi)}</span>
        <svg aria-hidden className="moon-json-spread" width={64} height={14} focusable="false">
          {bins.map((b, i) => (b ? <rect key={i} x={i * 4} width={3} y={14 - Math.max(1.5, (b / top) * 14)} height={Math.max(1.5, (b / top) * 14)} /> : null))}
        </svg>
        {part}
      </>
    );
  }
  if (kind === "list") {
    const sizes = values.map(([, x]) => (x as unknown[]).length);
    const [lo, hi] = [Math.min(...sizes), Math.max(...sizes)];
    return <><span className="moon-json-note">a list of {lo === hi ? count(lo) : `${count(lo)} to ${count(hi)}`}</span>{part}</>;
  }
  if (kind === "nothing") return <span className="moon-json-plain">null</span>;
  if (seen.size === 1) return <><Value v={values[0]![1]} /> <span className="moon-json-note">in every one</span>{part}</>;
  if (seen.size <= 8 && seen.size < values.length / 2) {
    const order = [...seen].sort((a, b) => b[1] - a[1]);
    return (
      <span className="moon-json-each">
        <span aria-hidden className="moon-json-shares">
          {order.map(([word, n], i) => (
            <i key={word} data-shade={i % 4} style={{ flexGrow: n }} />
          ))}
        </span>
        {order.map(([word, n], i) => (
          <span key={word}>
            {i > 0 && <span className="sr-only">, </span>}
            {word || "empty"} <small>{count(n)}</small>
          </span>
        ))}
        {part}
      </span>
    );
  }
  const texts = values.map(([, x]) => String(x));
  if (texts.every(isDay)) {
    const [a, b] = texts.reduce(([p, q], x) => [x < p! ? x : p!, x > q! ? x : q!], [texts[0], texts[0]]);
    return <><span className="moon-json-text whitespace-nowrap">{a}</span> <span className="moon-json-note">to</span> <span className="moon-json-text whitespace-nowrap">{b}</span>{part}</>;
  }
  return <><span className="moon-json-note">{seen.size === values.length ? "all different" : `${count(seen.size)} different`}, like</span> <Value v={values[0]![1]} />{part}</>;
}
