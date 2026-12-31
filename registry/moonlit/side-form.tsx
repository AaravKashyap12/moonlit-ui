"use client";

import { Dialog } from "@base-ui/react/dialog";
import { PencilLine, Undo2, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import "./moonlit.css";
import "./side-form.css";

/*
 * Side form: it never asks whether to throw your changes away.
 *
 * Leave a form half done and most either lose it or stop you with a question.
 * This one folds to a tab at the edge of the page that says whose it is and how
 * many things you have changed, and waits. The page beside it stays in use the
 * whole time, because what you need for a form is usually on it. And each field
 * you change says what it was, with a way to put that back.
 */

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type Change = { name: string; was: string };
const isBox = (c: Control): c is HTMLInputElement => c instanceof HTMLInputElement && (c.type === "checkbox" || c.type === "radio");
/** What a field held to begin with, in words. */
const was = (c: Control) => (c instanceof HTMLSelectElement ? ([...c.options].find((o) => o.defaultSelected) ?? c.options[0])?.text ?? "" : isBox(c) ? (c.defaultChecked ? "On" : "Off") : c.defaultValue);
const changed = (c: Control) => (c instanceof HTMLSelectElement ? c.selectedIndex !== Math.max(0, [...c.options].findIndex((o) => o.defaultSelected)) : isBox(c) ? c.checked !== c.defaultChecked : c.value !== c.defaultValue);
function putBack(c: Control) {
  // by the browser's own setter, so that React hears of it too
  if (c instanceof HTMLSelectElement) c.selectedIndex = Math.max(0, [...c.options].findIndex((o) => o.defaultSelected));
  else if (isBox(c)) return c.checked !== c.defaultChecked && c.click();
  else Object.getOwnPropertyDescriptor(Object.getPrototypeOf(c), "value")!.set!.call(c, c.defaultValue);
  c.dispatchEvent(new Event("input", { bubbles: true }));
  c.dispatchEvent(new Event("change", { bubbles: true }));
}
/** What is in the form now is what it begins with from here on. */
function settle(c: Control) {
  if (c instanceof HTMLSelectElement) for (const o of c.options) o.defaultSelected = o.selected;
  else if (isBox(c)) c.defaultChecked = c.checked;
  else c.defaultValue = c.value;
}

const FormContext = createContext<{ changes: Change[]; back: (name: string) => void } | null>(null);

export type SideFormProps = {
  /** Whose or what it is: “Two pears”. It stands on the tab as well. */
  title: string;
  /** The fields: SideField, or any inputs with a name and a default value. */
  children: React.ReactNode;
  /** Keep it. Throw if it fails: the form stays and says so. */
  onSave: (values: FormData, changed: string[]) => void | Promise<void>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The button that opens it. */
  trigger?: React.ReactElement;
  /** Keeps it inside this element, which needs `position: relative`. */
  container?: HTMLElement | null;
  className?: string;
};

export function SideForm({ title, children, onSave, open: openProp, defaultOpen = false, onOpenChange, trigger, container, className }: SideFormProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const [changes, setChanges] = useState<Change[]>([]);
  const [phase, setPhase] = useState<"rest" | "busy" | "failed">("rest");
  const form = useRef<HTMLFormElement>(null);
  const tab = useRef<HTMLButtonElement>(null);
  const keep = useKeepFocus<HTMLFormElement>(undefined, form);
  const shut = useCallback(
    (next: boolean) => {
      setOwn(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  const controls = () => [...(form.current?.elements ?? [])].filter((c): c is Control => c.matches("input[name], textarea[name], select[name]"));
  const look = useCallback(() => {
    const next = controls().filter(changed).map((c) => ({ name: c.name, was: was(c) }));
    setChanges((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, []);
  const back = useCallback(
    (name: string) => {
      controls().filter((c) => c.name === name && changed(c)).forEach(putBack);
      look();
    },
    [look],
  );
  const value = useMemo(() => ({ changes, back }), [changes, back]);
  const many = new Set(changes.map((c) => c.name)).size;

  const save = async () => {
    if (!form.current || phase === "busy") return;
    try {
      const wait = onSave(new FormData(form.current), [...new Set(changes.map((c) => c.name))]);
      if (wait) setPhase("busy");
      await wait;
      controls().forEach(settle);
      setPhase("rest");
      look();
      shut(false);
    } catch {
      setPhase("failed");
    }
  };
  // folded with something in it: the tab is what is left of it, so that is where the focus goes
  const left = !open && many > 0;
  useEffect(() => {
    if (left && (document.activeElement === document.body || document.activeElement === null)) tab.current?.focus({ preventScroll: true });
  }, [left]);

  return (
    <FormContext value={value}>
      {/* the page beside it stays in use, and a press there does not fold it */}
      <Dialog.Root open={open} onOpenChange={shut} modal={false} disablePointerDismissal>
        {trigger && <Dialog.Trigger render={trigger} />}
        <Dialog.Portal keepMounted container={container ?? undefined}>
          <Dialog.Popup data-slot="moon-side" data-inside={container ? "" : undefined} className={cn("moon-side", className)}>
            <form
              ref={keep}
              className="moon-side-form"
              onInput={() => {
                look();
                if (phase === "failed") setPhase("rest");
              }}
              onSubmit={(e) => {
                e.preventDefault();
                void save();
              }}
            >
              <div className="moon-side-head">
                <Dialog.Title className="moon-side-title">{title}</Dialog.Title>
                <Dialog.Close aria-label={many ? "Fold it to the edge, and keep what I have changed" : "Close"} className="moon-side-close moon-target">
                  <X aria-hidden />
                </Dialog.Close>
              </div>
              <div className="moon-side-fields">{children}</div>
              <div className="moon-side-foot">
                <span role="status" className="moon-side-says" data-failed={phase === "failed" ? "" : undefined}>
                  {phase === "failed" ? "It was not saved. Everything is still here." : ""}
                </span>
                {many > 0 && (
                  <button type="button" className="moon-side-back" disabled={phase === "busy"} onClick={() => (controls().filter(changed).forEach(putBack), look())}>
                    Put {many > 1 ? "all" : "it"} back
                  </button>
                )}
                <button type="submit" disabled={!many || phase === "busy"} className="moon-side-save">
                  {phase === "busy" ? "Saving" : many ? `Save ${many} ${many > 1 ? "changes" : "change"}` : "Nothing changed yet"}
                </button>
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <button ref={tab} type="button" data-shown={left ? "" : undefined} disabled={!left} aria-hidden={!left || undefined} data-inside={container ? "" : undefined} className="moon-side-tab" onClick={() => shut(true)}>
        <PencilLine aria-hidden />
        <span className="moon-side-name">{title}</span>
        <span className="moon-side-many">{many} not saved</span>
      </button>
    </FormContext>
  );
}

export type SideFieldProps = Omit<React.ComponentProps<"input">, "children"> & {
  name: string;
  label: string;
  hint?: string;
  /** A textarea, a select or an input of your own, with the same name and a default value. */
  children?: React.ReactElement<{ id?: string; name?: string; className?: string; "aria-describedby"?: string }>;
};

/** One field. When it is changed it says what it was. */
export function SideField({ name, label, hint, children, className, ...props }: SideFieldProps) {
  const form = useContext(FormContext);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const change = form?.changes.find((c) => c.name === name);
  return (
    <div ref={box} data-changed={change ? "" : undefined} className={cn("moon-side-field", className)}>
      <label htmlFor={id}>{label}</label>
      {children ? <FieldOf id={id} name={name}>{children}</FieldOf> : <input id={id} name={name} type="text" autoComplete="off" className="moon-side-input" {...props} />}
      {/* its room is kept, so no field moves when one is changed */}
      <span className="moon-side-was">
        {change ? (
          <>
            <span>
              It was <b>{change.was || "empty"}</b>
            </span>
            <button
              type="button"
              aria-label={`Put back ${change.was || "nothing"}, in ${label}`}
              className="moon-target"
              onClick={() => {
                form?.back(name);
                box.current?.querySelector<HTMLElement>("input, textarea, select")?.focus();
              }}
            >
              <Undo2 aria-hidden />
              Put back
            </button>
          </>
        ) : (
          hint
        )}
      </span>
    </div>
  );
}
function FieldOf({ id, name, children }: { id: string; name: string; children: NonNullable<SideFieldProps["children"]> }) {
  const { type: Tag, props } = children as React.ReactElement<Record<string, unknown>, React.ElementType>;
  return <Tag {...props} id={id} name={name} className={cn("moon-side-input", props.className as string)} />;
}
