import type { Part } from "@/site/catalogue";
import { LIBRARY_NAME, REGISTRY_LIVE, REGISTRY_URL } from "@/site/config";

/*
 * The one source for every install command and agent prompt on the site. The
 * text a visitor sees, the name a screen reader hears and what lands on the
 * clipboard are all built here, so they cannot drift apart.
 *
 * While the registry is unpublished (REGISTRY_LIVE false) a command would
 * fail, so nothing offers one to copy: prompts say plainly that the registry
 * is unavailable and where the source is instead.
 */

export const PMS = ["pnpm", "npm", "yarn", "bun"] as const;
export type PM = (typeof PMS)[number];

const idOf = (part: Part | string) => (typeof part === "string" ? part : part.id);

/** The registry item a command installs. */
export const registryItem = (part: Part | string) => `${REGISTRY_URL}/${idOf(part)}.json`;

/** The full install command. Only meaningful when REGISTRY_LIVE. */
export function installCommand(part: Part | string, pm: PM = "npm") {
  const url = registryItem(part);
  return { pnpm: `pnpm dlx shadcn@latest add ${url}`, npm: `npx shadcn@latest add ${url}`, yarn: `yarn dlx shadcn@latest add ${url}`, bun: `bunx --bun shadcn@latest add ${url}` }[pm];
}

/** Where a part's source can be read and copied by hand: its docs page, Installation, Manual. */
export const sourceHref = (part: Part | string) => `/components/${idOf(part)}#installation`;

/** Said wherever a command would otherwise be. */
export const REGISTRY_MISSING = "Registry unavailable. Use the supplied source or ask for it.";
export const REGISTRY_NOTE = `The ${LIBRARY_NAME} registry is not published yet, so there is no install command to copy. Take the source from the Manual tab instead.`;

/** The one folder every part goes into, in the project's own components folder. */
export const FOLDER = "components/moonlit";
/** Where a part lands in a project. */
export const landsIn = (part: Part) => `${FOLDER}/${part.file.split("/").pop()}`;

/**
 * The prompt a visitor hands to their coding agent for one part. Pass the
 * site's origin when it is known, so the agent gets a full address for the
 * source; without it the path is relative to this site.
 */
export function agentPrompt(part: Part, origin?: string) {
  const needs = part.deps.length ? part.deps.join(", ") : "nothing extra";
  const page = origin ? `${origin}/components/${part.id}` : `the ${LIBRARY_NAME} site at /components/${part.id}`;
  const step1 = REGISTRY_LIVE
    ? [`1. Install it: ${installCommand(part)}`, `   It lands in ${landsIn(part)} and needs ${needs}.`]
    : [
        `1. Get the source. ${REGISTRY_MISSING}`,
        `   There is no install command yet: the registry is not published. The source is on ${page}, under Installation, Manual.`,
        `   Put it in ${landsIn(part)}. It needs ${needs}. Do not rewrite it from memory.`,
      ];
  return [
    `Add the ${part.name} from ${LIBRARY_NAME} to this project.`,
    ``,
    ...step1,
    ...(part.setup ? [`   Once: ${part.setup.say}.`, ...part.setup.code.split("\n").map((l) => `   ${l}`)] : []),
    `2. What it is for: ${part.purpose}`,
    `3. Its behaviour, keep it: ${part.behaviour}`,
    `4. Props:`,
    ...part.props.map(([name, type, note]) => `   - ${name}: ${type}${note ? ` (${note})` : ""}`),
    `5. Rules:`,
    ...part.rules.map((r) => `   - ${r}`),
    `   - Use the semantic tokens (bg-card, text-muted-foreground, border); never hard-code colours.`,
    `   - Keep the reduced-motion paths; do not remove focus-visible styles.`,
    `6. Show me one example in context, then stop.`,
  ].join("\n");
}
