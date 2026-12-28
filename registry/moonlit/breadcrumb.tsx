"use client";

import { Menu } from "@base-ui/react/menu";
import { useRender } from "@base-ui/react/use-render";
import { Ellipsis } from "lucide-react";
import { Fragment } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "./dropdown-menu";
import { cn } from "@/lib/utils";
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

/** A whole breadcrumb from a path array, folding the middle of deep paths. */
export function BreadcrumbTrail({ items, max = 4, linkRender, ...props }: BreadcrumbTrailProps) {
  const fold = items.length > max && max >= 3;
  const tail = Math.max(max - 2, 1);
  const shown: (BreadcrumbCrumb | "fold")[] = fold ? [items[0]!, "fold", ...items.slice(items.length - tail)] : items;
  const hidden = fold ? items.slice(1, items.length - tail) : [];
  return (
    <Breadcrumb {...props}>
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
              {!last && <BreadcrumbSeparator />}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
