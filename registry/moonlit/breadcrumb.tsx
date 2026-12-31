"use client";

import { Menu } from "@base-ui/react/menu";
import { useRender } from "@base-ui/react/use-render";
import { Ellipsis } from "lucide-react";
import { Fragment, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "./dropdown-menu";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import "./moonlit.css";
import "./breadcrumb.css";

/*
 * Breadcrumb: where this page sits, in a quiet line of type.
 *
 * Ancestors are short, low-contrast links; the current page is in ink with
 * aria-current="page". A thin slash parts them and is hidden from assistive
 * tech. Long labels truncate and carry their full text as a title, set only
 * when the label is actually cut.
 *
 * Deep paths fold their middle into a "…" that opens our dropdown. The
 * hidden levels are listed in path order, each one stepped in under the one
 * before with a hairline elbow, so the menu reads as the stretch of path it
 * stands for rather than a loose list. Links colour over --moon-tempo-hover as a
 * hairline underline fades in under them, and let go over --moon-tempo-leave.
 * Nothing moves.
 *
 * It goes sideways as well as up. Give a crumb its `siblings` and the slash
 * before it opens the list that crumb came from. The list unfolds round the
 * crumb, which stays exactly where it was printed, one line among its
 * neighbours. Choose another and the list folds back onto that one.
 */

/** The landmark. Rename it with aria-label if a page has more than one. */
export function Breadcrumb({ className, ...props }: React.ComponentProps<"nav">) {
  return <nav aria-label="Breadcrumb" data-slot="moon-breadcrumb" className={cn("min-w-0", className)} {...props} />;
}

/** The ordered path. One line; labels truncate rather than wrap. */
export function BreadcrumbList({ className, ...props }: React.ComponentProps<"ol">) {
  return (
    <ol
      data-slot="moon-breadcrumb-list"
      className={cn("flex min-w-0 items-center gap-1.5 text-[13px]/[18px] text-muted-foreground", className)}
      {...props}
    />
  );
}

/** One level of the path. */
export function BreadcrumbItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="moon-breadcrumb-item" className={cn("inline-flex min-w-0 items-center", className)} {...props} />;
}

/** Sets the full label as a title only when the visible one is cut short. */
function titleIfTruncated(e: React.PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  if (el.dataset.ownTitle != null) return;
  el.title = el.scrollWidth > el.clientWidth ? (el.textContent ?? "") : "";
}

export type BreadcrumbLinkProps = useRender.ComponentProps<"a">;

/**
 * An ancestor link. Pass `render={<Link href="…" />}` to use your router's
 * link; ancestors truncate first (at most 10rem), the current page at 12rem.
 */
export function BreadcrumbLink({ className, render, title, onPointerEnter, ...props }: BreadcrumbLinkProps) {
  return useRender({
    defaultTagName: "a",
    render,
    props: {
      "data-slot": "moon-breadcrumb-link",
      "data-own-title": title != null ? "" : undefined,
      title,
      onPointerEnter: (e: React.PointerEvent<HTMLAnchorElement>) => {
        onPointerEnter?.(e);
        titleIfTruncated(e);
      },
      className: cn(
        "moon-breadcrumb-link block max-w-40 min-w-[3ch] truncate rounded-xs outline-none moon-target",
        "underline decoration-transparent decoration-1 underline-offset-[3px]",
        "hover:text-foreground hover:decoration-(--breadcrumb-rule)",
        "focus-visible:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      ),
      ...props,
    },
  });
}

/** The current page: in ink, not a link. */
export function BreadcrumbPage({ className, title, onPointerEnter, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="moon-breadcrumb-page"
      aria-current="page"
      data-own-title={title != null ? "" : undefined}
      title={title}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        titleIfTruncated(e);
      }}
      className={cn("block max-w-48 truncate text-foreground", className)}
      {...props}
    />
  );
}

/** The divider between levels: a thin slash by default. Decorative. */
export function BreadcrumbSeparator({ className, children, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      role="presentation"
      aria-hidden
      data-slot="moon-breadcrumb-separator"
      className={cn("inline-flex shrink-0 text-(--moon-subtle-foreground) [&>svg]:size-3.5", className)}
      {...props}
    >
      {children ?? (
        <svg viewBox="0 0 14 14" fill="none">
          <path d="M9.25 2.5 4.75 11.5" stroke="currentColor" strokeWidth={1} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
    </li>
  );
}

export type BreadcrumbCrumb = {
  label: string;
  /** Omit on the last crumb: it is the current page. */
  href?: string;
  /** The list this crumb is one of, itself included, in the order it is kept. The slash before it then opens that list. */
  siblings?: { label: string; href: string }[];
};

export type BreadcrumbMenuProps = {
  /** The hidden levels, in path order (outermost first). */
  items: BreadcrumbCrumb[];
  /**
   * Renders each hidden level's link, for client-side routing, e.g.
   * `(c) => <Link href={c.href!} />`. Defaults to a plain anchor.
   */
  linkRender?: (crumb: BreadcrumbCrumb) => React.ReactElement;
  className?: string;
};

const menuItemClass = cn(
  "relative flex h-8 min-w-0 cursor-default items-center gap-2 rounded-md pr-2 text-sm text-popover-foreground outline-none select-none",
  "data-highlighted:bg-foreground/[0.045]",
);

/** The "…" that stands for the hidden middle of a deep path, and its menu. */
export function BreadcrumbMenu({ items, linkRender, className }: BreadcrumbMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Show ${items.length} more ${items.length === 1 ? "level" : "levels"}`}
        data-slot="moon-breadcrumb-menu-trigger"
        className={cn(
          "-mx-1.5 inline-flex h-6 w-7 items-center justify-center rounded-md text-muted-foreground outline-none moon-target",
          "transition-[background-color,color] duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) hover:duration-(--moon-tempo-hover)",
          "hover:bg-foreground/[0.05] hover:text-foreground data-popup-open:bg-foreground/[0.06] data-popup-open:text-foreground",
          "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
          className,
        )}
      >
        <Ellipsis aria-hidden className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-w-72 min-w-44">
        {items.map((crumb, i) => (
          <Menu.LinkItem
            key={`${crumb.href}-${i}`}
            href={crumb.href}
            closeOnClick
            render={linkRender?.(crumb)}
            data-slot="moon-breadcrumb-menu-item"
            className={menuItemClass}
            // each level steps in 14 px; its elbow hangs under the start of the level above
            style={{ paddingInlineStart: 8 + i * 14, ["--elbow-x" as string]: `${8 + (i - 1) * 14 + 3}px` }}
          >
            {i > 0 && <span aria-hidden className="moon-breadcrumb-elbow" />}
            <span className="truncate">{crumb.label}</span>
          </Menu.LinkItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The slash, which turns into an arrow: one stroke, hinged in the middle. */
function Hinge() {
  return (
    <span aria-hidden className="moon-breadcrumb-hinge">
      <span />
      <span />
    </span>
  );
}

/** Lines are taller under a finger, and the list is placed by counting them. */
const COARSE = "(pointer: coarse)";
const onPointerChange = (changed: () => void) => {
  const m = window.matchMedia(COARSE);
  m.addEventListener("change", changed);
  return () => m.removeEventListener("change", changed);
};
/** As many lines as are shown at once; a longer list scrolls. */
const LINES = 9;

export type BreadcrumbNeighboursProps = {
  /** The crumb the list is opened round. */
  crumb: BreadcrumbCrumb;
  linkRender?: BreadcrumbMenuProps["linkRender"];
  open?: boolean;
  onOpenChange?: React.ComponentProps<typeof DropdownMenu>["onOpenChange"];
};

/** A slash that opens the list its crumb came from, unfolded round the crumb itself. */
export function BreadcrumbNeighbours({ crumb, linkRender, ...menu }: BreadcrumbNeighboursProps) {
  const slash = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const list = crumb.siblings ?? [];
  const here = Math.max(0, list.findIndex((s) => s.label === crumb.label));
  /** The crumb's own text, beside the slash. */
  const word = () => slash.current?.closest("li")?.nextElementSibling?.firstElementChild ?? slash.current;
  const line = useSyncExternalStore(onPointerChange, () => (window.matchMedia(COARSE).matches ? 44 : 32), () => 32);
  // the line the crumb is on, counted from the top of the card
  const slot = list.length <= LINES ? here : Math.max(here - (list.length - LINES), Math.min(here, 4));
  const height = word()?.getBoundingClientRect().height ?? 18;
  const visible = Math.min(list.length, LINES);

  return (
    <DropdownMenu {...menu}>
      <DropdownMenuTrigger
        ref={slash}
        aria-label={`Others beside ${crumb.label}`}
        data-slot="moon-breadcrumb-neighbours"
        className={cn(
          "-mx-1.5 inline-flex h-6 w-[26px] items-center justify-center rounded-md text-(--moon-subtle-foreground) outline-none moon-target",
          "transition-[background-color,color] duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) hover:duration-(--moon-tempo-hover)",
          "hover:bg-foreground/[0.05] hover:text-foreground data-popup-open:text-foreground",
          "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
        )}
      >
        <Hinge />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        ref={popup}
        anchor={word}
        align="start"
        // the card's padding and the row's: the words stand exactly on the crumb
        alignOffset={-14}
        sideOffset={-(height / 2 + 4 + slot * line + line / 2)}
        collisionAvoidance={{ side: "shift", align: "shift", fallbackAxisSide: "none" }}
        className="moon-breadcrumb-fold max-w-72 min-w-44"
        style={
          {
            "--fold-top": `${4 + slot * line}px`,
            "--fold-bottom": `${4 + (visible - 1 - slot) * line}px`,
            "--fold-line": `${line}px`,
            maxHeight: `min(var(--available-height), ${visible * line + 8}px)`,
          } as React.CSSProperties
        }
      >
        <Settle at={here - slot} line={line} />
        {list.map((s, i) => (
          <Menu.LinkItem
            key={s.href}
            href={s.href}
            closeOnClick
            render={linkRender?.(s)}
            data-slot="moon-breadcrumb-neighbour"
            data-here={i === here || undefined}
            aria-current={i === here ? "page" : undefined}
            className={cn(menuItemClass, "px-2 text-[13px]/[18px] pointer-coarse:h-11", i !== here && "text-muted-foreground data-highlighted:text-foreground")}
            onClick={() => {
              // the card closes onto the line that was chosen, and that line comes to where the crumb is
              const el = popup.current;
              if (!el) return;
              const at = i * line - el.scrollTop;
              el.style.setProperty("--fold-top", `${4 + at}px`);
              el.style.setProperty("--fold-bottom", `${4 + (visible - 1) * line - at}px`);
              el.style.setProperty("--fold-shift", `${slot * line - at}px`);
            }}
          >
            <span className="truncate">{s.label}</span>
          </Menu.LinkItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Scrolls a long list to the crumb, and gives it the keyboard, so that the arrows go to its neighbours. */
function Settle({ at, line }: { at: number; line: number }) {
  const self = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const card = self.current?.parentElement;
    if (!card) return;
    card.scrollTop = at * line;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        card.querySelector<HTMLElement>("[data-here]")?.focus({ preventScroll: true });
        card.scrollTop = at * line;
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [at, line]);
  return <span ref={self} hidden />;
}

export type BreadcrumbTrailProps = Omit<React.ComponentProps<"nav">, "children"> & {
  /** The whole path, outermost first. The last crumb is the current page. */
  items: BreadcrumbCrumb[];
  /**
   * The most crumbs to show, "…" included. Longer paths keep the first crumb
   * and the last `max - 2`, and fold the rest into the menu. Default 4.
   */
  max?: number;
  /** Renders a link for client-side routing, e.g. `(c) => <Link href={c.href!} />`. */
  linkRender?: (crumb: BreadcrumbCrumb) => React.ReactElement;
};

/** A plain slash, or one that opens the list the next crumb came from. */
function Between({ crumb, linkRender }: { crumb: BreadcrumbCrumb | "fold"; linkRender?: BreadcrumbMenuProps["linkRender"] }) {
  if (crumb === "fold" || !crumb.siblings || crumb.siblings.length < 2) return <BreadcrumbSeparator />;
  return (
    <li data-slot="moon-breadcrumb-separator" className="inline-flex shrink-0">
      <BreadcrumbNeighbours crumb={crumb} linkRender={linkRender} />
    </li>
  );
}

/** A whole breadcrumb from a path array, folding the middle of deep paths. */
export function BreadcrumbTrail({ items, max = 4, linkRender, ...props }: BreadcrumbTrailProps) {
  const fold = items.length > max && max >= 3;
  const tail = Math.max(max - 2, 1);
  const shown: (BreadcrumbCrumb | "fold")[] = fold ? [items[0]!, "fold", ...items.slice(items.length - tail)] : items;
  const hidden = fold ? items.slice(1, items.length - tail) : [];
  // a level picked from the “…” can leave a trail with no “…” in it
  const keep = useKeepFocus<HTMLElement>();
  return (
    <Breadcrumb ref={keep} {...props}>
      <BreadcrumbList>
        {shown.map((crumb, i) => {
          const last = i === shown.length - 1;
          return (
            <Fragment key={crumb === "fold" ? "fold" : `${crumb.href ?? "page"}-${i}`}>
              {/* ancestors give way first; the current page keeps its label */}
              <BreadcrumbItem className={cn(last && "shrink-0")}>
                {crumb === "fold" ? (
                  <BreadcrumbMenu items={hidden} linkRender={linkRender} />
                ) : last ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink href={crumb.href} render={linkRender?.(crumb)}>
                    {crumb.label}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!last && <Between crumb={shown[i + 1]!} linkRender={linkRender} />}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
