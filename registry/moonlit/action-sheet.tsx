"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Lock, Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./action-sheet.css";

/*
 * Action sheet: it shows what would happen, before you do it.
 *
 * At the top is the thing itself. Point at an action, or put a finger on one
 * and slide, and the thing shows what that would do to it, with a line that
 * says who it touches and whether it can be taken back. Let go on the one you
 * want. Slide off the list and nothing has happened.
 */

export type SheetAction = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** What it will do, said before it is done: “Three people will see it”. */
  says?: string;
  /** How long it can be taken back for: “for 30 days”. False if it can’t be. */
  undo?: string | false;
  tone?: "danger";
  disabled?: boolean;
  onSelect?: () => void;
};

export type ActionSheetProps = {
  /** The name of the thing: “Moonrise.png”. */
  title: string;
  /** What can be seen of it. It is given the action being pointed at, or null, so that it can show what would happen. */
  subject?: (action: SheetAction | null) => React.ReactNode;
  /** Said when nothing is pointed at: “4.1 MB, taken on Tuesday”. */
  about?: string;
  actions: SheetAction[];
  onSelect?: (id: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  cancelLabel?: string;
  /** The button that opens it, such as `<Button>More</Button>`. */
  trigger?: React.ReactElement;
  /** Keeps it inside this element, which needs `position: relative`. */
  container?: HTMLElement | null;
  className?: string;
};

export function ActionSheet({ title, subject, about, actions, onSelect, open: openProp, defaultOpen = false, onOpenChange, cancelLabel = "Cancel", trigger, container, className }: ActionSheetProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const [at, setAt] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
    if (!next) setAt(null);
  };
  const now = actions.find((a) => a.id === at && !a.disabled) ?? null;
  const run = (a: SheetAction | null) => {
    if (!a || a.disabled) return;
    change(false);
    a.onSelect?.();
    onSelect?.(a.id);
  };

  /** The action under this point, if there is one. */
  const under = (x: number, y: number) => {
    for (const el of list.current?.querySelectorAll<HTMLElement>("[data-action]") ?? []) {
      const b = el.getBoundingClientRect();
      if (x > b.left && x < b.right && y > b.top && y < b.bottom) return actions.find((a) => a.id === el.dataset.action && !a.disabled) ?? null;
    }
    return null;
  };
  /** A finger that slides chooses by where it lifts, not by where it came down. */
  const slide = useRef<{ id: number; y: number; moved: boolean } | null>(null);
  const skip = useRef(false);
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const still = (e: TouchEvent) => slide.current && e.preventDefault();
    el.addEventListener("touchmove", still, { passive: false });
    return () => el.removeEventListener("touchmove", still);
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={change}>
      {trigger && <Dialog.Trigger render={trigger} />}
      <Dialog.Portal container={container ?? undefined}>
        <Dialog.Backdrop data-inside={container ? "" : undefined} className="moon-act-shade" />
        <Dialog.Popup
          ref={popup}
          data-slot="moon-act"
          data-inside={container ? "" : undefined}
          // nothing is marked until somebody points at it
          initialFocus={popup}
          className={cn("moon-act", className)}
          onKeyDown={(e) => {
            const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
            if (!by && e.key !== "Home" && e.key !== "End") return;
            e.preventDefault();
            const all = [...(list.current?.querySelectorAll<HTMLElement>("[data-action]:not([disabled])") ?? [])];
            const i = all.indexOf(document.activeElement as HTMLElement);
            all[by ? (i + by + all.length) % all.length : e.key === "Home" ? 0 : all.length - 1]?.focus();
          }}
        >
          <div className="moon-act-card">
            <div className="moon-act-top" data-tone={now?.tone}>
              {subject && (
                <div aria-hidden data-act={now?.id} className="moon-act-subject">
                  {subject(now)}
                </div>
              )}
              <Dialog.Title className="moon-act-title">{title}</Dialog.Title>
              {/* both lines keep their place, so nothing moves as the finger does */}
              <Dialog.Description render={<div />} aria-live="polite" className="moon-act-says">
                <span key={now?.id ?? ""}>{now ? now.says : about}</span>
                {now && now.undo !== undefined && (
                  <span className="moon-act-undo" data-can={now.undo ? "" : undefined}>
                    {now.undo ? <Undo2 aria-hidden /> : <Lock aria-hidden />}
                    {now.undo ? `Can be undone ${now.undo}` : "Can’t be undone"}
                  </span>
                )}
              </Dialog.Description>
            </div>
            <ul
              ref={list}
              className="moon-act-list"
              onPointerLeave={(e) => e.pointerType !== "touch" && setAt(null)}
              onPointerDown={(e) => {
                if (e.pointerType !== "touch") return;
                slide.current = { id: e.pointerId, y: e.clientY, moved: false };
                setAt(under(e.clientX, e.clientY)?.id ?? null);
              }}
              onPointerMove={(e) => {
                const s = slide.current;
                if (!s || s.id !== e.pointerId) return;
                if (Math.abs(e.clientY - s.y) > 8) s.moved = true;
                setAt(under(e.clientX, e.clientY)?.id ?? null);
              }}
              onPointerUp={(e) => {
                const s = slide.current;
                slide.current = null;
                if (!s?.moved) return;
                // the click that follows belongs to the row it came down on
                skip.current = true;
                window.setTimeout(() => (skip.current = false), 60);
                const a = under(e.clientX, e.clientY);
                if (a) run(a);
                else setAt(null);
              }}
              onPointerCancel={() => {
                slide.current = null;
                setAt(null);
              }}
            >
              {actions.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    data-action={a.id}
                    data-tone={a.tone}
                    data-at={now?.id === a.id ? "" : undefined}
                    disabled={a.disabled}
                    className="moon-act-row"
                    onPointerEnter={(e) => e.pointerType !== "touch" && setAt(a.id)}
                    onFocus={(e) => e.currentTarget.matches(":focus-visible") && setAt(a.id)}
                    onClick={() => !skip.current && run(a)}
                  >
                    {a.icon}
                    {a.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <Dialog.Close className="moon-act-cancel" onFocus={() => setAt(null)}>
            {cancelLabel}
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
