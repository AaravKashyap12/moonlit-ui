import { partGroups, parts } from "@/site/parts";
import type { Part } from "@/site/parts/types";
import { agentPrompt, installCommand, landsIn } from "@/site/prompt";
import { LIBRARY_NAME, REGISTRY_URL, SOURCE_URL } from "@/site/config";

/*
 * What a coding agent reads. A short index first (llms.txt and agents.md), then
 * one page for the part it wants (/components/<part>.md), so it never has to
 * take in the whole library to use one button. llms-full.txt is all of it in
 * one file, for an agent that can't open links.
 */

export const AGENT_RULES = [
  "Install a part with the shadcn CLI rather than rewriting it from memory.",
  "Keep each part's one considered behaviour; that is the point of the part.",
  "Use the semantic tokens (bg-card, text-muted-foreground, border). Never hard-code colours.",
  "Keep the reduced-motion paths and the focus-visible styles.",
];

const ABOUT = "Free, open-source React components (MIT) for shadcn projects, built on Base UI and Tailwind CSS 4. Each part has one considered behaviour; keep it when you use the part.";

/** A part's own page as plain text. */
const partDocHref = (part: Pick<Part, "id">, origin: string) => `${origin}/components/${part.id}.md`;

const list = (rows: string[]) => rows.map((r) => `- ${r}`);
const row = ([a, b, c]: readonly [string, string, string?]) => `\`${a}\`${b ? `: ${b}` : ""}${c ? `. ${c}` : ""}`;

/** Everything there is to know about one part. */
export function partDoc(part: Part, origin: string) {
  return [
    `# ${part.name}`,
    ``,
    `> ${part.purpose}`,
    ``,
    part.behaviour,
    ``,
    `## Install`,
    ``,
    "```sh",
    installCommand(part.id),
    "```",
    ``,
    `It lands in \`${landsIn(part)}\`${part.deps.length ? ` and needs ${part.deps.map((d) => `\`${d}\``).join(", ")}` : ""}.`,
    ...(part.setup ? [``, `Once: ${part.setup.say}.`, ``, "```tsx", part.setup.code, "```"] : []),
    ``,
    `## Use`,
    ``,
    "```tsx",
    part.usage.imports,
    ``,
    part.usage.code,
    "```",
    ``,
    `## Props`,
    ``,
    ...list(part.props.map(row)),
    ...(part.keys.length ? [``, `## Keyboard`, ``, ...list(part.keys.map(([k, does]) => `${k}: ${does}`))] : []),
    ``,
    `## When and how to use it`,
    ``,
    ...list(part.rules),
    ``,
    `## What it already takes care of`,
    ``,
    ...list(part.checklist),
    ``,
    `## Rules for every part`,
    ``,
    ...list(AGENT_RULES),
    ``,
    `See it work: ${origin}/components/${part.id}. Every other part: ${origin}/llms.txt`,
    ``,
  ].join("\n");
}

const index = (origin: string) => partGroups.flatMap((g) => [`## ${g.title}`, ``, ...list(g.parts.map((p) => `[${p.name}](${partDocHref(p, origin)}): ${p.purpose}`)), ``]);

/** llms.txt: what this is, and where to read about each part. */
export const llmsTxt = (origin: string) =>
  [
    `# ${LIBRARY_NAME}`,
    ``,
    `> ${ABOUT}`,
    ``,
    `Each link is one part in plain text: how to install it, an example, its props, its keyboard, and when to use something else.`,
    ``,
    ...index(origin),
    `## Optional`,
    ``,
    ...list([`[Installation](${origin}/installation): setting up a project, installing by name, updating`, `[Theming](${origin}/theming): the variables every part reads`, `[agents.md](${origin}/agents.md): the rules to follow, and every install command`, `[Everything in one file](${origin}/llms-full.txt): long; only for an agent that can't open links`, `[Source](${SOURCE_URL}): the repository`]),
    ``,
  ].join("\n");

/** agents.md: the rules, then every part with its install command and its page. */
export function agentsDoc(origin: string) {
  return [
    `# ${LIBRARY_NAME}`,
    ``,
    ABOUT,
    ``,
    `## How to use a part`,
    ``,
    `1. Find it in the list below and open its page. The page has an example, its props and when to use something else.`,
    `2. Run its install command in the project. If the name isn't found there, use the part's address instead: \`${REGISTRY_URL}/<part>.json\`.`,
    `3. Start from the example on its page.`,
    `4. Put it in something with a width, because most parts take theirs from there. A \`main\` with \`mx-auto max-w-5xl\` needs \`w-full\` as well: in a new Next.js project the body is a flex column, and without it \`main\` shrinks to its content.`,
    `5. In a new Next.js project, look at the font as well. If \`globals.css\` says \`--font-sans: var(--font-sans)\` and no font in \`layout.tsx\` has \`--font-sans\` as its \`variable\`, all text is in Times. Write \`--font-sans: var(--font-geist-sans)\` there.`,
    `6. Whatever is in use, chosen or alive wears one colour, \`--moon-live\`. It follows the project's \`--primary\`, or is our blue if that is black, white or grey. For another, set it once in the project's stylesheet, in \`:root\` and in \`.dark\`. Don't edit the parts for it.`,
    ``,
    `## Rules for every part`,
    ``,
    ...list(AGENT_RULES),
    ``,
    `## Parts`,
    ``,
    ...parts.map((p) => `- ${p.name}: ${p.purpose} Read ${partDocHref(p, origin)} Install: \`${installCommand(p.id)}\``),
    ``,
  ].join("\n");
}

/** Every part's request in one file, for an agent that can't open links. */
export const wholeDoc = (origin: string) => [agentsDoc(origin), ...parts.flatMap((p) => [`## ${p.name}`, ``, "```text", agentPrompt(p), "```", ``])].join("\n");
