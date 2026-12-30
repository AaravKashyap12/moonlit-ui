"use client";

import { Popover } from "@base-ui/react/popover";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./account-menu.css";

/*
 * Account menu: it shows where else you are signed in.
 *
 * That is usually four pages down, in a table. Here every place is drawn, with
 * its screen lit as brightly as it was lately used. One you may not know is
 * marked, on your own picture too. Press it, read when and where, and put it
 * out: the screen goes dark.
 */

export type AccountPlace = {
  id: string;
  kind: "laptop" | "phone" | "tablet" | "screen";
  /** Short, as it stands under the drawing: “Kitchen”. */
  name: string;
  /** What it is, and when it was last used: “Safari, 3 weeks ago”. */
  seen: string;
  /** Where that was: “Leith”. */
  where?: string;
  /** How many days ago that was. The longer, the dimmer. */
  days?: number;
  /** The one you are looking at. */
  here?: boolean;
  /** Something about it is not as usual. Say what, shortly: “New”. */
  odd?: string;
};
export type AccountItem = { id: string; label: string; icon?: React.ReactNode; aside?: React.ReactNode; href?: string; onSelect?: () => void };
export type AccountMenuProps = {
  name: string;
  email?: string;
  /** A face or letters. It fills its circle. */
  picture: React.ReactNode;
  places: AccountPlace[];
  items?: AccountItem[];
  /** Sign out of these. Your own is among them when it is this one that is left. */
  onSignOut?: (ids: string[]) => void | Promise<void>;
  /** The reader says that an odd one is theirs after all. */
  onKnown?: (id: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  container?: HTMLElement | null;
  className?: string;
};

const lit = (p: AccountPlace) => (p.here || p.odd || !p.days ? 1 : p.days < 2 ? 0.84 : p.days < 8 ? 0.6 : 0.4);

export function AccountMenu({ name, email, picture, places, items = [], onSignOut, onKnown, open: openProp, defaultOpen = false, onOpenChange, container, className }: AccountMenuProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const popup = useRef<HTMLDivElement>(null);
  const here = places.find((p) => p.here);
  const others = places.filter((p) => !p.here);
  const odd = others.filter((p) => p.odd);
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };

  return (
    <Popover.Root open={open} onOpenChange={change}>
      <Popover.Trigger data-slot="moon-account" className={cn("moon-account", className)}>
        <span aria-hidden className="moon-account-face">{picture}</span>
        <span className="sr-only">
          Your account, {name}
          {odd.length ? `. ${odd.length > 1 ? `${odd.length} places` : "One place"} you may not know` : ""}
        </span>
        {odd.length > 0 && <span aria-hidden className="moon-account-mark" />}
      </Popover.Trigger>
      <Popover.Portal container={container ?? undefined}>
        <Popover.Positioner align="end" sideOffset={8} collisionPadding={8} className="moon-account-place">
          {/* not on the first button, which signs people out */}
          <Popover.Popup ref={popup} initialFocus={popup} className="moon-account-pop">
            <div className="moon-account-who">
              <span aria-hidden className="moon-account-face">{picture}</span>
              <span className="min-w-0">
                <Popover.Title className="moon-account-name">{name}</Popover.Title>
                {email && <span className="moon-account-email">{email}</span>}
              </span>
            </div>

            <AccountPlaces places={places} onSignOut={onSignOut} onKnown={onKnown} />
            <div className="moon-account-items">
              {items.map((item) => {
                const inside = (
                  <>
                    {item.icon}
                    <span className="min-w-0 flex-1">{item.label}</span>
                    {item.aside && <span className="moon-account-aside">{item.aside}</span>}
                  </>
                );
                const press = () => {
                  item.onSelect?.();
                  change(false);
                };
                return item.href ? (
                  <a key={item.id} href={item.href} className="moon-account-item" onClick={press}>{inside}</a>
                ) : (
                  <button key={item.id} type="button" className="moon-account-item" onClick={press}>{inside}</button>
                );
              })}
              {here && (
                <button
                  type="button"
                  className="moon-account-item"
                  onClick={() => {
                    change(false);
                    onSignOut?.([here.id]);
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden>
                    <path d="M9 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3M15.500 16.500 20 12l-4.500-4.500M20 12H9" />
                  </svg>
                  <span className="min-w-0 flex-1">Sign out{others.length ? " here" : ""}</span>
                </button>
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export type AccountPlacesProps = Pick<AccountMenuProps, "places" | "onSignOut" | "onKnown" | "className">;

/** The places by themselves, for a settings page. In the menu they begin afresh each time it is opened. */
export function AccountPlaces({ places, onSignOut, onKnown, className }: AccountPlacesProps) {
  const [at, setAt] = useState<string | null>(null);
  /** Put out by the reader. They stay where they were, dark. */
  const [out, setOut] = useState<{ place: AccountPlace; index: number }[]>([]);
  const [said, setSaid] = useState("");
  const panel = useId();

  const list = [...places];
  for (const o of [...out].sort((a, b) => a.index - b.index)) if (!list.some((p) => p.id === o.place.id)) list.splice(o.index, 0, o.place);
  const dark = (id: string) => out.some((o) => o.place.id === id);
  const others = list.filter((p) => !p.here && !dark(p.id));
  // what is odd is what you came to see
  const now = list.find((p) => p.id === at) ?? others.find((p) => p.odd) ?? list.find((p) => p.here) ?? list[0];

  const putOut = async (which: AccountPlace[]) => {
    const some = which.map((place) => ({ place, index: list.indexOf(place) }));
    setAt(now?.id ?? null);
    setOut((o) => [...o, ...some]);
    setSaid(which.length > 1 ? `Signed out of ${which.length} places` : `${which[0].name} is signed out`);
    try {
      await onSignOut?.(which.map((p) => p.id));
    } catch {
      // still signed in there, so its screen comes on again
      setOut((o) => o.filter((x) => !which.includes(x.place)));
      setSaid("That did not work. Still signed in there");
    }
  };
  return (
    <section aria-label="Where you are signed in" className={cn("moon-account-where", className)}>
      <div className="moon-account-head">
        <p>{others.length ? `Signed in on ${list.filter((p) => !dark(p.id)).length} screens` : "Signed in only here"}</p>
        {/* it keeps its room when there is nobody left to sign out */}
        {list.length > 2 && (
          <button type="button" disabled={others.length < 2} className="moon-account-rest moon-target" onClick={() => putOut(others)}>
            Sign out the rest
          </button>
        )}
      </div>
      {list.length > 1 && (
        <div className="moon-account-things">
          {list.map((p, i) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={now?.id === p.id}
              aria-controls={panel}
              aria-label={`${p.name}${p.here ? ", this one" : dark(p.id) ? ", signed out" : p.odd ? `, ${p.odd}` : ""}`}
              data-out={dark(p.id) ? "" : undefined}
              data-odd={p.odd && !dark(p.id) ? "" : undefined}
              className="moon-account-thing"
              style={{ "--moon-account-lit": lit(p), "--moon-account-turn": `${out.length > 1 ? i * 90 : 0}ms` } as React.CSSProperties}
              onClick={() => setAt(p.id)}
            >
              <Thing kind={p.kind} here={p.here} />
              <span className="moon-account-label">{p.name}</span>
            </button>
          ))}
        </div>
      )}
      {now && (
        <div id={panel} className="moon-account-about">
          <span>
            <b>{dark(now.id) ? "Signed out" : now.odd ? "Is it yours?" : now.here ? "This one" : now.name}</b>
            <span>{[now.odd && !dark(now.id) && now.odd, now.here ? "In use now" : now.seen, now.where].filter(Boolean).join(", ")}</span>
          </span>
          {now.odd && onKnown && !dark(now.id) && (
            <button type="button" aria-label={`Yes, ${now.name} is mine`} className="moon-account-out" onClick={() => (setAt(now.id), onKnown(now.id))}>
              Yes
            </button>
          )}
          {!now.here && (
            <button type="button" disabled={dark(now.id)} aria-label={`Sign out ${now.name}`} className="moon-account-out" onClick={() => putOut([now])}>
              Sign out
            </button>
          )}
        </div>
      )}
      <span role="status" className="sr-only">{said}</span>
    </section>
  );
}

/** Where the glass is, for each kind of thing. */
const glass = { laptop: [16.5, 7.500, 39, 25], phone: [27.8, 5.800, 16.400, 34.400], tablet: [14, 8, 44, 31], screen: [9.500, 5.500, 53, 29] } as const;
/** What is on it: a page, a conversation, a list, two columns. */
const shows = {
  laptop: "M20 11.500h15v2.500H20zM20 16.500h13v1.600H20zM20 20.200h14.500v1.600H20zM20 23.900h10v1.600H20zM39 11.500h13v14H39z",
  phone: "M31 11h8a1.500 1.500 0 0 1 1.500 1.500v2A1.500 1.500 0 0 1 39 16h-8zM32 19h9v4.500h-7.500A1.500 1.500 0 0 1 32 22zM31 26.500h6.500A1.500 1.500 0 0 1 39 28v1.500a1.500 1.500 0 0 1-1.500 1.500H31z",
  tablet: "M18 13h4v4h-4zM25 14.200h16v1.600H25zM18 21h4v4h-4zM25 22.200h21v1.600H25zM18 29h4v4h-4zM25 30.200h13v1.600H25z",
  screen: "M14 10h12v3H14zM14 15.500h12V29H14zM30 10h12v3H30zM30 15.500h12v8H30zM46 10h12v3H46zM46 15.500h12v11H46z",
};
function Thing({ kind, here }: { kind: AccountPlace["kind"]; here?: boolean }) {
  const [x, y, w, h] = glass[kind];
  const clip = useId();
  return (
    <svg viewBox="0 0 72 46" aria-hidden className="moon-account-draw">
      <g className="moon-account-body">
        {kind === "laptop" && <path d="M17 5h38a3 3 0 0 1 3 3v27H14V8a3 3 0 0 1 3-3ZM6 37h60c0 3-2 5-5 5H11c-3 0-5-2-5-5Z" />}
        {kind === "phone" && <rect x="25.500" y="3" width="21" height="40" rx="4.500" />}
        {kind === "tablet" && <rect x="10.500" y="4.500" width="51" height="38" rx="4.500" />}
        {kind === "screen" && <path d="M10 3h52a3 3 0 0 1 3 3v28a3 3 0 0 1-3 3H41v3.500h6V43H25v-2.500h6V37H10a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" />}
      </g>
      <clipPath id={clip}>
        <rect x={x} y={y} width={w} height={h} rx={kind === "phone" ? 2.4 : 1.4} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={x} y={y} width={w} height={h} className="moon-account-glass" />
        <g className="moon-account-light">
          <rect x={x} y={y} width={w} height={h} />
          <path d={shows[kind]} fill="#fff" fillOpacity={here ? 1 : 0.88} />
        </g>
      </g>
    </svg>
  );
}
