import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "not-found",
  name: "404",
  kind: "Section",
  wide: true,
  purpose: "A page that isn't there, how much of the way was, and what is near it.",
  behaviour:
    "The address is drawn as a pier. Each part of it has a lamp: the parts that exist are lit and can be pressed, and past the end of the boards the rest stand dark in the water. Under it is what is really at the end, with the nearest to what was asked for first. The boat goes where you point.",
  file: "registry/moonlit/not-found.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "end", label: "Wrong at the end" },
    { id: "start", label: "Wrong from the start" },
  ],
  checklist: [
    "Says which part of the address is wrong, and links to the part that is right",
    "Only ever links to pages on your own list, never to anything taken from the address",
    "Finds the nearest page by its address, its name or another word for it, however it is spelt: cvs brings up csv",
    "Looks through every page you give it, by name, without a server",
    "The picture is drawn here, with no file to load, and is still at rest",
  ],
  keys: [["Enter", "In the search: go to the first page found"]],
  props: [
    ["path", "string", "The address that was asked for. Defaults to the one in the browser"],
    ["pages", "{ href, title, note?, also? }[]", "The pages you have. A site map is enough. also: other words people know a page by"],
    ["title", "ReactNode", ""],
    ["heading", "h1 · h2 · h3 = h1", "The level of the title. h1, because it is a page of its own"],
    ["home", "{ label, href }", "The main link"],
    ["Pier", "lamps, lit, boat?, moon?", "The picture by itself, from the same install"],
  ],
  motion: [
    ["The lamps", "are lit one after another from the shore · 1600 ms"],
    ["The boat", "sails to what you point at · 1600 ms, quick at first and slow to settle"],
    ["Reduced motion", "the lamps are lit and the boat is there at once"],
  ],
  rules: [
    "Send the page with a 404 status, so search engines don't keep it.",
    "Give every page a short note in plain words. It is what people choose by.",
  ],
  usage: {
    imports: `import { NotFound } from "@/components/moonlit/not-found";`,
    code: `<NotFound
  pages={[
    { href: "/guides", title: "Guides", note: "How to do one thing at a time" },
    { href: "/guides/exports", title: "Taking your work with you" },
    { href: "/pricing", title: "Prices" },
  ]}
/>`,
  },
};
