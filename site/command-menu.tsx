"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/registry/moonlit/use-theme";
import { CommandMenu as Menu, type CommandItem } from "@/registry/moonlit/command-menu";
import { lightGroupOf as groupOf, lightParts as parts } from "@/site/light";
import { wordsOf } from "@/site/search";

export const OPEN_COMMAND_MENU = "open-command-menu";
export const openCommandMenu = () => window.dispatchEvent(new Event(OPEN_COMMAND_MENU));

/** Phones: a shorter placeholder, and Pages before the parts while nothing is typed. */
const NARROW = "(max-width: 559px)";
function useNarrow() {
  return useSyncExternalStore(
    (on) => {
      const mq = matchMedia(NARROW);
      mq.addEventListener("change", on);
      return () => mq.removeEventListener("change", on);
    },
    () => matchMedia(NARROW).matches,
    () => false,
  );
}

const editable = (t: EventTarget | null) =>
  t instanceof Element && !!t.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])");

/**
 * A page's own search field, if it has one in view: the catalogue's filter,
 * or anything marked data-local-search. "/" belongs to it on that page.
 */
function localSearch() {
  const fields = document.querySelectorAll<HTMLInputElement>('[data-local-search], input[type="search"]');
  for (const f of fields) {
    if (f.closest('[role="dialog"], dialog') || f.disabled) continue;
    if (f.getClientRects().length) return f;
  }
  return null;
}

/** Another modal is open (a lightbox, a drawer): "/" is not ours to take. */
const otherModal = () => !!document.querySelector('[role="dialog"][aria-modal="true"]:not([data-slot="moon-command-menu"]), dialog[open]');

/**
 * The site's ⌘K, built from the library's own command menu. One owner for
 * the shortcuts: ⌘K or Ctrl+K opens and closes it anywhere, even from a field.
 * "/" outside a field focuses the page's own search where there is one, and
 * opens this menu everywhere else.
 */
export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const narrow = useNarrow();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing || e.repeat) return;
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || editable(e.target) || otherModal()) return;
      e.preventDefault();
      const local = localSearch();
      if (local) {
        local.focus();
        local.select();
      } else setOpen(true);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_COMMAND_MENU, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_COMMAND_MENU, onOpen);
    };
  }, []);

  // keep the dialog inside what the phone can actually show, keyboard included
  useEffect(() => {
    const vv = window.visualViewport;
    if (!open || !vv) return;
    const root = document.documentElement;
    const fit = () => root.style.setProperty("--command-vh", `${Math.round(vv.height)}px`);
    fit();
    vv.addEventListener("resize", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      root.style.removeProperty("--command-vh");
    };
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const pages: CommandItem[] = [
      { id: "home", group: "Pages", label: "Home", onSelect: () => router.push("/") },
      { id: "components", group: "Pages", label: `All ${parts.length} components`, keywords: "catalogue index browse", onSelect: () => router.push("/components") },
      { id: "installation", group: "Pages", label: "Installation", keywords: "install setup getting started docs cli registry update", onSelect: () => router.push("/installation") },
      { id: "theming", group: "Pages", label: "Theming", keywords: "theme colours colors tokens variables dark mode fonts css", onSelect: () => router.push("/theming") },
      { id: "agents", group: "Pages", label: "For agents", keywords: "agents.md prompt ai", onSelect: () => router.push("/agents") },
      { id: "about", group: "Pages", label: "About", keywords: "who made by author contact email licence", onSelect: () => router.push("/about") },
      { id: "sponsor", group: "Pages", label: "Sponsor", keywords: "donate support money credits help", onSelect: () => router.push("/sponsor") },
    ];
    const components: CommandItem[] = parts.map((p) => ({
      id: p.id,
      group: groupOf[p.id] ?? "Components",
      label: p.name,
      hint: p.purpose,
      keywords: wordsOf(p),
      onSelect: () => router.push(`/components/${p.id}`),
    }));
    const theme: CommandItem = {
      id: "theme",
      group: "Actions",
      label: resolvedTheme === "dark" ? "Switch to light" : "Switch to dark",
      icon: resolvedTheme === "dark" ? <Sun /> : <Moon />,
      keywords: "theme dark light mode",
      onSelect: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
    };
    // the phone header has room for little: lead with the pages there
    return narrow ? [...pages, ...components, theme] : [...components, ...pages, theme];
  }, [router, resolvedTheme, setTheme, narrow]);

  return (
    <Menu
      open={open}
      onOpenChange={setOpen}
      items={items}
      title="Search components and pages"
      label="Search components and pages"
      placeholder={narrow ? "Search" : "Search components and pages"}
      className="max-[559px]:top-3 max-[559px]:w-[calc(100vw-1.5rem)] max-[559px]:max-h-[min(560px,calc(var(--command-vh,100dvh)-24px))]"
    />
  );
}

/** A plain button that opens the menu, for pages that offer search as a way out (the 404). */
export function SearchButton({ className, children = "Search" }: { className?: string; children?: React.ReactNode }) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={openCommandMenu} className={className}>
      {children}
    </button>
  );
}
