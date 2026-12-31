"use client";

import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./find-in-page.css";

/*
 * Find in page: the page folds up round the word.
 *
 * “3 of 17” says how many there are and nothing about them, so you press the
 * arrow seventeen times. Here everything without the word folds away as you
 * type, and what is left is each line that has it, under its own heading. Read
 * them all at once, press the one you meant, and the page opens again around
 * that line, which stays where it was under your finger.
 */

export type FindInPageProps = Omit<React.ComponentProps<"div">, "defaultValue"> & {
  /** What is looked for. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** ⌘F or Ctrl F opens this. Pressed again inside it, the browser’s own opens as ever. */
  hotkey?: boolean;
  placeholder?: string;
};

/** One piece of the page: a paragraph, a heading, a row of a list. `lines` is what is left of it when it is folded. */
type Piece = { el: HTMLElement; head: number; hits: Range[]; tall: number; air: { mt: number; mb: number; pt: number; pb: number }; lines: { top: number; height: number } | null };

/** The names the stylesheet knows the marks by: `::highlight(moon-find)` and `::highlight(moon-find-now)`. */
const ALL = "moon-find";
const NOW = `${ALL}-now`;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Letters without case or accents, one for one, so that places in the text stay true. */
const plain = (t: string) => Array.from({ length: t.length }, (_, i) => (/[‘’]/.test(t[i]) ? "'" : (t[i].normalize("NFD")[0] ?? t[i]).toLowerCase()[0] ?? t[i])).join("");
const headOf = (el: Element) => (/^H[1-6]$/.test(el.tagName) ? Number(el.tagName[1]) : 0);

/** The pieces the page is made of: whatever holds words directly, and pictures and tables whole. */
function pieces(root: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = [];
  const walk = (el: HTMLElement) => {
    for (const kid of el.children) {
      if (!(kid instanceof HTMLElement)) continue;
      const whole = kid.matches("p, h1, h2, h3, h4, h5, h6, pre, table, figure, hr, img, dt, dd, [data-find-piece]");
      const holds = [...kid.childNodes].some((n) => n.nodeType === 3 && n.nodeValue!.trim());
      if (whole || holds || !kid.children.length) out.push(kid);
      else walk(kid);
    }
  };
  walk(root);
  return out;
}

function look(el: HTMLElement, word: string): Range[] {
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: { node: Text; at: number }[] = [];
  let all = "";
  while (walk.nextNode()) {
    const node = walk.currentNode as Text;
    nodes.push({ node, at: all.length });
    all += plain(node.data);
  }
  const found: Range[] = [];
  const spot = (at: number, end: boolean) => {
    const n = nodes.findLast((x) => (end ? x.at < at : x.at <= at))!;
    return [n.node, at - n.at] as const;
  };
  for (let i = all.indexOf(word); i >= 0; i = all.indexOf(word, i + word.length)) {
    const r = document.createRange();
    r.setStart(...spot(i, false));
    r.setEnd(...spot(i + word.length, true));
    found.push(r);
  }
  return found;
}

export function FindInPage({ value: valueProp, defaultValue = "", onValueChange, open: openProp, defaultOpen = false, onOpenChange, hotkey = true, placeholder = "Find in this page", className, children, ...props }: FindInPageProps) {
  const [ownValue, setOwnValue] = useState(defaultValue);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const value = valueProp ?? ownValue;
  const open = openProp ?? ownOpen;
  const word = open ? plain(value.trim()) : "";
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const id = useId();
  /** Where the keyboard was when it was opened, to go back to. */
  const from = useRef<HTMLElement | null>(null);
  const list = useRef<Piece[]>([]);
  /** How far folded each piece is: 0 as written, 1 folded. */
  const fold = useRef({ now: 0, to: 0, frame: 0 });
  const [folded, setFolded] = useState(false);
  const [many, setMany] = useState(0);
  const [at, setAt] = useState(0);

  const paint = useCallback(() => {
    const k = fold.current.now;
    for (const p of list.current) {
      const { style } = p.el;
      if (k === 0) {
        for (const name of ["height", "overflow", "margin-top", "margin-bottom", "padding-top", "padding-bottom", "opacity", "visibility", "min-height"]) style.removeProperty(name);
        p.el.removeAttribute("data-find");
        p.el.scrollTop = 0;
        continue;
      }
      const keep = p.lines;
      const to = keep ? keep.height : 0;
      style.overflow = "hidden";
      style.minHeight = "0";
      style.height = `${p.tall + (to - p.tall) * k}px`;
      if (keep) {
        p.el.scrollTop = keep.top * k;
        p.el.dataset.find = p.head && !p.hits.length ? "head" : "line";
        // what is left stands close together, with room only above a heading
        style.marginTop = `${p.air.mt + ((p.head ? 20 : 5) - p.air.mt) * k}px`;
        style.marginBottom = `${p.air.mb + (5 - p.air.mb) * k}px`;
      } else {
        style.marginTop = `${p.air.mt * (1 - k)}px`;
        style.marginBottom = `${p.air.mb * (1 - k)}px`;
        style.paddingTop = `${p.air.pt * (1 - k)}px`;
        style.paddingBottom = `${p.air.pb * (1 - k)}px`;
        style.opacity = `${Math.max(0, 1 - k * 1.6)}`;
        style.visibility = k > 0.98 ? "hidden" : "";
        p.el.dataset.find = "gone";
      }
    }
  }, []);

  /** What scrolls: a box round this, or the page itself. */
  const scroller = () => {
    for (let el = root.current?.parentElement; el; el = el.parentElement) if (/auto|scroll/.test(getComputedStyle(el).overflowY) && el !== document.body) return el;
    return document.scrollingElement as HTMLElement;
  };

  /** Folds or opens, and keeps one line where it is on the screen all the while. */
  const run = useCallback(
    (to: number, hold?: { top: () => number; at: number }) => {
      const f = fold.current;
      cancelAnimationFrame(f.frame);
      f.to = to;
      setFolded(to === 1);
      const box = scroller();
      const steady = () => hold && box && (box.scrollTop += hold.top() - hold.at);
      const end = () => {
        f.now = to;
        paint();
        steady();
      };
      if (calm() || Math.abs(f.now - to) < 0.001) return end();
      const from = f.now;
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 560);
        if (k >= 1) return end();
        f.now = from + (to - from) * (1 - (1 - k) ** 4);
        paint();
        steady();
        f.frame = requestAnimationFrame(step);
      };
      f.frame = requestAnimationFrame(step);
    },
    [paint],
  );

  // read the page again whenever the word changes
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const f = fold.current;
    const was = f.now;
    cancelAnimationFrame(f.frame);
    f.now = 0;
    paint();
    if (word.length < 2) {
      CSS.highlights?.delete(ALL);
      CSS.highlights?.delete(NOW);
      setMany(0);
      f.now = was;
      if (was > 0) {
        paint();
        run(0);
      }
      return;
    }
    const piece = (p: HTMLElement, hits: Range[]): Piece => {
      const c = getComputedStyle(p);
      return { el: p, head: headOf(p), hits, tall: p.offsetHeight, air: { mt: parseFloat(c.marginTop), mb: parseFloat(c.marginBottom), pt: parseFloat(c.paddingTop), pb: parseFloat(c.paddingBottom) }, lines: null };
    };
    const made = pieces(el).map((p) => piece(p, look(p, word)));
    for (const [i, p] of made.entries()) {
      if (p.head && !p.hits.length) {
        // a heading stays if anything under it does
        const next = made.findIndex((q, j) => j > i && q.head > 0 && q.head <= p.head);
        if (made.slice(i + 1, next < 0 ? undefined : next).some((q) => q.hits.length)) p.lines = { top: 0, height: p.tall };
        continue;
      }
      if (!p.hits.length) continue;
      const css = getComputedStyle(p.el);
      const line = parseFloat(css.lineHeight) || p.tall;
      if (p.head || p.el.matches("table, figure, img, pre")) {
        p.lines = { top: 0, height: p.tall };
        continue;
      }
      // from the first line that has it to the last
      const top = p.el.getBoundingClientRect().top;
      const rects = p.hits.map((r) => r.getBoundingClientRect());
      const pad = parseFloat(css.paddingTop);
      const a = Math.max(0, Math.floor((rects[0].top + rects[0].height / 2 - top - pad) / line));
      const b = Math.floor((rects[rects.length - 1].bottom - rects[rects.length - 1].height / 2 - top - pad) / line);
      p.lines = { top: a * line, height: Math.min(p.tall, (b - a + 1) * line + pad + parseFloat(css.paddingBottom)) };
    }
    // a list or a section with nothing left in it goes too, with the room round it
    const wraps = new Set<HTMLElement>();
    for (const p of made) for (let w = p.el.parentElement; w && w !== el; w = w.parentElement) wraps.add(w);
    for (const w of wraps) if (!made.some((p) => p.lines && w.contains(p.el))) made.push(piece(w, []));
    list.current = made;
    const hits = made.flatMap((p) => p.hits);
    if (typeof Highlight !== "undefined") CSS.highlights.set(ALL, new Highlight(...hits));
    setMany(hits.length);
    setAt(0);
    f.now = was;
    paint();
    // nothing found: the page stays as it was
    run(hits.length ? 1 : 0);
  }, [word, children, paint, run]);
  // the one you are at
  useEffect(() => {
    const hit = list.current.flatMap((p) => p.hits)[at];
    if (typeof Highlight === "undefined") return;
    if (hit && many) CSS.highlights.set(NOW, Object.assign(new Highlight(hit), { priority: 1 }));
    else CSS.highlights.delete(NOW);
  }, [at, many, word]);
  useEffect(
    () => () => {
      cancelAnimationFrame(fold.current.frame);
      fold.current.now = 0;
      paint();
      CSS.highlights?.delete(ALL);
      CSS.highlights?.delete(NOW);
    },
    [paint],
  );

  const change = (next: boolean) => {
    setOwnOpen(next);
    onOpenChange?.(next);
  };
  // however it was opened, the keyboard comes to it; and shut, it goes back to where it was
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current === open) return;
    wasOpen.current = open;
    const now = document.activeElement as HTMLElement | null;
    if (open) {
      if (now && now !== document.body && now !== field.current) from.current = now;
      field.current?.select();
      return;
    }
    if (now && now !== document.body) return;
    const to = from.current?.isConnected ? from.current : root.current;
    if (to === root.current) to?.setAttribute("tabindex", "-1");
    to?.focus({ preventScroll: true });
  }, [open]);
  const type = (next: string) => {
    setOwnValue(next);
    onValueChange?.(next);
  };
  const hits = () => list.current.flatMap((p) => p.hits);
  /** Bring this one into sight, if it is not. */
  const reach = (i: number) => {
    const r = hits()[i]?.getBoundingClientRect();
    const box = scroller();
    if (!r || !box) return;
    const own = box === document.scrollingElement ? { top: 0, bottom: innerHeight } : box.getBoundingClientRect();
    if (r.top > own.top + 90 && r.bottom < own.bottom - 40) return;
    box.scrollTo({ top: box.scrollTop + r.top - own.top - (own.bottom - own.top) * 0.4, behavior: calm() ? "auto" : "smooth" });
  };
  const step = (by: number) => {
    if (!many) return;
    const next = (at + by + many) % many;
    setAt(next);
    reach(next);
  };
  /** The page opens around this one. */
  const unfold = (i: number) => {
    const hit = hits()[i];
    if (!hit) return;
    setAt(i);
    const top = () => hit.getBoundingClientRect().top;
    run(0, { top, at: top() });
  };

  useEffect(() => {
    if (!hotkey) return;
    const key = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.key.toLowerCase() !== "f") return;
      if (document.activeElement === field.current) return; // twice: the browser’s own
      e.preventDefault();
      setOwnOpen(true);
      onOpenChange?.(true);
      field.current?.select();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [hotkey, onOpenChange]);

  const says = word.length < 2 ? "" : many ? `${at + 1} of ${many}` : "Nowhere here";
  return (
    <div data-slot="moon-find" data-open={open ? "" : undefined} data-folded={folded ? "" : undefined} className={cn("moon-find", className)} {...props}>
      <div className="moon-find-hold">
        {open && (
          <div
            role="search"
            className="moon-find-bar"
            onFocus={(e) => {
              const was = e.relatedTarget as HTMLElement | null;
              if (was && !e.currentTarget.contains(was)) from.current = was;
            }}
          >
            <Search aria-hidden className="moon-find-glass" />
            <input
              ref={field}
              type="text"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              spellCheck={false}
              aria-label={placeholder}
              aria-controls={id}
              placeholder={placeholder}
              value={value}
              onChange={(e) => type(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") change(false);
                else if (e.key === "ArrowDown") step(1);
                else if (e.key === "ArrowUp") step(-1);
                else if (e.key === "Enter" && folded) unfold(at);
                else if (e.key === "Enter") step(e.shiftKey ? -1 : 1);
                else return;
                e.preventDefault();
              }}
            />
            <span className="moon-find-many" data-none={word.length > 1 && !many ? "" : undefined}>
              {says}
            </span>
            <button type="button" aria-label="The one before" disabled={!many} className="moon-target" onClick={() => step(-1)}>
              <ChevronUp aria-hidden />
            </button>
            <button type="button" aria-label="The next one" disabled={!many} className="moon-target" onClick={() => step(1)}>
              <ChevronDown aria-hidden />
            </button>
            <button type="button" aria-label={folded ? "Open the page here" : "Fold the page up"} disabled={!many} className="moon-find-fold moon-target" onClick={() => (folded ? unfold(at) : run(1))}>
              {/* four lines of a page; folded, the two that matter */}
              <svg viewBox="0 0 16 16" aria-hidden data-folded={folded ? "" : undefined}>
                <path d="M2.500 3h11" />
                <path d="M2.500 6.300h11" />
                <path d="M2.500 9.700h11" />
                <path d="M2.500 13h11" />
              </svg>
            </button>
            <button type="button" aria-label="Close" className="moon-target" onClick={() => change(false)}>
              <X aria-hidden />
            </button>
          </div>
        )}
      </div>
      <div
        ref={root}
        id={id}
        className="moon-find-page"
        onClick={(e) => {
          if (!folded) return;
          const p = list.current.findIndex((q) => q.hits.length && q.el.contains(e.target as Node));
          if (p < 0) return;
          e.preventDefault();
          const before = list.current.slice(0, p).reduce((n, q) => n + q.hits.length, 0);
          // the one nearest the pointer, if the line has two
          const near = list.current[p].hits.map((h) => Math.abs(h.getBoundingClientRect().left - e.clientX));
          unfold(before + near.indexOf(Math.min(...near)));
        }}
      >
        {children}
      </div>
      <span role="status" className="sr-only">
        {word.length > 1 ? (many ? `${many} found` : "Nothing found") : ""}
      </span>
    </div>
  );
}
