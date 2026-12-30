"use client";

import { Menu } from "@base-ui/react/menu";
import { Check, ChevronsUpDown, Eye, Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./workspace-switcher.css";

/*
 * Workspace switcher: look in before you go.
 *
 * A list of names doesn't say which one needs you. So each says what is
 * waiting there, and as you move down the list the app behind shows you that
 * workspace. Leave, or press Escape, and you are back where you were, on the
 * same page. Press one and you stay.
 *
 * WorkspaceView goes round the app. While you are only looking it wears a blue
 * edge and says so, and nothing in it can be pressed by mistake.
 */

export type Workspace = {
  id: string;
  name: string;
  /** A picture or a letter, 28 px. Without one it is the first letter on the colour. */
  mark?: React.ReactNode;
  /** The colour of the mark, if it is a letter. */
  colour?: string;
  /** What is waiting there: “Priya needs a yes”. */
  waiting?: string;
  /** How many things are waiting. */
  count?: number;
};

export type WorkspaceSwitcherProps = Omit<React.ComponentProps<"button">, "value" | "onChange"> & {
  workspaces: Workspace[];
  value: string;
  onValueChange: (id: string) => void;
  /** The one being looked into, or null once they have gone back. Show it in place of the real one. */
  onPeek?: (id: string | null) => void;
  /** Adds a last row that starts a new one. */
  onAdd?: () => void;
  addLabel?: string;
  /** What the menu is, for a screen reader. */
  label?: string;
  /** Said of a workspace with nothing waiting. */
  quiet?: string;
  defaultOpen?: boolean;
  /** Where the menu is put, if not at the end of the page. */
  container?: React.ComponentProps<typeof Menu.Portal>["container"];
};

function Mark({ of }: { of: Workspace }) {
  return (
    <span aria-hidden className="moon-place-mark" style={of.mark ? undefined : { background: of.colour }}>
      {of.mark ?? of.name.trim()[0]}
    </span>
  );
}

export function WorkspaceSwitcher({
  workspaces,
  value,
  onValueChange,
  onPeek,
  onAdd,
  addLabel = "New workspace",
  label = "Workspaces",
  quiet = "Nothing waiting",
  defaultOpen,
  container,
  className,
  ...props
}: WorkspaceSwitcherProps) {
  const here = workspaces.find((w) => w.id === value) ?? workspaces[0];
  const elsewhere = workspaces.reduce((n, w) => n + (w.id === value ? 0 : (w.count ?? 0)), 0);
  const timer = useRef(0);
  const looking = useRef<string | null>(null);
  const [seen, setSeen] = useState<string | null>(null);
  const tell = useRef(onPeek);
  tell.current = onPeek;
  const peek = useCallback((id: string | null, wait = 0) => {
    clearTimeout(timer.current);
    const go = () => {
      if (looking.current === id) return;
      looking.current = id;
      setSeen(id);
      tell.current?.(id);
    };
    if (wait) timer.current = window.setTimeout(go, wait);
    else go();
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  /** A finger held on a row looks in; lifting it comes back, and isn’t a press. */
  const held = useRef(false);
  const [aside, setAside] = useState(false);

  return (
    <Menu.Root
      defaultOpen={defaultOpen}
      onOpenChange={(open) => {
        if (!open) peek(null);
      }}
    >
      <Menu.Trigger data-slot="moon-place" className={cn("moon-place", className)} {...props}>
        <Mark of={here} />
        <span className="moon-place-name">{here.name}</span>
        {elsewhere > 0 && (
          <span className="moon-place-dot">
            <span className="sr-only">, {elsewhere} waiting elsewhere</span>
          </span>
        )}
        <ChevronsUpDown aria-hidden className="moon-place-arrows" />
      </Menu.Trigger>
      <Menu.Portal container={container}>
        <Menu.Positioner side="bottom" align="start" sideOffset={6} className="moon-place-positioner">
          <Menu.Popup data-slot="moon-place-menu" aria-label={label} data-aside={aside ? "" : undefined} className="moon-place-menu" onPointerLeave={(e) => e.pointerType !== "touch" && peek(null, 90)}>
            <Menu.RadioGroup value={value} onValueChange={(id) => onValueChange(id as string)}>
              {workspaces.map((w) => (
                <Menu.RadioItem
                  key={w.id}
                  value={w.id}
                  label={w.name}
                  closeOnClick
                  data-seen={seen === w.id && w.id !== value ? "" : undefined}
                  className="moon-place-row"
                  // the row the pointer or the arrows are on has the focus
                  onFocus={(e) => peek(w.id === value ? null : w.id, e.currentTarget.matches(":focus-visible") ? 0 : 70)}
                  onPointerEnter={(e) => e.pointerType !== "touch" && peek(w.id === value ? null : w.id, 70)}
                  onPointerDown={(e) => {
                    held.current = false;
                    if (e.pointerType !== "touch") return;
                    clearTimeout(timer.current);
                    timer.current = window.setTimeout(() => {
                      held.current = true;
                      // the menu steps aside, or there would be nothing to see on a phone
                      setAside(true);
                      looking.current = null;
                      peek(w.id === value ? null : w.id);
                    }, 260);
                  }}
                  onPointerUp={(e) => {
                    if (e.pointerType !== "touch") return;
                    clearTimeout(timer.current);
                    setAside(false);
                    if (held.current) peek(null);
                  }}
                  onPointerCancel={() => {
                    clearTimeout(timer.current);
                    setAside(false);
                    if (held.current) peek(null);
                    held.current = false;
                  }}
                  onContextMenu={(e) => held.current && e.preventDefault()}
                  onClick={(e) => {
                    if (!held.current) return;
                    held.current = false;
                    e.preventBaseUIHandler();
                  }}
                >
                  <Mark of={w} />
                  <span className="moon-place-words">
                    <span className="moon-place-title">{w.name}</span>
                    <span className="moon-place-waiting" data-some={w.waiting ? "" : undefined}>
                      {w.waiting ?? quiet}
                    </span>
                  </span>
                  {w.id === value ? (
                    <Check aria-hidden className="moon-place-tick" />
                  ) : (
                    !!w.count && (
                      <span className="moon-place-count">
                        {w.count > 99 ? "99+" : w.count}
                        <span className="sr-only"> waiting</span>
                      </span>
                    )
                  )}
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
            {onAdd && (
              <>
                <Menu.Separator className="moon-place-line" />
                <Menu.Item className="moon-place-row moon-place-add" onFocus={() => peek(null)} onClick={onAdd}>
                  <span aria-hidden className="moon-place-mark">
                    <Plus />
                  </span>
                  {addLabel}
                </Menu.Item>
              </>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

export type WorkspaceViewProps = React.ComponentProps<"div"> & {
  /** The name of the workspace being looked into, or null when this is the real one. */
  peeking?: string | null;
  /** Said at the foot while looking. */
  says?: (name: string) => React.ReactNode;
};

/** Goes round what the workspace shows. While somebody is only looking in, it says so. */
export function WorkspaceView({ peeking, says = (name) => `Looking into ${name}`, className, children, ...props }: WorkspaceViewProps) {
  const last = useRef(peeking);
  if (peeking) last.current = peeking;
  return (
    <div data-slot="moon-place-view" data-peeking={peeking ? "" : undefined} className={cn("moon-place-view", className)} {...props}>
      <div inert={!!peeking} className="moon-place-app">
        {children}
      </div>
      <p aria-live="polite" className="moon-place-says">
        <Eye aria-hidden />
        {last.current ? says(last.current) : null}
      </p>
    </div>
  );
}
