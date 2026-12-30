"use client";

import { Pencil } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./inline-edit.css";

/*
 * Inline edit: a title you can write on.
 *
 * Adapted from Arc UI Inline Edit (MIT, uiarc.dev; licence at the foot of this file): the text turns into a
 * field with the same metrics in the same place, the caret lands where you
 * clicked, Enter saves, Escape rolls back, and the save shows its progress.
 * Rewritten for Proof with our tokens and Button.
 *
 * The title stays exactly where it is. Editing only adds a fine writing
 * rule under it, drawn out from the point you clicked (from the start edge
 * for the keyboard): there at once, at full length by 640 ms, and dried off in
 * 440 ms when you are done.
 * While a save is in flight the new text sits a little quieter and the
 * margin says "Saving…"; when it lands a pen tick is drawn once (360 ms)
 * and the note fades after a moment. A failed save restores the last saved
 * text and offers to try again.
 *
 * Leaving the field never commits by accident: by default a changed draft
 * is dropped on blur (`blurBehavior="save"` changes that).
 */

type Phase = "idle" | "saving" | "saved" | "failed";

/** “Saved” is held 1.8 s and then dries off over --moon-tempo-leave (440 ms) before it is taken away. */
const SAVED_MS = 1800 + 440;

type CaretDocument = Document & {
  caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
  caretRangeFromPoint?: (x: number, y: number) => Range | null;
};

export type InlineEditProps = {
  /** The saved value, when you control it. */
  value?: string;
  /** The starting value, when the component keeps it. */
  defaultValue?: string;
  /** Persists the new value. Return a promise to show "Saving…"; reject it to roll back. */
  onSave?: (next: string) => void | Promise<unknown>;
  /** Accessible name, such as "Project name". */
  label: string;
  /** Shown, quieter, when the value is empty. */
  placeholder?: string;
  /** Returns a message when the draft can't be saved. Empty drafts are refused unless `allowEmpty`. */
  validate?: (next: string) => string | null | undefined;
  allowEmpty?: boolean;
  /** Show explicit Save and Cancel buttons while editing. */
  confirm?: boolean;
  /** What leaving the field does to a changed draft. Default "cancel", so nothing is committed by accident. */
  blurBehavior?: "cancel" | "save";
  /** The element that holds the text, so a title can stay a heading. */
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span";
  disabled?: boolean;
  className?: string;
  /** Classes for the text line (type size, weight). The field inherits them. */
  textClassName?: string;
};

/**
 * Text that turns into a field in place. Enter saves, Escape cancels and
 * returns focus. Shows saving and saved states.
 */
export function InlineEdit({
  value,
  defaultValue = "",
  onSave,
  label,
  placeholder = "Untitled",
  validate,
  allowEmpty = false,
  confirm = false,
  blurBehavior = "cancel",
  as: Tag = "span",
  disabled = false,
  className,
  textClassName,
}: InlineEditProps) {
  const ids = useId();
  const hintId = `${ids}-hint`;
  const noteId = `${ids}-note`;
  const [own, setOwn] = useState(defaultValue);
  const saved = value ?? own;
  // what the line shows: the saved value, or a new one while its save is in flight
  const [optimistic, setOptimistic] = useState<string | null>(null);
  const shown = optimistic ?? saved;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(shown);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [origin, setOrigin] = useState("0%");

  const root = useRef<HTMLDivElement>(null);
  const display = useRef<HTMLButtonElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const cell = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const selection = useRef<number | "all" | null>(null);
  const focusBack = useRef(false);
  const run = useRef(0);
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // focus follows the mode: into the field with the caret where you clicked, back to the text after Enter or Escape
  useLayoutEffect(() => {
    if (editing && input.current && selection.current !== null) {
      const at = selection.current;
      selection.current = null;
      input.current.focus({ preventScroll: true });
      if (at === "all") input.current.select();
      else input.current.setSelectionRange(at, at);
    }
    if (!editing && focusBack.current) {
      focusBack.current = false;
      display.current?.focus({ preventScroll: true });
    }
  }, [editing]);

  const saving = phase === "saving";

  function start(at: number | "all", from = shown) {
    if (disabled || saving || editing) return;
    window.clearTimeout(timer.current);
    setDraft(from);
    setError(null);
    setFailed(null);
    setPhase("idle");
    selection.current = at;
    setEditing(true);
  }

  /** The character offset under the pointer, the way a text field would place the caret. */
  function caretAt(x: number, y: number) {
    const node = text.current?.firstChild;
    if (!node || !shown) return shown.length;
    const doc = document as CaretDocument;
    const pos = doc.caretPositionFromPoint?.(x, y);
    if (pos) return pos.offsetNode === node ? Math.min(pos.offset, shown.length) : shown.length;
    const range = doc.caretRangeFromPoint?.(x, y);
    return range && range.startContainer === node ? Math.min(range.startOffset, shown.length) : shown.length;
  }

  function onDisplayPointerDown(e: React.PointerEvent<HTMLButtonElement>) {
    const r = cell.current?.getBoundingClientRect();
    if (r) setOrigin(`${Math.round(e.clientX - r.left)}px`);
  }

  function onDisplayClick(e: React.MouseEvent<HTMLButtonElement>) {
    // a keyboard press selects everything, ready to retype; a click puts the caret where it landed
    if (e.detail === 0) {
      setOrigin(getComputedStyle(e.currentTarget).direction === "rtl" ? "100%" : "0%");
      start("all");
    } else start(caretAt(e.clientX, e.clientY));
  }

  function commit(source: "key" | "button" | "blur") {
    const next = draft.replace(/\s+/g, " ").trim();
    const problem = (!allowEmpty && !next ? `${label} can’t be empty.` : null) || validate?.(next) || null;
    if (problem) {
      if (source === "blur") return cancel(source);
      setError(problem);
      input.current?.focus();
      return;
    }
    if (source !== "blur") focusBack.current = true;
    setEditing(false);
    setError(null);
    if (next === shown) return;

    const previous = saved;
    const mine = ++run.current;
    const result = onSave?.(next);
    if (!(result instanceof Promise)) {
      if (value === undefined) setOwn(next);
      setOptimistic(null);
      landed();
      return;
    }
    setOptimistic(next);
    setPhase("saving");
    setAnnounce(`Saving ${label.toLowerCase()}…`);
    result.then(
      () => {
        if (mine !== run.current) return;
        if (value === undefined) setOwn(next);
        setOptimistic(null);
        landed();
      },
      () => {
        if (mine !== run.current) return;
        setOptimistic(null);
        if (value === undefined) setOwn(previous);
        setFailed(next);
        setPhase("failed");
        setAnnounce(`Couldn’t save. ${label} is back to “${previous || placeholder}”.`);
      },
    );
  }

  function landed() {
    setPhase("saved");
    setAnnounce(`${label} saved.`);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPhase((p) => (p === "saved" ? "idle" : p)), SAVED_MS);
  }

  function cancel(source: "key" | "button" | "blur") {
    const changed = draft.replace(/\s+/g, " ").trim() !== shown;
    if (source !== "blur") focusBack.current = true;
    setEditing(false);
    setError(null);
    setAnnounce(changed ? (source === "blur" ? `Edit to ${label.toLowerCase()} discarded.` : "Edit cancelled.") : "");
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cancel("key");
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      commit("key");
    }
  }

  function onBlur(e: React.FocusEvent<HTMLDivElement>) {
    if (!editing) return;
    const to = e.relatedTarget as Node | null;
    if (to && root.current?.contains(to)) return;
    // switching windows or tabs keeps the draft open
    if (!to && !document.hasFocus()) return;
    if (blurBehavior === "save") commit("blur");
    else cancel("blur");
  }

  const empty = !shown;
  const note =
    phase === "saving" ? (
      <span key="saving" className="moon-ie-note">
        Saving…
      </span>
    ) : phase === "saved" ? (
      <span key="saved" className="moon-ie-note moon-ie-saved">
        <svg viewBox="0 0 16 16" aria-hidden className="moon-ie-tick size-3.5">
          <path d="M3 8.6 6.4 12 13 4.5" pathLength={1} />
        </svg>
        Saved
      </span>
    ) : phase === "failed" ? (
      <span key="failed" className="moon-ie-note text-(--moon-destructive-text)">
        Not saved.
        <button type="button" className="moon-ie-retry moon-target" onClick={() => failed !== null && start(failed.length, failed)}>
          Try again
        </button>
      </span>
    ) : null;

  return (
    <div
      ref={root}
      data-slot="moon-inline-edit"
      data-editing={editing ? "" : undefined}
      data-phase={phase}
      data-invalid={error ? "" : undefined}
      className={cn("moon-ie-root", className)}
      onBlur={onBlur}
    >
      <Tag className={cn("moon-ie-line", textClassName)}>
        <span ref={cell} data-slot="moon-inline-edit-cell" data-on={editing ? "" : undefined} className="moon-ie-cell" style={{ "--rule-origin": origin } as React.CSSProperties}>
          {editing ? (
            <span className="moon-ie-field">
              <input
                ref={input}
                data-slot="moon-inline-edit-input"
                className="moon-ie-input"
                value={draft}
                aria-label={label}
                aria-invalid={error ? true : undefined}
                aria-describedby={`${hintId}${error ? ` ${noteId}` : ""}`}
                placeholder={placeholder}
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="done"
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={onKeyDown}
              />
            </span>
          ) : (
            <>
              <button
                ref={display}
                type="button"
                data-slot="moon-inline-edit-display"
                className="moon-ie-display"
                aria-label={`${label}: ${shown || placeholder}. Edit`}
                aria-disabled={disabled || saving || undefined}
                onPointerDown={onDisplayPointerDown}
                onClick={onDisplayClick}
              >
                <span ref={text} className={cn("moon-ie-text", empty && "moon-ie-placeholder")}>
                  {shown || placeholder}
                </span>
              </button>
              <span className="moon-ie-aside" aria-hidden={note ? undefined : true}>
                {note ?? <Pencil className="moon-ie-pencil" strokeWidth={1.75} />}
              </span>
            </>
          )}
          <span aria-hidden data-slot="moon-inline-edit-rule" className="moon-ie-rule" />
        </span>
        {editing && error && (
          <span id={noteId} className="moon-ie-note moon-ie-error">
            {error}
          </span>
        )}
        {editing && confirm && (
          <span className="moon-ie-actions">
            <Button size="sm" onPointerDown={(e) => e.preventDefault()} onClick={() => commit("button")}>
              Save
            </Button>
            <Button size="sm" variant="ghost" onPointerDown={(e) => e.preventDefault()} onClick={() => cancel("button")}>
              Cancel
            </Button>
          </span>
        )}
      </Tag>
      <span id={hintId} className="sr-only">
        {blurBehavior === "save" ? "Enter saves, Escape cancels. Leaving the field saves." : "Enter saves, Escape cancels."}
      </span>
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>
    </div>
  );
}

/*
 * Parts of this file are adapted from Arc UI (https://uiarc.dev), under this licence:
 *
 * MIT License
 *
 * Copyright (c) 2026 Elia Kuratli
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
