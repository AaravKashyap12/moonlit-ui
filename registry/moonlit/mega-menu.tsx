"use client";

import { NavigationMenu } from "@base-ui/react/navigation-menu";
import { ChevronDown, Menu, X } from "lucide-react";
import { Children, createContext, isValidElement, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./mega-menu.css";

/*
 * Mega menu: you see the page before you go.
 *
 * Three words of help under a link can't tell two pages apart. So beside the
 * links there is a small window with the page itself in it. The pages stand
 * one under another, in the order of the links, and as you move down the list
 * the window moves down with you.
 *
 * One panel serves every heading and slides between them. In a narrow window
 * the whole menu folds into one button, and each link keeps its small page.
 *
 * For whoever checks it with axe: the two spans it reports as `aria-hidden-focus`
 * are Base UI’s own focus guards. They pass the focus on and never keep it.
 */

const NARROW = 640;
type Page = { id: string; title: string; show: React.ReactNode; address?: string };
const NarrowContext = createContext<{ narrow: boolean; shut: () => void }>({ narrow: false, shut: () => {} });
const PagesContext = createContext<{ now: string | null; look: (id: string) => void; width: number }>({ now: null, look: () => {}, width: 860 });

export type MegaMenuProps = Omit<React.ComponentProps<"nav">, "defaultValue"> & {
  /** Names it for a screen reader, such as “Main”. */
  label: string;
  /** The label of the item that is open to begin with. */
  defaultOpen?: string;
  /** What the button says in a narrow window. */
  menuLabel?: string;
  /** Before the items, always in sight: a name or a mark. */
  start?: React.ReactNode;
  /** After them, always in sight: a button, a search. */
  end?: React.ReactNode;
  /** How wide the small pages are laid out before they are made small, in px. */
  pageWidth?: number;
  /** What the panel stays inside. Without it, the window. */
  boundary?: Element | null;
};

/** A bar of headings and links. Put MegaMenuItem and MegaMenuLink inside. */
export function MegaMenu({ label, defaultOpen, menuLabel = "Menu", start, end, pageWidth = 860, boundary, className, children, ...props }: MegaMenuProps) {
  const root = useRef<HTMLElement>(null);
  const [narrow, setNarrow] = useState(false);
  const [open, setOpen] = useState(false);
  const panel = useId();
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const look = () => setNarrow(el.clientWidth < NARROW);
    look();
    const o = new ResizeObserver(look);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (!narrow) setOpen(false);
  }, [narrow]);
  // heard on the window: in Safari a button that is clicked doesn't take the focus
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector<HTMLElement>("[data-slot='moon-mega-button']")?.focus();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
  const value = useMemo(() => ({ narrow, shut: () => setOpen(false) }), [narrow]);
  const pages = useMemo(() => ({ now: null, look: () => {}, width: pageWidth }), [pageWidth]);
  return (
    <NarrowContext value={value}>
      <PagesContext value={pages}>
        <nav
          ref={root}
          aria-label={label}
          data-slot="moon-mega"
          data-narrow={narrow ? "" : undefined}
          className={cn("moon-mega", className)}
          {...props}
        >
          {start && <div className="moon-mega-start">{start}</div>}
          {narrow ? (
            <>
              <button type="button" data-slot="moon-mega-button" aria-expanded={open} aria-controls={panel} className="moon-mega-button" onClick={() => setOpen(!open)}>
                {open ? <X aria-hidden /> : <Menu aria-hidden />}
                {menuLabel}
              </button>
              {end && <div className="moon-mega-end">{end}</div>}
              <ul id={panel} hidden={!open} className="moon-mega-fold">
                {children}
              </ul>
            </>
          ) : (
            <>
              <NavigationMenu.Root defaultValue={defaultOpen ?? null} delay={60} closeDelay={160} render={<div />}>
                <NavigationMenu.List className="moon-mega-list">{children}</NavigationMenu.List>
                <NavigationMenu.Portal>
                  <NavigationMenu.Positioner side="bottom" align="start" sideOffset={13} alignOffset={-10} collisionBoundary={boundary ?? undefined} collisionPadding={12} className="moon-mega-positioner">
                    <NavigationMenu.Popup data-slot="moon-mega-popup" className="moon-mega-popup">
                      <NavigationMenu.Viewport className="moon-mega-viewport" />
                    </NavigationMenu.Popup>
                  </NavigationMenu.Positioner>
                </NavigationMenu.Portal>
              </NavigationMenu.Root>
              {end && <div className="moon-mega-end">{end}</div>}
            </>
          )}
        </nav>
      </PagesContext>
    </NarrowContext>
  );
}

/** Every link under here that has a page to show, in order. */
function pagesIn(children: React.ReactNode): Page[] {
  return Children.toArray(children).flatMap((c) => {
    if (!isValidElement<MegaMenuLinkProps>(c)) return [];
    if (c.props.preview !== undefined) return [{ id: c.props.title ?? c.props.href, title: c.props.title ?? "", show: c.props.preview, address: c.props.address }];
    return pagesIn(c.props.children);
  });
}

export type MegaMenuItemProps = { label: string; children: React.ReactNode; className?: string };

/** One heading of the bar, and the links under it. Put MegaMenuGroup or MegaMenuLink inside. */
export function MegaMenuItem({ label, children, className }: MegaMenuItemProps) {
  const { narrow } = useContext(NarrowContext);
  const { width } = useContext(PagesContext);
  const pages = pagesIn(children);
  const [now, setNow] = useState<string | null>(null);
  const top = useRef<HTMLButtonElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const at = Math.max(0, pages.findIndex((p) => p.id === now));
  const value = useMemo(() => ({ now: pages[at]?.id ?? null, look: setNow, width }), [pages, at, width]);
  const groups = Children.toArray(children).some((c) => isValidElement(c) && c.type === MegaMenuGroup);
  if (narrow)
    return (
      <li className="moon-mega-chapter">
        <p>{label}</p>
        {groups ? children : <ul className="moon-mega-links">{children}</ul>}
      </li>
    );
  return (
    <NavigationMenu.Item value={label} className={className}>
      <NavigationMenu.Trigger
        className="moon-mega-top"
        onKeyDown={(e) => {
          // open already: down into it
          if (e.key !== "ArrowDown" || !e.currentTarget.hasAttribute("data-popup-open")) return;
          const first = inner.current?.querySelector<HTMLElement>("a");
          if (!first) return;
          e.preventDefault();
          e.preventBaseUIHandler();
          first.focus();
        }}
        ref={top}
      >
        {label}
        <NavigationMenu.Icon className="moon-mega-chevron">
          <ChevronDown aria-hidden />
        </NavigationMenu.Icon>
      </NavigationMenu.Trigger>
      <NavigationMenu.Content className="moon-mega-content">
        <PagesContext value={value}>
          <div
            ref={inner}
            className="moon-mega-groups"
            onKeyDown={(e) => {
              const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
              if (!by) return;
              const all = [...e.currentTarget.querySelectorAll<HTMLElement>("a")];
              const next = all.indexOf(document.activeElement as HTMLElement) + by;
              e.preventDefault();
              e.stopPropagation();
              if (next < 0) top.current?.focus();
              else all[Math.min(next, all.length - 1)].focus();
            }}
          >
            {groups ? children : <ul className="moon-mega-links">{children}</ul>}
          </div>
          {!!pages.length && (
            <div aria-hidden className="moon-mega-page">
              <div className="moon-mega-window">
                <div className="moon-mega-pages" style={{ translate: `0 ${-at * 100}%` }}>
                  {pages.map((p) => (
                    <div key={p.id} className="moon-mega-leaf">
                      <Small width={width}>{p.show}</Small>
                    </div>
                  ))}
                </div>
              </div>
              <p className="moon-mega-address">{pages[at]?.address ?? pages[at]?.title}</p>
            </div>
          )}
        </PagesContext>
      </NavigationMenu.Content>
    </NavigationMenu.Item>
  );
}

/** Something laid out at its full width, and drawn as small as its place. */
function Small({ width, children }: { width: number; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const look = () => el.clientWidth && setScale(el.clientWidth / width);
    look();
    const o = new ResizeObserver(look);
    o.observe(el);
    return () => o.disconnect();
  }, [width]);
  return (
    <div ref={box} inert className="moon-mega-small">
      <div style={{ width, transform: `scale(${scale})` }}>{children}</div>
    </div>
  );
}

/** Links that belong together, with a small title. */
export function MegaMenuGroup({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className={cn("moon-mega-group", className)}>
      <p id={id}>{label}</p>
      <ul className="moon-mega-links">{children}</ul>
    </div>
  );
}

export type MegaMenuLinkProps = Omit<React.ComponentProps<"a">, "title"> & {
  href: string;
  title?: string;
  /** A few words on what is there. */
  description?: string;
  /** The page itself, or a picture of it, laid out at its full width. */
  preview?: React.ReactNode;
  /** What stands under the small page, such as “/notes”. */
  address?: string;
  /** The page you are on. */
  active?: boolean;
};

/** A link: in a panel with `title`, or on the bar itself with its words as children. */
export function MegaMenuLink({ title, description, preview, address: _, active, className, children, onClick, ...props }: MegaMenuLinkProps) {
  const { narrow, shut } = useContext(NarrowContext);
  const { now, look, width } = useContext(PagesContext);
  if (title === undefined && !narrow)
    return (
      <NavigationMenu.Item>
        <NavigationMenu.Link active={active} className={cn("moon-mega-top", className)} onClick={onClick} {...props}>
          {children}
        </NavigationMenu.Link>
      </NavigationMenu.Item>
    );
  const words = (
    <>
      {narrow && preview !== undefined && (
        <span aria-hidden className="moon-mega-thumb">
          <Small width={width}>{preview}</Small>
        </span>
      )}
      <span className="moon-mega-words">
        <span className="moon-mega-title">{title ?? children}</span>
        {description && <span className="moon-mega-more">{description}</span>}
      </span>
    </>
  );
  const shared = {
    className: cn("moon-mega-link", className),
    "data-now": !narrow && now === (title ?? props.href) ? "" : undefined,
    onPointerEnter: () => preview !== undefined && look(title ?? props.href),
    onFocus: () => preview !== undefined && look(title ?? props.href),
    children: words,
  };
  return (
    <li>
      {narrow ? (
        <a aria-current={active ? "page" : undefined} {...props} {...shared} onClick={(e) => (onClick?.(e), shut())} />
      ) : (
        <NavigationMenu.Link active={active} closeOnClick {...props} {...shared} onClick={onClick} />
      )}
    </li>
  );
}
