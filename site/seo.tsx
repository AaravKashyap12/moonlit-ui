import fs from "node:fs";
import type { Metadata } from "next";
import { CALLED } from "@/site/called";
import type { Part } from "@/site/parts/types";
import { AUTHOR, LIBRARY_NAME, SITE_URL, SOURCE_URL } from "@/site/config";
import { lightGroupOf } from "@/site/light";

/*
 * What a search engine, and somebody who was sent a link, is told about a page. For the server only.
 * A title says what the thing is in the words people look for it by; a description says what it is for, and that it is
 * free. Both are true of the page, and different on every one.
 */

type About = { /** Without the library's name, which is added. */ title: string; description: string; /** The page's one address, whatever was asked for. */ path: string; image?: { url: string; alt: string } };

/** The library's own picture, for a page that has none. A page that says anything about itself has to say this too. */
const OURS = { url: "/opengraph-image.jpg", alt: fs.readFileSync("app/opengraph-image.alt.txt", "utf8").trim() };

export function pageMeta({ title, description, path, image }: About): Metadata {
  const whole = `${title} · ${LIBRARY_NAME}`;
  const { url, alt } = image ?? OURS;
  const picture = { images: [{ url, width: 1200, height: 630, alt }] };
  return {
    title: whole,
    description,
    alternates: { canonical: path },
    openGraph: { title: whole, description, url: path, siteName: LIBRARY_NAME, type: "website", locale: "en_GB", ...picture },
    twitter: { card: "summary_large_image", title: whole, description, ...picture },
  };
}

const isBlock = (part: Pick<Part, "id">) => lightGroupOf[part.id] === "Blocks and whole screens";

export function partMeta(part: Part): Metadata {
  const kind = isBlock(part) ? "React block" : "React component";
  const { title, say } = CALLED[part.id];
  // made by tools/link-pictures.mjs; a part that has none yet has the library's
  const picture = `/link/${part.id}.jpg`;
  const meta = pageMeta({
    title,
    // a search engine shows about 155 letters: the longest say less about us
    description: say ?? `${part.purpose} ${part.purpose.length > 92 ? "Free and open source, for React." : `A free, open-source ${kind} for shadcn and Tailwind.`}`,
    path: `/components/${part.id}`,
    ...(fs.existsSync(`public${picture}`) && { image: { url: picture, alt: `${part.name}, a ${kind} from ${LIBRARY_NAME}. ${part.purpose}` } }),
  });
  return { ...meta, alternates: { ...meta.alternates, types: { "text/markdown": `/components/${part.id}.md` } } };
}

/** The everyday name, for the page itself, where it isn't already in ours. */
export function alsoCalled(part: Part) {
  const plain = (s: string) => s.toLowerCase().replace(/colour/g, "color").split(/[^a-z0-9]+/).filter((w) => w && !["a", "an", "the", "of", "for", "with", "and", "component", "react"].includes(w));
  const ours = plain(`${part.name} ${part.purpose}`).map((w) => w.replace(/s$/, ""));
  const { called } = CALLED[part.id];
  return plain(called).every((w) => ours.includes(w.replace(/s$/, ""))) ? undefined : called;
}

/** A page for each group: its title for a search engine, and a sentence for whoever opens it. */
export const GROUPS: Record<string, { title: string; say: string }> = {
  showpieces: { title: "Unusual animated React components", say: "The ones people remember: a pamphlet you turn, a seal you peel, a seat you can see the stage from." },
  ai: { title: "AI chat and agent components for React", say: "For chat, agents and answers: what it did, what it read, what it will do next, and how to stop it." },
  blocks: { title: "Free blocks and screens for shadcn", say: "Sign in, pricing, checkout, an inbox, a dashboard. Whole pieces of an app, each in one install." },
  actions: { title: "React button components", say: "Buttons, and what stands in for one: copy, confirm, swipe, stamp, react." },
  feedback: { title: "React toast, alert and progress components", say: "What happened, what is happening, and what went wrong, said once and in the right place." },
  inputs: { title: "React form and input components", say: "Dates, times, money, colours, addresses, passwords. Fields that help while one fills them in." },
  navigation: { title: "React navigation components", say: "Tabs, sidebars, docks, breadcrumbs and menus that always say where you are." },
  overlays: { title: "React dialog, menu and popover components", say: "What opens over a page, does one thing, and gives the page back." },
  layout: { title: "React layout components", say: "Cards, windows, a canvas, panels to pull and lists to put in order." },
  data: { title: "React table and data components", say: "Tables, boards, timelines and calendars, for looking through a lot of things at once." },
  charts: { title: "React charts for shadcn", say: "Charts that answer a question, and let one ask the next." },
  media: { title: "React image and audio components", say: "Pictures, sound, and objects that behave like the real thing." },
  text: { title: "React text components", say: "Headlines, marks and numbers: words that do something." },
};

const absolute = (path: string) => SITE_URL + path;

/** Facts in the form search engines read (schema.org). Only what is also on the page. */
export function Facts({ of }: { of: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...of }).replace(/</g, "\\u003c") }} />;
}

const maker = { "@type": "Person", name: AUTHOR.name, url: AUTHOR.href };

export const siteFacts = {
  "@graph": [
    { "@type": "WebSite", "@id": absolute("/#site"), name: LIBRARY_NAME, alternateName: ["Moonlit", "moonlit-ui"], url: absolute("/"), author: maker },
    {
      "@type": "SoftwareSourceCode",
      name: LIBRARY_NAME,
      description: "Free, open-source React components for shadcn and Tailwind.",
      url: absolute("/"),
      codeRepository: SOURCE_URL,
      programmingLanguage: "TypeScript",
      runtimePlatform: "React",
      license: "https://opensource.org/license/mit",
      isAccessibleForFree: true,
      author: maker,
    },
  ],
};

/** The way to a page from the front, as a search engine may print it over the title. */
export const wayFacts = (steps: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: steps.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absolute(path) })),
});
