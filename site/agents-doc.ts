import { partGroups } from "@/site/parts";
import type { PartMeta } from "@/site/parts/types";
import { parts, type Part } from "@/site/catalogue";
import { agentPrompt, installCommand, landsIn, REGISTRY_MISSING, sourceHref } from "@/site/prompt";
import { LIBRARY_NAME, REGISTRY_LIVE, SOURCE_URL } from "@/site/config";

/*
 * What a coding agent reads. A short index first (llms.txt and agents.md), then
 * one page for the part it wants (/components/<part>.md), so it never has to
 * take in the whole library to use one button. llms-full.txt is all of it in
 * one file, for an agent that can't open links.
 */

export const AGENT_RULES = [
  REGISTRY_LIVE
    ? "Install a part with the shadcn CLI rather than rewriting it from memory."
    : "Use a part's real source rather than rewriting it from memory. The registry is not published yet, so the shadcn CLI cannot install these parts.",
  "Keep each part's one considered behaviour; that is the point of the part.",
  "Use the semantic tokens (bg-card, text-muted-foreground, border). Never hard-code colours.",
  "Keep the reduced-motion paths and the focus-visible styles.",
];

const ABOUT = "Free, open-source React components (MIT) for shadcn projects, built on Base UI and Tailwind CSS 4. Each part has one considered behaviour; keep it when you use the part.";

/** A part's own page as plain text. */
export const partDocHref = (part: Pick<PartMeta, "id">, origin = "") => `${origin}/components/${part.id}.md`;

const list = (rows: string[]) => rows.map((r) => `- ${r}`);
const row = ([a, b, c]: readonly [string, string, string?]) => `\`${a}\`${b ? `: ${b}` : ""}${c ? `. ${c}` : ""}`;

/** Everything there is to know about one part. */
export function partDoc(part: Part, origin?: string) {
  const at = origin ?? "";
  return [
    `# ${part.name}`,
    ``,
    `> ${part.purpose}`,
    ``,
    part.behaviour,
    ``,
    `## Install`,
    ``,
    ...(REGISTRY_LIVE ? ["```sh", installCommand(part), "```"] : [`${REGISTRY_MISSING} The source is at ${at}${sourceHref(part)}.`]),
    ``,
    `It lands in \`${landsIn(part)}\`${part.deps.length ? ` and needs ${part.deps.map((d) => `\`${d}\``).join(", ")}` : ""}.`,
    ...(part.setup ? [``, `Once: ${part.setup.say}.`, ``, "```tsx", part.setup.code, "```"] : []),
    ...(part.usage ? [``, `## Use`, ``, "```tsx", part.usage.imports, ``, part.usage.code, "```"] : []),
    ...(part.props.length ? [``, `## Props`, ``, ...list(part.props.map(row))] : []),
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
    `See it work: ${at}/components/${part.id}. Every other part: ${at}/llms.txt`,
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
export function agentsDoc(origin = "") {
  return [
    `# ${LIBRARY_NAME}`,
    ``,
    ABOUT,
    ``,
    ...(REGISTRY_LIVE ? [] : [`## Before you start`, ``, `${REGISTRY_MISSING} The shadcn registry for ${LIBRARY_NAME} is not published, so there are no install commands. Each part's source is on its page, under Installation, Manual.`, ``]),
    `## How to use a part`,
    ``,
    `1. Find it in the list below and open its page. The page has an example, its props and when to use something else.`,
    `2. ${REGISTRY_LIVE ? "Run its install command in the project." : "Copy its source into the project."}`,
    `3. Start from the example on its page.`,
    ``,
    `## Rules for every part`,
    ``,
    ...list(AGENT_RULES),
    ``,
    `## Parts`,
    ``,
    ...parts.map((p) => `- ${p.name}: ${p.purpose} Read ${partDocHref(p, origin)}${REGISTRY_LIVE ? ` Install: \`${installCommand(p)}\`` : ` Source: ${origin}${sourceHref(p)}`}`),
    ``,
  ].join("\n");
}

/** Every part's request in one file, for an agent that can't open links. */
export const wholeDoc = (origin: string) => [agentsDoc(origin), ...parts.flatMap((p) => [`## ${p.name}`, ``, "```text", agentPrompt(p, origin), "```", ``])].join("\n");
