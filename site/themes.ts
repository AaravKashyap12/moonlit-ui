/*
 * Four complete shadcn themes, for the example on the Theming page. Each is
 * the colours a shadcn project already has, light and dark, and nothing else:
 * the parts mix everything they need from these.
 */
type Colours = Record<(typeof NAMES)[number], string>;
export const NAMES = ["background", "foreground", "card", "card-foreground", "popover", "popover-foreground", "primary", "primary-foreground", "secondary", "secondary-foreground", "muted", "muted-foreground", "accent", "accent-foreground", "destructive", "border", "input", "ring"] as const;
export type Theme = { id: string; name: string; light: Colours; dark: Colours };

/** Paper, ink and what lies between. Text is the same on every surface, so it is given once. */
const mixTheme = (paper: string, text: string, card: string, key: string, onKey: string, tint: string, quiet: string, red: string, line: string, field: string): Colours => ({
  background: paper,
  foreground: text,
  card,
  "card-foreground": text,
  popover: card,
  "popover-foreground": text,
  primary: key,
  "primary-foreground": onKey,
  secondary: tint,
  "secondary-foreground": text,
  muted: tint,
  "muted-foreground": quiet,
  accent: tint,
  "accent-foreground": text,
  destructive: red,
  border: line,
  input: field,
  ring: key,
});

export const THEMES: Theme[] = [
  {
    id: "paper",
    name: "Paper",
    light: mixTheme("#f7f6f3", "#1c1917", "#fdfcfa", "#1c1917", "#f7f6f3", "#eeece8", "#6b655e", "#a8392b", "rgb(28 25 23 / 0.085)", "rgb(28 25 23 / 0.14)"),
    dark: mixTheme("#100f0e", "#ecebe8", "#171615", "#ecebe8", "#100f0e", "#23211f", "#a39e97", "#e08a7c", "rgb(255 255 255 / 0.075)", "rgb(255 255 255 / 0.12)"),
  },
  {
    id: "plain",
    name: "Plain",
    light: mixTheme("#ffffff", "#0a0a0a", "#ffffff", "#171717", "#fafafa", "#f5f5f5", "#666666", "#c10007", "#e5e5e5", "#e5e5e5"),
    dark: mixTheme("#0a0a0a", "#fafafa", "#171717", "#e5e5e5", "#171717", "#262626", "#a1a1a1", "#ff6467", "rgb(255 255 255 / 0.1)", "rgb(255 255 255 / 0.15)"),
  },
  {
    id: "blue",
    name: "Blue-black",
    light: mixTheme("#f5f7fa", "#1b2a4a", "#fcfdfe", "#23407f", "#fcfdfe", "#e8edf5", "#55648a", "#a8392b", "rgb(27 42 74 / 0.1)", "rgb(27 42 74 / 0.16)"),
    dark: mixTheme("#0d1220", "#dfe6f5", "#141a2b", "#a9bff0", "#0d1220", "#1d2540", "#98a5c6", "#e08a7c", "rgb(255 255 255 / 0.09)", "rgb(255 255 255 / 0.14)"),
  },
  {
    id: "moss",
    name: "Moss",
    light: mixTheme("#f5f7f2", "#1e2a20", "#fcfdfa", "#2f5d3f", "#fcfdfa", "#e8eee3", "#55645a", "#a8392b", "rgb(30 42 32 / 0.1)", "rgb(30 42 32 / 0.16)"),
    dark: mixTheme("#0d120e", "#e2eae0", "#141a15", "#a3c9ab", "#0d120e", "#1e271f", "#99a89b", "#e08a7c", "rgb(255 255 255 / 0.08)", "rgb(255 255 255 / 0.13)"),
  },
];

const block = (selector: string, c: Colours) => `${selector} {\n${NAMES.map((n) => `  --${n}: ${c[n]};`).join("\n")}\n}`;
/** The theme as it goes into a stylesheet. */
export const cssOf = (t: Theme) => `${block(":root", t.light)}\n\n${block(".dark", t.dark)}`;
