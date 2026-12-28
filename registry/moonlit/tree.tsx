"use client";

import { animate, AnimatePresence, motion, useIsPresent, useReducedMotion, type Transition } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./tree.css";

/*
 * Tree view, ruled like an index.
 *
 * Each level hangs from a hairline. Opening a folder lets its group out to a
 * measured height on a critically damped spring while the branch draws down
 * from the folder and each child arrives on its own short tick: the first six
 * children cascade 50 → 34 ms apart, and the rest come with the sixth.
 * Closing folds the group back on a spring of the same kind, all at once.
 * Opening from the keyboard skips the cascade: the children arrive together,
 * because arrow keys repeat.
 *
 * Expansion, selection and focus each have their own mark: the chevron turns
 * for expansion, a soft plate with an ink margin rule marks the selected item
 * and glides from the last one, and focus draws the ring.
 *
 * Full treeview pattern: roving focus, ↑ ↓ ← → Home End, typeahead, * to open
 * all siblings, Enter and Space to open a folder or choose an item.
 * Reduced motion: no travel or drawing, the children fade in 120 ms.
 */

export type TreeNode = {
  id: string;
  label: string;
  /** Give a folder its children. An empty array is an empty folder. */
  children?: TreeNode[];
  /** Quiet detail on the right: a count, a size, a date. */
  meta?: React.ReactNode;
  /** Used for typeahead when the label is not plain text. Defaults to label. */
  textValue?: string;
  disabled?: boolean;
};

export type TreeProps = Omit<React.ComponentProps<"ul">, "children" | "onSelect"> & {
  items: TreeNode[];
  /** Controlled open folders. */
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Controlled selected item. Folders open and close; items are chosen. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelectedChange?: (id: string) => void;
};

type Source = "pointer" | "keyboard";
type Flat = { node: TreeNode; level: number; parent: string | null };

const easeOut = [0.23, 1, 0.32, 1] as const;
/** The theme's --moon-ease-quiet: answers at once, takes its time settling. */
const easeQuiet = [0.2, 0.8, 0.12, 1] as const;
/** The group lets out on a critically damped spring: no overshoot, so nothing peeks past its rows. */
const OPEN: Transition = { type: "spring", visualDuration: 0.46, bounce: 0 };
const OPEN_KEYS: Transition = { type: "spring", visualDuration: 0.2, bounce: 0 };
/** Closing folds away on the same kind of spring, a little sooner. */
const CLOSE: Transition = { type: "spring", visualDuration: 0.36, bounce: 0 };
/** Cascade delays for the first six children: gaps of 50, 46, 42, 38, 34 ms. */
const CASCADE = [0, 0.05, 0.096, 0.138, 0.176, 0.21];
const ROW_IN = { duration: 0.44, ease: easeQuiet };
/** The pen: each rail and tick is still being drawn as its row comes to rest. */
const BRANCH_IN = { duration: 0.56, ease: easeQuiet };
/** The selection plate glides from the last item. */
const GLIDE: Transition = { type: "spring", visualDuration: 0.42, bounce: 0 };

const isFolder = (n: TreeNode) => n.children !== undefined;
const textOf = (n: TreeNode) => (n.textValue ?? n.label).toLowerCase();

function flatten(items: TreeNode[], open: Set<string>, level = 1, parent: string | null = null, out: Flat[] = []) {
  for (const node of items) {
    out.push({ node, level, parent });
    if (node.children && open.has(node.id)) flatten(node.children, open, level + 1, node.id, out);
  }
  return out;
}

function findNode(items: TreeNode[], id: string): TreeNode | undefined {
  for (const n of items) {
    if (n.id === id) return n;
    const hit = n.children && findNode(n.children, id);
    if (hit) return hit;
  }
}

/** Controlled-or-not state, the Base UI way. */
function useControlled<T>(value: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState(initial);
  const current = value !== undefined ? value : inner;
  const set = useCallback(
    (v: T) => {
      if (value === undefined) setInner(v);
      onChange?.(v);
    },
    [value, onChange],
  );
  return [current, set] as const;
}

type Ctx = {
  uid: string;
  open: Set<string>;
  selected: string | null;
  tabbable: string | null;
  reduce: boolean;
  toggle: (id: string, source: Source) => void;
  choose: (id: string) => void;
  focus: (id: string) => void;
  /** The folders the user just opened, and how. Read by groups as they mount. */
  reveal: React.RefObject<{ ids: Set<string>; source: Source } | null>;
  mounted: React.RefObject<boolean>;
  plateFrom: React.RefObject<number | null>;
};
const TreeContext = createContext<Ctx | null>(null);
/** True while the surrounding group is mounting, so nested open groups ride along instead of animating again. */
const EnteringContext = createContext(false);

const domId = (uid: string, id: string) => `${uid}-${id.replace(/[^\w-]/g, "_")}`;

/**
 * A hierarchy of folders and items with the full WAI-ARIA treeview pattern.
 * Folders open with a drawn branch and a short cascade; items are chosen.
 */
export function Tree({
  items,
  expanded,
  defaultExpanded = [],
  onExpandedChange,
  selected: selectedProp,
  defaultSelected = null,
  onSelectedChange,
  className,
  onKeyDown,
  ...props
}: TreeProps) {
  const uid = useId().replace(/:/g, "");
  const reduce = !!useReducedMotion();
  const [openList, setOpenList] = useControlled(expanded, defaultExpanded, onExpandedChange);
  const [selected, setSelected] = useControlled<string | null>(
    selectedProp,
    defaultSelected,
    onSelectedChange as ((v: string | null) => void) | undefined,
  );
  const open = useMemo(() => new Set(openList), [openList]);
  const visible = useMemo(() => flatten(items, open), [items, open]);
  const [focused, setFocused] = useState<string | null>(null);
  const rootRef = useRef<HTMLUListElement>(null);
  const reveal = useRef<{ ids: Set<string>; source: Source } | null>(null);
  const mounted = useRef(false);
  const plateFrom = useRef<number | null>(null);

  useEffect(() => {
    mounted.current = true;
  }, []);
  // A reveal belongs to the commit that opened the folder; clear it after.
  useEffect(() => {
    reveal.current = null;
  }, [openList]);
  useEffect(() => {
    plateFrom.current = null;
  }, [selected]);

  const tabbable =
    (focused && visible.some((f) => f.node.id === focused) && focused) ||
    (selected && visible.some((f) => f.node.id === selected) && selected) ||
    visible[0]?.node.id ||
    null;

  const focus = useCallback(
    (id: string) => {
      setFocused(id);
      document.getElementById(domId(uid, id))?.focus();
    },
    [uid],
  );

  const setOpen = useCallback(
    (ids: string[], opened: string[], source: Source) => {
      if (opened.length) reveal.current = { ids: new Set(opened), source };
      setOpenList(ids);
    },
    [setOpenList],
  );

  const toggle = useCallback(
    (id: string, source: Source) => {
      if (open.has(id)) {
        // focus inside the closing folder comes back to the folder
        const li = document.getElementById(domId(uid, id));
        if (li && li !== document.activeElement && li.contains(document.activeElement)) focus(id);
        setOpen(
          openList.filter((x) => x !== id),
          [],
          source,
        );
      } else setOpen([...openList, id], [id], source);
    },
    [open, openList, setOpen, uid, focus],
  );

  const choose = useCallback(
    (id: string) => {
      if (id === selected) return;
      // where the plate is now, transform included, so a glide can start from mid-flight
      const plate = rootRef.current?.querySelector<HTMLElement>("[data-slot='moon-tree-plate']");
      plateFrom.current = plate ? plate.getBoundingClientRect().top : null;
      setSelected(id);
    },
    [selected, setSelected],
  );

  // typeahead
  const typed = useRef({ text: "", at: 0 });
  const handleKey = (e: React.KeyboardEvent<HTMLUListElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const at = visible.findIndex((f) => f.node.id === tabbable);
    const cur = visible[at];
    if (!cur) return;
    const node = cur.node;
    const go = (i: number) => {
      const f = visible[Math.max(0, Math.min(visible.length - 1, i))];
      if (f) focus(f.node.id);
    };
    switch (e.key) {
      case "ArrowDown":
        go(at + 1);
        break;
      case "ArrowUp":
        go(at - 1);
        break;
      case "Home":
        go(0);
        break;
      case "End":
        go(visible.length - 1);
        break;
      case "ArrowRight":
        if (isFolder(node) && !node.disabled) {
          if (!open.has(node.id)) toggle(node.id, "keyboard");
          else if (node.children?.length) focus(node.children[0]!.id);
        }
        break;
      case "ArrowLeft":
        if (isFolder(node) && open.has(node.id)) toggle(node.id, "keyboard");
        else if (cur.parent) focus(cur.parent);
        break;
      case "Enter":
      case " ":
        if (node.disabled) break;
        if (isFolder(node)) toggle(node.id, "keyboard");
        else choose(node.id);
        break;
      case "*": {
        const siblings = (cur.parent ? findNode(items, cur.parent)?.children : items) ?? [];
        const add = siblings.filter((s) => isFolder(s) && !s.disabled && !open.has(s.id)).map((s) => s.id);
        if (add.length) setOpen([...openList, ...add], add, "keyboard");
        break;
      }
      default: {
        if (e.key.length !== 1 || e.key === " ") return;
        const now = performance.now();
        const t = typed.current;
        t.text = now - t.at > 500 ? e.key.toLowerCase() : t.text + e.key.toLowerCase();
        t.at = now;
        // one repeated letter cycles through the matches; a word searches from here
        const cycling = t.text.length > 1 && [...t.text].every((c) => c === t.text[0]);
        const query = cycling ? t.text[0]! : t.text;
        const start = query.length === 1 ? at + 1 : at;
        for (let k = 0; k < visible.length; k++) {
          const f = visible[(start + k) % visible.length]!;
          if (textOf(f.node).startsWith(query)) {
            focus(f.node.id);
            break;
          }
        }
        break;
      }
    }
    e.preventDefault();
  };

  const ctx: Ctx = { uid, open, selected, tabbable, reduce, toggle, choose, focus, reveal, mounted, plateFrom };

  return (
    <TreeContext.Provider value={ctx}>
      <ul
        ref={rootRef}
        role="tree"
        data-slot="moon-tree"
        onKeyDown={handleKey}
        className={cn("moon-tree relative w-full text-sm", className)}
        {...props}
      >
        {items.map((node, i) => (
          <Item key={node.id} node={node} level={1} index={i} count={items.length} cascade={null} />
        ))}
      </ul>
    </TreeContext.Provider>
  );
}

type Cascade = { delay: number; source: Source } | null;

function Item({ node, level, index, count, cascade }: { node: TreeNode; level: number; index: number; count: number; cascade: Cascade }) {
  const ctx = useContext(TreeContext)!;
  const { uid, open, selected, tabbable, reduce } = ctx;
  const folder = isFolder(node);
  const expanded = folder && open.has(node.id);
  const chosen = !folder && selected === node.id;
  const last = index === count - 1;

  const enter = cascade && !reduce;
  const draw = enter && cascade.source === "pointer";
  const delay = cascade?.delay ?? 0;

  return (
    <motion.li
      id={domId(uid, node.id)}
      role="treeitem"
      aria-level={level}
      aria-setsize={count}
      aria-posinset={index + 1}
      aria-expanded={folder ? expanded : undefined}
      aria-selected={folder ? undefined : chosen}
      aria-disabled={node.disabled || undefined}
      tabIndex={tabbable === node.id ? 0 : -1}
      data-slot="moon-tree-item"
      data-folder={folder || undefined}
      data-last={last || undefined}
      onFocus={(e) => {
        if (e.target === e.currentTarget) ctx.focus(node.id);
      }}
      className="moon-tree-item relative outline-none"
      style={{ ["--level" as string]: level }}
      initial={cascade ? (reduce ? { opacity: 0 } : { opacity: 0, y: cascade.source === "pointer" ? -4 : 0 }) : false}
      animate={{ opacity: 1, y: 0 }}
      transition={reduce ? { duration: 0.12, ease: easeOut } : cascade?.source === "keyboard" ? { duration: 0.12, ease: easeOut } : { ...ROW_IN, delay }}
    >
      {level > 1 && (
        <>
          {/* the branch down from the parent, and this item's tick off it */}
          <motion.span
            aria-hidden
            className="moon-tree-rail"
            initial={draw ? { scaleY: 0 } : false}
            animate={{ scaleY: 1 }}
            transition={{ ...BRANCH_IN, delay: Math.max(0, delay - 0.02) }}
          />
          <motion.span
            aria-hidden
            className="moon-tree-tick"
            initial={draw ? { scaleX: 0 } : false}
            animate={{ scaleX: 1 }}
            transition={{ ...BRANCH_IN, delay: delay + 0.06 }}
          />
        </>
      )}
      <Row node={node} folder={folder} expanded={expanded} chosen={chosen} />
      {folder && (
        <AnimatePresence initial={false}>
          {expanded && <Group key="group" parent={node} level={level + 1} />}
        </AnimatePresence>
      )}
    </motion.li>
  );
}

function Row({ node, folder, expanded, chosen }: { node: TreeNode; folder: boolean; expanded: boolean; chosen: boolean }) {
  const ctx = useContext(TreeContext)!;
  return (
    <div
      data-slot="moon-tree-row"
      data-selected={chosen || undefined}
      onClick={() => {
        if (node.disabled) return;
        if (folder) ctx.toggle(node.id, "pointer");
        else ctx.choose(node.id);
      }}
      className={cn(
        "moon-tree-row relative flex cursor-default select-none items-center rounded-md pr-2.5",
        node.disabled && "opacity-45",
      )}
    >
      {chosen && <Plate />}
      <span aria-hidden className="moon-tree-chevron relative flex size-4 shrink-0 items-center justify-center" data-open={expanded || undefined}>
        {folder && (
          <svg viewBox="0 0 16 16" className="size-4 overflow-visible">
            <path d="M6.5 4.5 10 8l-3.5 3.5" />
          </svg>
        )}
      </span>
      <span
        className={cn(
          "moon-tree-label relative ml-1.5 min-w-0 flex-1 truncate",
          folder || chosen ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {node.label}
      </span>
      {node.meta != null && <span className="relative ml-3 shrink-0 text-xs text-muted-foreground tabular-nums">{node.meta}</span>}
    </div>
  );
}

/** The selection plate. On a new selection it glides in from where the old plate was. */
function Plate() {
  const ctx = useContext(TreeContext)!;
  const ref = useRef<HTMLSpanElement>(null);
  // read once at first render, so a Strict Mode re-run of the effect starts the same glide
  const [from] = useState(() => ctx.plateFrom.current);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || from == null || ctx.reduce) return;
    const dy = from - el.getBoundingClientRect().top;
    if (Math.abs(dy) < 1) return;
    const controls = animate(el, { y: [dy, 0] }, GLIDE);
    return () => controls.stop();
    // runs once, when this item becomes the selected one
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <span ref={ref} aria-hidden data-slot="moon-tree-plate" className="moon-tree-plate" />;
}

function Group({ parent, level }: { parent: TreeNode; level: number }) {
  const ctx = useContext(TreeContext)!;
  const parentEntering = useContext(EnteringContext);
  const present = useIsPresent();
  const ref = useRef<HTMLUListElement>(null);
  // Decide once, as the group mounts: did the user just open this folder, and how?
  const [source] = useState<Source | null>(() => {
    if (!ctx.mounted.current || parentEntering) return null;
    const r = ctx.reveal.current;
    if (r && r.ids.has(parent.id)) return r.source;
    return "pointer"; // opened from outside (controlled): treat as a pointer open
  });
  const [entering, setEntering] = useState(source !== null);
  useEffect(() => {
    if (entering) {
      const t = window.setTimeout(() => setEntering(false), 0);
      return () => window.clearTimeout(t);
    }
  }, [entering]);

  const children = parent.children ?? [];
  const animateIn = source !== null;
  const clip = (on: boolean) => {
    if (ref.current) ref.current.style.overflow = on ? "clip" : "";
  };

  return (
    <EnteringContext.Provider value={entering || parentEntering}>
      <motion.ul
        ref={ref}
        role="group"
        data-slot="moon-tree-group"
        inert={!present}
        className="moon-tree-group"
        initial={animateIn ? { height: 0, opacity: 1 } : false}
        animate={{ height: "auto", opacity: 1, transition: ctx.reduce ? { duration: 0 } : { ...(source === "keyboard" ? OPEN_KEYS : OPEN), opacity: { duration: 0.3, ease: easeQuiet } } }}
        exit={{
          height: 0,
          opacity: 0,
          transition: ctx.reduce ? { duration: 0.12, ease: easeOut, height: { duration: 0 } } : { ...CLOSE, opacity: { duration: 0.22, ease: easeQuiet } },
        }}
        onAnimationStart={() => clip(true)}
        onAnimationComplete={() => clip(false)}
      >
        {children.length === 0 ? (
          <li role="none" className="moon-tree-empty text-xs text-muted-foreground" style={{ ["--level" as string]: level }}>
            Empty
          </li>
        ) : (
          children.map((node, i) => (
            <Item
              key={node.id}
              node={node}
              level={level}
              index={i}
              count={children.length}
              cascade={animateIn ? { delay: CASCADE[Math.min(i, CASCADE.length - 1)]!, source: source! } : null}
            />
          ))
        )}
      </motion.ul>
    </EnteringContext.Provider>
  );
}
