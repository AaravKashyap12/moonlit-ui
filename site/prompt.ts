import type { Part } from "@/site/parts/types";
import { LIBRARY_NAME, REGISTRY_URL } from "@/site/config";

/*
 * The one source for every install command and agent prompt on the site. The
 * text a visitor sees, the name a screen reader hears and what lands on the
 * clipboard are all built here, so they cannot drift apart.
 */

export const PMS = ["pnpm", "npm", "yarn", "bun"] as const;
export type PM = (typeof PMS)[number];

/** A shadcn command, as each package manager runs one. */
export const shadcn = (rest: string, pm: PM = "npm") => `${{ pnpm: "pnpm dlx", npm: "npx", yarn: "yarn dlx", bun: "bunx --bun" }[pm]} shadcn@latest ${rest}`;

/** The command that installs a part, by its id. */
export const installCommand = (id: string, pm?: PM) => shadcn(`add ${REGISTRY_URL}/${id}.json`, pm);

/** The one folder every part goes into, in the project's own components folder. */
export const FOLDER = "components/moonlit";
/** Where a part lands in a project. */
export const landsIn = (part: Part) => `${FOLDER}/${part.file.split("/").pop()}`;

/** The prompt a visitor hands to their coding agent for one part. */
export function agentPrompt(part: Part) {
  return [
    `Add the ${part.name} from ${LIBRARY_NAME} to this project.`,
    ``,
    `1. Install it: ${installCommand(part.id)}`,
    `   It lands in ${landsIn(part)} and needs ${part.deps.length ? part.deps.join(", ") : "nothing extra"}.`,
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
