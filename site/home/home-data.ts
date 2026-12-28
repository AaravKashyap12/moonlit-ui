/*
 * What the home page says about people and tools. Only true things go here:
 * no invented sponsors, quotes or numbers.
 */

/** An official logo file, shown as its owner publishes it. `h` is the drawn height, set by eye so the names look one size. */
export type Logo = {
  src: string;
  /** The owner's own version for dark paper. Without one the mark is one ink, and is turned white. */
  dark?: string;
  /** The file's own proportions. */
  ratio: number;
  h: number;
  /** Where the dark file is drawn on a different sheet, its own numbers. */
  darkRatio?: number;
  darkH?: number;
};

export type Agent = {
  id: string;
  name: string;
  logo: Logo;
  /** How it is opened with a request already written, from its own documentation. */
  open: { link: (request: string) => string } | { command: (request: string) => string };
};

const q = encodeURIComponent;

/**
 * Coding agents that can read a text file and edit a project. Logos come from each
 * owner's brand page; names and launch methods were checked on 24 December 2026.
 * Three had changed that year: Cursor is now Grok Build, Windsurf is Devin Desktop,
 * and Antigravity took over from Gemini CLI. Check again before each release.
 */
export const AGENTS: Agent[] = [
  { id: "claude-code", name: "Claude Code", logo: { src: "/logos/claude-code.svg", dark: "/logos/claude-code-dark.svg", ratio: 7.276, h: 23, darkRatio: 4.096, darkH: 40.8 }, open: { link: (r) => `claude-cli://open?q=${q(r)}` } },
  { id: "codex", name: "Codex", logo: { src: "/logos/codex.svg", dark: "/logos/codex-dark.svg", ratio: 2.681, h: 46 }, open: { command: (r) => `codex "${r}"` } },
  { id: "grok-build", name: "Grok Build", logo: { src: "/logos/grok-build.png", ratio: 6.338, h: 21 }, open: { link: (r) => `cursor://anysphere.cursor-deeplink/prompt?text=${q(r)}` } },
  { id: "copilot", name: "GitHub Copilot", logo: { src: "/logos/github-copilot.png", ratio: 7.114, h: 22 }, open: { command: (r) => `copilot -i "${r}"` } },
  { id: "antigravity", name: "Google Antigravity", logo: { src: "/logos/antigravity.svg", dark: "/logos/antigravity-dark.svg", ratio: 7.774, h: 21 }, open: { link: (r) => `antigravity://open?prompt=${q(r)}` } },
  { id: "devin", name: "Devin", logo: { src: "/logos/devin.svg", ratio: 4.275, h: 25 }, open: { command: (r) => `devin -- "${r}"` } },
  { id: "opencode", name: "OpenCode", logo: { src: "/logos/opencode.svg", dark: "/logos/opencode-dark.svg", ratio: 5.565, h: 21 }, open: { command: (r) => `opencode mini --prompt "${r}"` } },
  { id: "zed", name: "Zed", logo: { src: "/logos/zed.svg", ratio: 2.969, h: 27 }, open: { link: (r) => `zed://agent?prompt=${q(r)}` } },
];

export type Review = { quote: string; name: string; role: string; href?: string };
/** Real quotes, with permission. The first is set largest. With none, the guest book is simply open for signing. */
export const REVIEWS: Review[] = [];

export type Sponsor = { name: string; href: string; logo?: Logo; tier: "lead" | "friend" };
/** The section is not on the page until there is one. Add the first here and it appears. */
export const SPONSORS: Sponsor[] = [];
