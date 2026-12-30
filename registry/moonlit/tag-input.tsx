"use client";

import { X } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion, useIsPresent, useReducedMotion, type Transition } from "motion/react";
import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./field.css";
import "./tag-input.css";

/*
 * Typed text becomes a tag.
 *
 * On Enter or comma the words you typed stay exactly where they are and a
 * slip condenses around them on a spring, while the caret moves on. A tag
 * that is removed shrinks away and its neighbours close the gap. Nothing
 * commits during IME composition. Backspace in an empty field selects the
 * last tag first; a second Backspace removes it.
 */

const easeQuiet = [0.2, 0.8, 0.12, 1] as const; // --moon-ease-quiet
const settle: Transition = { type: "spring", bounce: 0.08, visualDuration: 0.42 };
const close: Transition = { type: "spring", bounce: 0, visualDuration: 0.4 };
/** The caret is for typing: it gets to its new place well before the slip has settled. */
const caret: Transition = { type: "spring", bounce: 0, visualDuration: 0.24 };

export type TagInputProps = {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (tags: string[]) => void;
  /** Controlled text in the field, before it becomes a tag. */
  inputValue?: string;
  onInputValueChange?: (text: string) => void;
  /** Offered below the field as you type. */
  suggestions?: string[];
  /** Most tags allowed. */
  max?: number;
  /** Return a sentence to refuse a tag, or null to accept it. */
  validate?: (tag: string, tags: string[]) => string | null;
  placeholder?: string;
  disabled?: boolean;
  /** Names the field and the list of tags. */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  id?: string;
  /** Submits the tags as one comma-separated value. */
  name?: string;
  className?: string;
};

type Commit = { tag: string; dx: number; scale: number; order: number };

/**
 * A field that turns typed words into removable tags. Enter or comma
 * commits; paste splits on commas and new lines; duplicates are refused
 * with a nudge. Tags are reachable with Backspace and the arrow keys, and
 * each remove button is labelled with its tag.
 */
export function TagInput({
  value,
  defaultValue,
  onValueChange,
  inputValue,
  onInputValueChange,
  suggestions,
  max,
  validate,
  placeholder = "Add a tag",
  disabled,
  "aria-label": ariaLabel = "Tags",
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  id,
  name,
  className,
}: TagInputProps) {
  const reduced = !!useReducedMotion();
  const [own, setOwn] = useState<string[]>(defaultValue ?? []);
  const tags = value ?? own;
  const [ownText, setOwnText] = useState("");
  const text = inputValue ?? ownText;
  const [said, setSaid] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const via = useRef<"pointer" | "keyboard">("keyboard");
  const input = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const chips = useRef(new Map<string, HTMLLIElement>());
  const fresh = useRef(new Map<string, Commit>());
  const listId = useId();
  const hintId = useId();
  const errId = useId();

  const setText = (t: string) => {
    if (inputValue === undefined) setOwnText(t);
    onInputValueChange?.(t);
  };
  const setTags = (next: string[]) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const announce = useCallback((t: string) => setSaid((p) => (p === t ? `${t} ` : t)), []);

  const lower = new Set(tags.map((t) => t.toLowerCase()));
  const matches =
    suggestions && text.trim()
      ? suggestions.filter((s) => s.toLowerCase().includes(text.trim().toLowerCase()) && !lower.has(s.toLowerCase())).slice(0, 6)
      : [];
  const showList = open && matches.length > 0 && !disabled;

  /** Where the typed text sits now, so the new slip can form around it. */
  const measureFrom = (): Pick<Commit, "dx" | "scale"> => {
    const el = input.current;
    if (!el) return { dx: 0, scale: 1 };
    const cs = getComputedStyle(el);
    return { dx: parseFloat(cs.paddingLeft) - 8, scale: parseFloat(cs.fontSize) / 13 };
  };

  const nudge = (tag: string) => {
    const el = chips.current.get(tag.toLowerCase());
    if (!el || reduced) return;
    const swing = "cubic-bezier(0.77, 0, 0.175, 1)"; // --moon-ease-in-out, per swing
    el.animate(
      [{ translate: "0 0", easing: swing }, { translate: "-3px 0", easing: swing }, { translate: "2px 0", easing: swing }, { translate: "0 0" }],
      { duration: 360, easing: "linear" },
    );
  };

  /** Adds each word it can; reports the first it can't. Returns true if anything was added. */
  const add = (words: string[]) => {
    const next = [...tags];
    const seen = new Set(lower);
    const added: string[] = [];
    let refusal: string | null = null;
    const from = measureFrom();
    for (const raw of words) {
      const tag = raw.trim().replace(/\s+/g, " ");
      if (!tag) continue;
      if (seen.has(tag.toLowerCase())) {
        nudge(tags.find((t) => t.toLowerCase() === tag.toLowerCase()) ?? tag);
        refusal ??= `${tag} is already added.`;
        continue;
      }
      if (max && next.length >= max) {
        refusal ??= `You can add up to ${max} tags.`;
        break;
      }
      const problem = validate?.(tag, next) ?? null;
      if (problem) {
        refusal ??= problem;
        continue;
      }
      next.push(tag);
      seen.add(tag.toLowerCase());
      fresh.current.set(tag, { tag, ...from, order: added.length });
      added.push(tag);
    }
    if (added.length) setTags(next);
    setError(refusal);
    const parts = [];
    if (added.length) parts.push(`Added ${added.join(", ")}. ${next.length} ${next.length === 1 ? "tag" : "tags"}.`);
    if (refusal) parts.push(refusal);
    if (parts.length) announce(parts.join(" "));
    return added.length > 0;
  };

  const commitText = () => {
    if (!text.trim()) return false;
    // a refused word stays in the field so it can be fixed
    const done = add([text]);
    if (done) setText("");
    setActive(-1);
    return done;
  };

  const remove = (tag: string, focusAfter: "prev" | "next" | "input") => {
    const at = tags.indexOf(tag);
    if (at < 0) return;
    const next = tags.filter((t) => t !== tag);
    setTags(next);
    setError(null);
    announce(`Removed ${tag}. ${next.length} ${next.length === 1 ? "tag" : "tags"}.`);
    const target = focusAfter === "prev" ? next[at - 1] : focusAfter === "next" ? next[at] : undefined;
    // focus moves at once, so fast repeated keys land on the next tag, not the leaving one
    const btn = target ? chips.current.get(target.toLowerCase())?.querySelector<HTMLButtonElement>("[data-slot=moon-tag-remove]") : null;
    (btn ?? input.current)?.focus();
  };

  const focusChip = (i: number) => {
    const tag = tags[i];
    if (tag === undefined) return input.current?.focus();
    chips.current.get(tag.toLowerCase())?.querySelector<HTMLButtonElement>("[data-slot=moon-tag-remove]")?.focus();
  };

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // never commit while an IME is composing: Enter there confirms the characters
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    via.current = "keyboard";
    const el = e.currentTarget;
    if (e.key === "Enter") {
      if (showList && active >= 0) {
        e.preventDefault();
        if (add([matches[active]])) setText("");
        setActive(-1);
      } else if (text.trim()) {
        e.preventDefault();
        commitText();
      }
    } else if (e.key === ",") {
      e.preventDefault();
      commitText();
    } else if (e.key === "Backspace" && el.selectionStart === 0 && el.selectionEnd === 0 && tags.length) {
      // first Backspace selects the last tag; the next one removes it
      e.preventDefault();
      focusChip(tags.length - 1);
    } else if (e.key === "ArrowLeft" && el.selectionStart === 0 && el.selectionEnd === 0 && tags.length) {
      e.preventDefault();
      focusChip(tags.length - 1);
    } else if (e.key === "ArrowDown" && matches.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % matches.length);
    } else if (e.key === "ArrowUp" && matches.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a <= 0 ? matches.length - 1 : a - 1));
    } else if (e.key === "Escape" && showList) {
      e.preventDefault();
      setOpen(false);
      setActive(-1);
    }
  };

  const onChipKey = (e: React.KeyboardEvent<HTMLButtonElement>, i: number) => {
    const tag = tags[i];
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const fwd = rtl ? "ArrowLeft" : "ArrowRight";
    if (e.key === "Backspace") {
      e.preventDefault();
      remove(tag, i > 0 ? "prev" : tags.length > 1 ? "next" : "input");
    } else if (e.key === "Delete") {
      e.preventDefault();
      remove(tag, i < tags.length - 1 ? "next" : "input");
    } else if (e.key === back) {
      e.preventDefault();
      if (i > 0) focusChip(i - 1);
    } else if (e.key === fwd || e.key === "Escape") {
      e.preventDefault();
      focusChip(e.key === "Escape" ? tags.length : i + 1);
    } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
      // typing on a tag goes back to the field, keystroke included
      input.current?.focus();
    }
  };

  // a tag that arrives from outside (controlled value) but matches the text
  // that was just in the field condenses from it too
  const before = useRef({ tags, text });
  for (const tag of tags) {
    const was = before.current;
    if (!fresh.current.has(tag) && !was.tags.includes(tag) && was.text.trim().toLowerCase() === tag.toLowerCase())
      fresh.current.set(tag, { tag, ...measureFrom(), order: 0 });
  }

  // a commit's measurements are used once, by the chip's first render
  useLayoutEffect(() => {
    fresh.current.clear();
    before.current = { tags, text };
  });

  const optionId = (i: number) => `${listId}-${i}`;

  return (
    <div data-slot="moon-tag-input" className={cn("relative w-full min-w-0", className)}>
      <div
        ref={field}
        className="moon-proof-field moon-tag-field"
        data-disabled={disabled ? "" : undefined}
        onPointerDown={(e) => {
          via.current = "pointer";
          if (e.target === e.currentTarget) {
            e.preventDefault();
            input.current?.focus();
          }
        }}
      >
        <LayoutGroup>
          <ul aria-label={ariaLabel} aria-labelledby={labelledBy} className="contents">
            <AnimatePresence initial={false} mode="popLayout">
              {tags.map((tag, i) => (
                <Chip
                  key={tag.toLowerCase()}
                  tag={tag}
                  commit={fresh.current.get(tag)}
                  reduced={reduced}
                  disabled={disabled}
                  register={(el) => {
                    if (el) chips.current.set(tag.toLowerCase(), el);
                    else chips.current.delete(tag.toLowerCase());
                  }}
                  onRemove={() => {
                    via.current = "pointer";
                    remove(tag, "input");
                  }}
                  onKeyDown={(e) => onChipKey(e, i)}
                />
              ))}
            </AnimatePresence>
          </ul>
          <motion.input
            layout={reduced ? false : "position"}
            transition={{ layout: caret }}
            ref={input}
            id={id}
            type="text"
            role={suggestions ? "combobox" : undefined}
            aria-autocomplete={suggestions ? "list" : undefined}
            aria-expanded={suggestions ? showList : undefined}
            aria-controls={showList ? listId : undefined}
            aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
            aria-label={labelledBy ? undefined : `Add to ${ariaLabel.toLowerCase()}`}
            aria-labelledby={labelledBy}
            aria-describedby={[describedBy, hintId, error ? errId : null].filter(Boolean).join(" ")}
            aria-invalid={error ? true : undefined}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="enter"
            disabled={disabled}
            placeholder={tags.length ? "" : placeholder}
            value={text}
            onChange={(e) => {
              const v = e.target.value;
              setError(null);
              setOpen(true);
              setActive(-1);
              // a comma from a soft keyboard (no usable keydown) still commits, outside composition
              if (v.includes(",") && !(e.nativeEvent as InputEvent).isComposing) {
                const parts = v.split(",");
                const rest = parts.pop() ?? "";
                add(parts);
                setText(rest.trimStart());
              } else setText(v);
            }}
            onKeyDown={onInputKey}
            onPaste={(e) => {
              const t = e.clipboardData.getData("text");
              if (/[,\n]/.test(t)) {
                e.preventDefault();
                add(t.split(/[,\n]/));
              }
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => {
              setOpen(false);
              setActive(-1);
            }}
            className="moon-tag-entry"
          />
        </LayoutGroup>
        <span aria-hidden data-slot="moon-input-rule" />
      </div>

      <AnimatePresence>
        {showList && (
          <motion.ul
            id={listId}
            role="listbox"
            aria-label="Suggestions"
            data-slot="moon-tag-suggestions"
            className="moon-tag-list"
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -2 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: reduced ? 0.1 : 0.34, ease: easeQuiet } }}
            exit={{ opacity: 0, scale: reduced ? 1 : 0.985, transition: { duration: reduced ? 0.1 : 0.22, ease: easeQuiet } }}
            onPointerDown={(e) => e.preventDefault()}
          >
            {matches.map((s, i) => (
              <li
                key={s}
                id={optionId(i)}
                role="option"
                aria-selected={i === active}
                className="moon-tag-option"
                onPointerMove={() => {
                  via.current = "pointer";
                  if (active !== i) setActive(i);
                }}
                onClick={() => {
                  if (add([s])) setText("");
                  setActive(-1);
                  input.current?.focus();
                }}
              >
                {i === active && (
                  <motion.span
                    layoutId={`${listId}-hl`}
                    aria-hidden
                    data-slot="moon-tag-option-highlight"
                    transition={reduced || via.current === "keyboard" ? { duration: 0 } : { duration: 0.36, ease: easeQuiet }}
                  />
                )}
                <span className="relative">{s}</span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      <p id={errId} aria-live="off" className={cn("moon-proof-note mt-1.5 text-[13px]/[18px] font-medium text-(--moon-destructive-text)", !error && "hidden")}>
        {error}
      </p>
      <span id={hintId} className="sr-only">
        Press Enter or comma to add. Backspace selects the last tag; press it again to remove.
      </span>
      <span aria-live="polite" aria-atomic className="sr-only">
        {said}
      </span>
      {name && <input type="hidden" name={name} value={tags.join(",")} />}
    </div>
  );
}

function Chip({
  tag,
  commit,
  reduced,
  disabled,
  register,
  onRemove,
  onKeyDown,
}: {
  tag: string;
  commit?: Commit;
  reduced: boolean;
  disabled?: boolean;
  register: (el: HTMLLIElement | null) => void;
  onRemove: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>) => void;
}) {
  const present = useIsPresent();
  // only the first render knows where the typed text was
  const [from] = useState(commit);
  const delay = from ? Math.min(from.order, 5) * 0.03 : 0;
  const condense = !reduced && from;

  return (
    <motion.li
      ref={register}
      layout={reduced ? false : "position"}
      data-slot="moon-tag"
      data-leaving={present ? undefined : ""}
      className="moon-tag-chip"
      initial={reduced ? { opacity: 0 } : from ? { opacity: 1 } : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" }, transition: reduced ? { duration: 0.12 } : settle }}
      // shrinks away, and never springs on the way out
      exit={reduced ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, scale: 0.9, filter: "blur(2px)", transition: { duration: 0.24, ease: easeQuiet } }}
      transition={{ layout: close }}
    >
      {/* the slip forms around the words: from a touch larger and clear, to its size and ink */}
      <motion.span
        aria-hidden
        data-slot="moon-tag-slip"
        initial={condense ? { opacity: 0, scaleX: 1.08, scaleY: 1.25 } : false}
        animate={{ opacity: 1, scaleX: 1, scaleY: 1 }}
        transition={{ ...settle, delay, opacity: { duration: 0.32, ease: easeQuiet, delay } }}
      />
      <motion.span
        data-slot="moon-tag-label"
        className="relative truncate"
        style={{ originX: 0 }}
        initial={condense ? { x: from.dx, scale: from.scale } : false}
        animate={{ x: 0, scale: 1 }}
        transition={{ ...settle, delay }}
      >
        {tag}
      </motion.span>
      <motion.span
        className="relative flex"
        initial={condense ? { opacity: 0, scale: 0.6 } : false}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ ...settle, delay: delay + 0.08, opacity: { duration: 0.36, ease: easeQuiet, delay: delay + 0.08 } }}
      >
        <button
          type="button"
          data-slot="moon-tag-remove"
          aria-label={`Remove ${tag}`}
          tabIndex={-1}
          disabled={disabled}
          className="moon-tag-remove moon-target"
          onClick={onRemove}
          onKeyDown={onKeyDown}
        >
          <X aria-hidden className="size-3" strokeWidth={2} />
        </button>
      </motion.span>
    </motion.li>
  );
}
