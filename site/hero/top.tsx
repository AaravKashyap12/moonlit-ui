import { ThemeToggle } from "@/registry/moonlit/theme-toggle";
import { LIBRARY_NAME, SOURCE_URL } from "@/site/config";
import { Mark } from "@/site/logo";
import { cn } from "@/lib/utils";
import h from "./hero.module.css";

/** The name and the way about, set in the page like anything else on it. The bar takes over once the reader has set off. */
export function Top({ className }: { className?: string }) {
  return (
    <header className={cn(h.top, className)}>
      <a href="/" aria-label={`${LIBRARY_NAME}, home`} className={cn(h.home, "mark-host")}><Mark small className="size-[21px]" />{LIBRARY_NAME}</a>
      <Links />
    </header>
  );
}

export function Links({ className }: { className?: string }) {
  return (
    <nav aria-label="Pages" className={cn(h.links, className)}>
      <a href="/components">Components</a>
      <a href="/agents">For agents</a>
      <a href={SOURCE_URL}>GitHub</a>
      <ThemeToggle className={h.theme} />
    </nav>
  );
}
