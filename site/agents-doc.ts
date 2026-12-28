import { parts } from "@/site/catalogue";
import { agentPrompt, installCommand, landsIn, REGISTRY_MISSING } from "@/site/prompt";
import { LIBRARY_NAME, REGISTRY_LIVE } from "@/site/config";

export const AGENT_RULES = [
  REGISTRY_LIVE
    ? "Install a part with the shadcn CLI rather than rewriting it from memory."
    : "Use a part's real source rather than rewriting it from memory. The registry is not published yet, so the shadcn CLI cannot install these parts.",
  "Keep each part's one considered behaviour; that is the point of the part.",
  "Use the semantic tokens (bg-card, text-muted-foreground, border). Never hard-code colours.",
  "Keep the reduced-motion paths and the focus-visible styles.",
];

/**
 * The whole library as one plain-text guide, for coding agents. Pass the
 * origin when it is known so source addresses are absolute.
 */
export function agentsDoc(origin?: string) {
  const page = (id: string) => (origin ? `${origin}/components/${id}` : `/components/${id}`);
  return [
    `# ${LIBRARY_NAME}`,
    ``,
    `Free, open-source React components (Next.js, Tailwind CSS, Base UI, Motion). Each part has one considered behaviour; keep it when you use the part.`,
    ``,
    ...(REGISTRY_LIVE
      ? []
      : [
          `## Before you start`,
          ``,
          `${REGISTRY_MISSING} The shadcn registry for ${LIBRARY_NAME} is not published, so there are no install commands. Each part's source is on its page${origin ? "" : " on this site"}, under Installation, Manual. If you cannot open that page, ask the person you are working for to paste the source.`,
          ``,
        ]),
    `## Rules for every part`,
    ...AGENT_RULES.map((r) => `- ${r}`),
    ``,
    `## Parts`,
    ...parts.map((p) =>
      REGISTRY_LIVE
        ? `- ${p.name}: ${p.purpose} Install: \`${installCommand(p)}\``
        : `- ${p.name}: ${p.purpose} Source: ${page(p.id)} (goes in ${landsIn(p)})`,
    ),
    ``,
    ...parts.flatMap((p) => [`## ${p.name}`, ``, "```text", agentPrompt(p, origin), "```", ``]),
  ].join("\n");
}
