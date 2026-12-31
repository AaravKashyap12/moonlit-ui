"use client";

import { NotFound } from "@/registry/moonlit/not-found";
import { lightGroups } from "@/site/light";
import { SEARCH_WORDS } from "@/site/search-words";

/** Every page there is, for the pier to look through. */
const pages = [
  { href: "/components", title: "Components", note: "All of them, live" },
  ...lightGroups.flatMap((g) => [{ href: `/components/${g.id}`, title: g.title, note: "A group of components" }, ...g.parts.map((p) => ({ href: `/components/${p.id}`, title: p.name, note: p.purpose, also: `${p.called} ${SEARCH_WORDS[p.id] ?? ""}` }))]),
  { href: "/installation", title: "Installation", note: "The command, fonts and updating" },
  { href: "/theming", title: "Theming", note: "Colours, dark mode and motion" },
  { href: "/about", title: "About", note: "Who makes it, and how to reach them" },
  { href: "/sponsor", title: "Sponsor", note: "Three ways to help" },
  { href: "/agents", title: "For agents", note: "Prompts for a coding agent" },
];

/** The library's own 404, on the library's own site: how much of the address was right, and what is near the rest. */
export function Lost() {
  return <NotFound pages={pages} className="mx-auto w-full max-w-[1080px]" />;
}
