"use client";

import { useRef, useState } from "react";
import { Avatar as BaseAvatar } from "@base-ui/react/avatar";
import { Popover } from "@base-ui/react/popover";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./avatar.css";

const avatarVariants = cva("moon-avatar relative inline-flex shrink-0 select-none", {
  variants: {
    size: {
      xs: "size-6 text-[10px] [--dot:6px] [--dot-gap:1.5px]",
      sm: "size-8 text-[11.5px] [--dot:7px] [--dot-gap:2px]",
      md: "size-10 text-[13px] [--dot:8px] [--dot-gap:2px]",
      lg: "size-12 text-[15px] [--dot:10px] [--dot-gap:2px]",
    },
    shape: {
      circle: "rounded-full [--dot-at:85.36%]",
      square: "rounded-lg [--dot-at:calc(100%-var(--dot)/2+1px)]",
    },
  },
  defaultVariants: { size: "md", shape: "circle" },
});

export type Presence = "online" | "away" | "busy" | "offline";

const presenceLabel: Record<Presence, string> = {
  online: "Online",
  away: "Away",
  busy: "Busy",
  offline: "Offline",
};

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** “Mei Tanaka, away, 3 unread” */
function describe(name: string, status?: Presence, count?: number) {
  return [name, status && presenceLabel[status].toLowerCase(), count ? `${count} unread` : undefined]
    .filter(Boolean)
    .join(", ");
}

export type AvatarProps = Omit<React.ComponentProps<"span">, "children"> &
  VariantProps<typeof avatarVariants> & {
    /** Always pass it: it labels the avatar and makes the monogram. */
    name: string;
    src?: string;
    /** A colour for the ground of a monogram, so people can be told apart. Its letters turn white. */
    tint?: string;
    /** A dot cut out of the portrait: solid online, hollow away, oxblood busy, grey ring offline. */
    status?: Presence;
    /** Unread count at the top right. */
    count?: number;
    /** Screen-print the avatar with a halftone; hover clears it. */
    halftone?: boolean;
  };

/**
 * A portrait or a set monogram. Presence is a small dot cut cleanly out of the
 * portrait, so a ring of whatever paper it sits on surrounds it. The whole
 * avatar is one image to assistive tech, named with the person and their state.
 */
export function Avatar({ name, src, tint, size, shape, status, count, halftone, className, ...props }: AvatarProps) {
  return (
    <span
      role="img"
      aria-label={describe(name, status, count)}
      data-slot="moon-avatar"
      data-presence={status}
      className={cn(avatarVariants({ size, shape }), halftone && "group/avatar", className)}
      {...props}
    >
      <BaseAvatar.Root
        aria-hidden
        data-slot="moon-avatar-face"
        data-cut={status ? "" : undefined}
        className={cn("moon-avatar-face absolute inset-0 flex items-center justify-center overflow-hidden rounded-[inherit] bg-muted font-medium tracking-[0.01em] text-foreground/75", tint && "font-semibold text-white")}
        style={tint ? { background: tint } : undefined}
      >
        {src && <BaseAvatar.Image src={src} alt="" className="size-full object-cover" />}
        <BaseAvatar.Fallback>{initials(name)}</BaseAvatar.Fallback>
        {halftone && (
          <span className="moon-halftone pointer-events-none absolute inset-0 opacity-90 [--moon-halftone:color-mix(in_oklab,var(--foreground)_38%,transparent)] transition-opacity duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) group-hover/avatar:opacity-0 group-hover/avatar:duration-(--moon-tempo-hover)" />
        )}
        <span className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-border ring-inset" />
      </BaseAvatar.Root>
      {status && <span aria-hidden data-slot="moon-avatar-presence" className="moon-avatar-dot" />}
      {count !== undefined && count > 0 && (
        <span
          aria-hidden
          className="tabular-nums absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-(--moon-destructive-foreground) ring-2 ring-(--avatar-halo,var(--background))"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </span>
  );
}

export type AvatarPerson = { name: string; src?: string; tint?: string; status?: Presence };

export type AvatarGroupProps = {
  people: AvatarPerson[];
  /** Portraits shown before the “+N” button. */
  max?: number;
  size?: AvatarProps["size"];
  /** Names the group for assistive tech, e.g. “Editors”. */
  label?: string;
  className?: string;
};

const overlap = { xs: "-ml-1", sm: "-ml-1.5", md: "-ml-2", lg: "-ml-2.5" } as const;

/**
 * A contact sheet. Hovering or focusing a portrait lifts it 2 px, and one
 * shared name label glides to it, so names never pile up. Arrow keys move
 * between portraits (one tab stop); the “+N” button lists everyone else.
 * Set `--avatar-halo` to the surface colour when it isn't the page background.
 */
export function AvatarGroup({ people, max = 4, size = "sm", label, className }: AvatarGroupProps) {
  const shown = people.slice(0, max);
  const hidden = people.slice(max);
  const root = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  const [focusIndex, setFocusIndex] = useState(0);
  const [tag, setTag] = useState<{ index: number; x: number; glide: boolean; visible: boolean } | null>(null);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const s = size ?? "sm";

  function show(index: number) {
    const el = items.current[index];
    const box = root.current;
    if (!el || !box) return;
    // measured against the group, in its own pixels even when an ancestor is scaled
    const a = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    const scale = b.width / box.offsetWidth || 1;
    const x = (a.left - b.left + a.width / 2) / scale;
    // glide only when the label is already showing; a fresh label appears in place
    setTag((prev) => ({ index, x, glide: Boolean(prev?.visible), visible: true }));
  }

  function hide() {
    // the pointer left; keep the label if a keyboard user is still in the group
    if (root.current?.querySelector(":focus-visible")) return;
    setTag((prev) => prev && { ...prev, visible: false });
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const last = shown.length - 1;
    const next =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? Math.min(last, focusIndex + 1)
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? Math.max(0, focusIndex - 1)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    setFocusIndex(next);
    items.current[next]?.focus();
  }

  const active = tag ? (tag.index < shown.length ? shown[tag.index] : null) : null;

  return (
    <div
      ref={root}
      role="group"
      aria-label={label ?? `${people.length} people`}
      data-slot="moon-avatar-group"
      className={cn("moon-avatar-group relative inline-flex items-center", className)}
      onPointerLeave={hide}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setTag((prev) => prev && { ...prev, visible: false });
      }}
    >
      <span
        aria-hidden
        data-slot="moon-avatar-group-label"
        data-visible={tag?.visible ? "" : undefined}
        data-glide={tag?.visible && tag.glide ? "" : undefined}
        className="moon-avatar-tag"
        style={{ translate: `${tag?.x ?? 0}px 0` }}
      >
        {tag &&
          (active ? (
            <>
              {active.name}
              {active.status && <span className="ml-1.5 text-background/60">{presenceLabel[active.status]}</span>}
            </>
          ) : (
            `${hidden.length} more`
          ))}
      </span>
      <ul role="list" className="flex items-center" onKeyDown={onKeyDown}>
        {shown.map((person, i) => (
          // earlier portraits sit on top, so each presence dot stays in view over its neighbour;
          // the lifted one comes to the very top, so its focus ring is never cut by a neighbour
          <li
            key={person.name + i}
            className={cn("relative flex", i > 0 && overlap[s])}
            style={{ zIndex: tag?.visible && tag.index === i ? shown.length + 2 : shown.length - i + 1 }}
          >
            <Avatar
              ref={(el) => {
                items.current[i] = el;
              }}
              {...person}
              size={s}
              tabIndex={i === focusIndex ? 0 : -1}
              data-active={tag?.visible && tag.index === i ? "" : undefined}
              className="moon-avatar-sheet outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
              onPointerEnter={() => show(i)}
              onFocus={() => {
                setFocusIndex(i);
                show(i);
              }}
            />
          </li>
        ))}
      </ul>
      {hidden.length > 0 && (
        <Popover.Root open={overflowOpen} onOpenChange={setOverflowOpen}>
          <Popover.Trigger
            ref={(el: HTMLButtonElement | null) => {
              items.current[shown.length] = el;
            }}
            aria-label={`Show ${hidden.length} more`}
            data-active={tag?.visible && tag.index === shown.length ? "" : undefined}
            className={cn(
              avatarVariants({ size: s }),
              overlap[s],
              "moon-avatar-sheet moon-target items-center justify-center bg-secondary font-medium text-secondary-foreground tabular-nums outline-none",
              "hover:bg-accent focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
              "data-popup-open:bg-accent",
            )}
            onPointerEnter={() => show(shown.length)}
            onFocus={() => show(shown.length)}
          >
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-border ring-inset" />
            {`+${hidden.length}`}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner sideOffset={8} align="end" className="z-50">
              <Popover.Popup
                data-slot="moon-avatar-group-overflow"
                className={cn(
                  "w-60 origin-(--transform-origin) rounded-[10px] border bg-popover p-1.5 text-popover-foreground shadow-(--moon-elevation-float) outline-none [--avatar-halo:var(--popover)]",
                  // grows from the +N button, opening and closing at the same pace as the library's menus
                  "transition-[opacity,scale] duration-(--moon-tempo-open) ease-(--moon-ease-quiet) data-starting-style:scale-[0.97] data-starting-style:opacity-0",
                  "data-ending-style:scale-[0.985] data-ending-style:opacity-0 data-ending-style:duration-(--moon-tempo-close)",
                  "motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
                )}
              >
                <Popover.Title className="moon-label px-2 pt-1 pb-1.5 text-(--moon-subtle-foreground)">
                  {hidden.length} more
                </Popover.Title>
                <ul role="list">
                  {hidden.map((person, i) => (
                    <li key={person.name + i} className="flex items-center gap-2.5 rounded-md px-2 py-1.5">
                      <Avatar {...person} size="xs" aria-hidden aria-label={undefined} role={undefined} />
                      <span className="min-w-0 flex-1 truncate text-sm">{person.name}</span>
                      {person.status && (
                        <span className="text-[13px]/[18px] text-muted-foreground">{presenceLabel[person.status]}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      )}
    </div>
  );
}
