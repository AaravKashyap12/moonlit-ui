"use client";

// on every page, before any example has come
import "@/site/still";

/**
 * The first stop for a keyboard: straight past the nav to the page's content.
 * It lands on <main>, or on the first heading where a page has no <main>,
 * clear of the floating nav, and the next Tab continues from there.
 */
export function SkipLink() {
  return (
    <a
      href="#main"
      onClick={(e) => {
        const target = document.querySelector<HTMLElement>("#main, main") ?? document.querySelector<HTMLElement>("h1");
        if (!target) return;
        e.preventDefault();
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        const top = target.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
        target.focus({ preventScroll: true });
      }}
      className="fixed top-3 left-3 z-[200] flex h-10 -translate-y-[200%] items-center rounded-full bg-foreground px-4 text-[13.5px] font-medium text-background focus-visible:translate-y-0 focus-visible:outline-offset-2"
    >
      Skip to content
    </a>
  );
}
