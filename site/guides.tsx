"use client";

import { useState } from "react";
import { Badge } from "@/registry/moonlit/badge";
import { Button } from "@/registry/moonlit/button";
import { CheckboxItem } from "@/registry/moonlit/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/registry/moonlit/field";
import { Input } from "@/registry/moonlit/input";
import { Slider } from "@/registry/moonlit/slider";
import { Switch } from "@/registry/moonlit/switch";
import { Tabs, TabsList, TabsTab } from "@/registry/moonlit/tabs";
import { useTheme } from "@/registry/moonlit/use-theme";
import { cn } from "@/lib/utils";
import { CodeBlock, Command, focus, hair, Heading, OnThisPage, Sidebar, Table, usePm } from "@/site/docs";
import { A } from "@/site/letter";
import { FOLDER, installCommand, shadcn } from "@/site/prompt";
import { LIBRARY_NAME, REGISTRY_NAME, REGISTRY_URL } from "@/site/config";
import { cssOf, THEMES } from "@/site/themes";

/* The two guides: getting a part into a project, and making it look like yours. They share the part pages' frame (site/docs.tsx). */

function Guide({ id, title, lede, toc, children }: { id: string; title: string; lede: string; toc: [string, string][]; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[1320px] grid-cols-1 px-4 pt-3 pb-24 sm:px-10 sm:pt-8 lg:grid-cols-[196px_32px_minmax(0,1fr)] xl:grid-cols-[196px_32px_minmax(0,808px)_28px_176px] xl:justify-center">
      <Sidebar current={id} className="lg:col-start-1 lg:row-start-1" />
      <article className="min-w-0 lg:col-start-3">
        <header>
          <p className="flex h-6 items-center text-[14px] leading-5 text-muted-foreground sm:h-8">Getting started</p>
          <h1 className="mt-0.5 text-[36px] leading-[40px] font-semibold tracking-[-0.03em] text-balance">{title}</h1>
          <p className="mt-1.5 max-w-[600px] text-[16px] leading-[25px] text-pretty text-muted-foreground sm:mt-2">{lede}</p>
        </header>
        {children}
      </article>
      <OnThisPage items={toc} className="xl:col-start-5 xl:row-start-1 xl:mt-14" />
    </div>
  );
}

const P = ({ children, className }: { children: React.ReactNode; className?: string }) => <p className={cn("max-w-[680px] text-[15px] leading-[24px] text-pretty text-muted-foreground [&:not(:first-child,h2+*)]:mt-4 [&+:not(h2)]:mt-4", className)}>{children}</p>;
const C = ({ children }: { children: React.ReactNode }) => <code className="rounded-[5px] bg-muted px-1.5 py-0.5 font-mono text-[12.5px] whitespace-nowrap text-foreground">{children}</code>;

/* ---------- installation ---------- */

const FIRST = `import { Button } from "@/components/moonlit/button";

export default function Page() {
  return <Button>Send invoice</Button>;
}`;

const FONTS = `import { Newsreader } from "next/font/google";

const newsreader = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-newsreader" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={newsreader.variable}>
      <body>{children}</body>
    </html>
  );
}`;

export function InstallationGuide() {
  const [pm, setPm] = usePm();
  return (
    <Guide
      id="installation"
      title="Installation"
      lede="Each part is copied into your project as source you own. There’s no package to depend on, and you take only the parts you want."
      toc={[["before", "Before you start"], ["add", "Add a part"], ["use", "Use it"], ["names", "Install by name"], ["fonts", "Fonts"], ["once", "Parts that need one line more"], ["hand", "By hand"], ["update", "Updating a part"], ["trouble", "If something looks wrong"]]}
    >
      <Heading id="before">Before you start</Heading>
      <P>
        You need a React 19 project with Tailwind CSS 4 and shadcn set up: Next.js, Vite, or any other that shadcn supports. If you already use shadcn components, you’re ready. If not, run this in the project’s folder and answer its questions:
      </P>
      <Command cmd={shadcn("init", pm)} pm={pm} setPm={setPm} />

      <Heading id="add">Add a part</Heading>
      <P>Every part’s page has its own command. This one adds the button:</P>
      <Command cmd={installCommand("button", pm)} pm={pm} setPm={setPm} />
      <P>
        It puts the button’s files in <C>{FOLDER}</C>, with a small stylesheet the parts share, and installs the packages they need. Nothing else in your project is changed, and your own <C>components/ui</C> is left alone.
      </P>

      <Heading id="use">Use it</Heading>
      <CodeBlock code={FIRST} label="Copy example" />
      <P>
        Each part brings its own styles, so there’s nothing to add to your CSS. The colours are your theme’s; <A href="/theming">Theming</A> says which.
      </P>

      <Heading id="names">Install by name</Heading>
      <P>
        {LIBRARY_NAME} is in shadcn’s directory, so the names work in any shadcn project, with nothing to set up. Ask for as many as you like at once:
      </P>
      <Command cmd={shadcn(`add ${["dialog", "field", "table"].map((id) => `${REGISTRY_NAME}/${id}`).join(" ")}`, pm)} pm={pm} setPm={setPm} />
      <P>
        A part’s name is the last word of its page’s address: the page at <C>/components/date</C> is <C>{REGISTRY_NAME}/date</C>. It takes shadcn 4.7 or newer, which <C>@latest</C> always is.
      </P>
      <P>If a project can’t read shadcn’s directory, give the part’s address in place of its name:</P>
      <Command cmd={shadcn(`add ${REGISTRY_URL}/date.json`, pm)} pm={pm} setPm={setPm} />
      <P>
        Where shadcn’s site can’t be reached at all, copy the part <A href="#hand">by hand</A>.
      </P>

      <Heading id="fonts">Fonts</Heading>
      <P>
        The parts use your project’s own typeface. One more is optional: Newsreader, for the few words set in italic. Without it they fall back to a serif such as Georgia. In Next.js:
      </P>
      <CodeBlock code={FONTS} label="Copy fonts" />
      <P>
        Anywhere else, load it your usual way and set <C>--font-newsreader</C> to its name.
      </P>

      <Heading id="once">Parts that need one line more</Heading>
      <P>
        <A href="/components/toast#installation">Toast</A>, <A href="/components/bin#installation">Delete to bin</A> and <A href="/components/theme-toggle#installation">Theme toggle</A> need one thing added to your layout, once. Their pages show what.
      </P>

      <Heading id="hand">By hand</Heading>
      <P>
        You don’t have to use the command. On a part’s page, under Installation, choose Manual: it lists the packages and every file, ready to copy.
      </P>

      <Heading id="update">Updating a part</Heading>
      <P>
        The files are yours to edit, so nothing updates by itself. To take the latest version, commit your work, then add the part again:
      </P>
      <Command cmd={`${installCommand("button", pm)} --overwrite`} pm={pm} setPm={setPm} />
      <P>That replaces your copy, changes and all. Look at the difference in Git, and keep what you want from each.</P>

      <Heading id="trouble">If something looks wrong</Heading>
      <Table
        head={["What you see", "What to do"]}
        rows={[
          ["No colour, or clear backgrounds", <>Your theme has no value for a variable the part reads. Check that your stylesheet has shadcn’s, such as <C>--card</C> and <C>--border</C>.</>],
          ["All the text in Times", <>In a new Next.js project, shadcn’s set-up can leave <C>--font-sans</C> pointing at itself. In <C>globals.css</C>, set it to <C>var(--font-geist-sans)</C>, the font that Next.js brings.</>],
          ["Stays light in dark mode", <>Dark colours apply under a <C>.dark</C> class, as in shadcn. Make sure your theme switch puts it on <C>&lt;html&gt;</C>.</>],
          ["Can’t find @/lib/utils", <>Run shadcn’s <C>init</C>; it creates that file. If yours is somewhere else, set <C>aliases.utils</C> in components.json.</>],
          ["A folder called @components", <>The shadcn command is older than 4.7. Delete that folder, and add the part again with <C>shadcn@latest</C>.</>],
          ["Squeezed into a narrow strip", <>Most parts are as wide as what they stand in. In a new Next.js project the body is a flex column, and there a <C>main</C> with <C>margin: 0 auto</C> shrinks to its content. Give it <C>width: 100%</C> as well, or <C>w-full</C>.</>],
          ["No movement at all", "Your system asks for reduced motion. The parts follow it, and change without travelling."],
        ].map(([a, b]) => [<span key="a" className="font-sans text-[14px] whitespace-normal">{a}</span>, b])}
      />
    </Guide>
  );
}

/* ---------- theming ---------- */

const TEMPI = [
  ["quick", "Quicker", 0.6],
  ["made", "As made", 1],
  ["slow", "Slower", 1.7],
] as const;
const TIMES = { hover: 280, leave: 440, release: 260, open: 340, close: 220, sheet: 520, mark: 360, swap: 400, drift: 640, turn: 760 };

function Swatch({ colours }: { colours: { background: string; primary: string } }) {
  return <span aria-hidden className="size-3.5 rounded-full shadow-[inset_0_0_0_1px_rgb(from_var(--foreground)_r_g_b/0.2)]" style={{ background: `linear-gradient(135deg, ${colours.background} 50%, ${colours.primary} 50%)` }} />;
}

/** Real parts in a theme of the reader's choosing. */
function Tryout({ theme, setTheme }: { theme: (typeof THEMES)[number]; setTheme: (id: string) => void }) {
  const { resolvedTheme: resolved } = useTheme();
  const [tempo, setTempo] = useState<string>("made");
  const c = theme[resolved === "dark" ? "dark" : "light"];
  const by = TEMPI.find(([id]) => id === tempo)![2];
  const vars = {
    ...Object.fromEntries(Object.entries(c).map(([n, v]) => [`--${n}`, v])),
    // the site names a few of its own shades; in this panel they are mixed from the theme, as they are in a project
    "--subtle-foreground": c["muted-foreground"],
    "--border-strong": `rgb(from ${c.foreground} r g b / 0.15)`,
    "--brand": c.primary,
    "--brand-foreground": c["primary-foreground"],
    "--brand-soft": `rgb(from ${c.primary} r g b / 0.06)`,
    "--destructive-soft": `rgb(from ${c.destructive} r g b / 0.08)`,
    ...(by === 1 ? {} : { ...Object.fromEntries(Object.entries(TIMES).map(([n, ms]) => [`--moon-tempo-${n}`, `${Math.round(ms * by)}ms`])), "--moon-duration-glide": `${700 * by}ms`, "--moon-duration-snap": `${420 * by}ms` }),
  } as React.CSSProperties;
  return (
    <div className={cn("overflow-hidden rounded-[16px]", hair)}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div role="radiogroup" aria-label="Theme" className="flex flex-wrap items-center gap-1">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={t.id === theme.id}
              onClick={() => setTheme(t.id)}
              className={cn("flex h-9 items-center gap-2 rounded-[9px] px-3 text-[13.5px] text-muted-foreground quiet hover:text-foreground aria-checked:bg-foreground/[0.06] aria-checked:text-foreground", focus)}
            >
              <Swatch colours={t[resolved === "dark" ? "dark" : "light"]} />
              {t.name}
            </button>
          ))}
        </div>
        <Tabs value={tempo} onValueChange={(v) => setTempo(String(v))}>
          <TabsList aria-label="Tempo">
            {TEMPI.map(([id, label]) => (
              <TabsTab key={id} value={id}>
                {label}
              </TabsTab>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <div data-tryout className={cn(resolved === "dark" ? "dark" : "light", "border-t-[0.5px] border-foreground/12 bg-background px-4 py-8 text-foreground sm:px-10 sm:py-10")} style={vars}>
        <div className="mx-auto w-full max-w-[460px] rounded-[14px] bg-card p-5 text-card-foreground shadow-(--moon-elevation-sheet) sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-[17px] leading-6 font-medium tracking-[-0.01em]">Print run</p>
            <span className="flex gap-2">
              <Badge phase={0.5}>On press</Badge>
              <Badge tone="destructive">Late</Badge>
            </span>
          </div>
          <div className="mt-5 flex flex-col gap-5">
            <Field name="title">
              <FieldLabel>Title</FieldLabel>
              <Input defaultValue="Winter catalogue" />
              <FieldDescription>Printed on the spine.</FieldDescription>
            </Field>
            <Slider label="Copies, in hundreds" defaultValue={12} min={2} max={24} ticks={{ minor: 1, major: 2 }} />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <CheckboxItem defaultChecked>Fold and stitch</CheckboxItem>
              <label className="flex items-center gap-3 text-sm">
                Rush
                <Switch />
              </label>
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary">Save draft</Button>
            <Button>Send to press</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

const ONE = `:root {
  --moon-tempo-open: 200ms; /* menus open quicker */
  --moon-success: #1f6f5c; /* a greener green */
}

.dark {
  --moon-success: #7cc4ae;
}`;

export function ThemingGuide() {
  const [id, setId] = useState("paper");
  const theme = THEMES.find((t) => t.id === id)!;
  return (
    <Guide
      id="theming"
      title="Theming"
      lede={`${LIBRARY_NAME} has no theme of its own to learn. Every part reads the colours your shadcn project already has, so it looks like the rest of your app from the start.`}
      toc={[["try", "Try it"], ["colours", "Colours it reads"], ["own", "Its own variables"], ["dark", "Dark mode"], ["motion", "Motion"], ["one", "Changing one part"]]}
    >
      <Heading id="try">Try it</Heading>
      <P>These are the real parts. Choose a theme, use them, and change how quickly they move.</P>
      <Tryout theme={theme} setTheme={setId} />
      <div className="mt-3">
        <CodeBlock short code={cssOf(theme)} label={`Copy ${theme.name}`} />
      </div>
      <P>
        That’s the whole theme. Paste it into your main stylesheet in place of the <C>:root</C> and <C>.dark</C> blocks shadcn put there. These are plain CSS colours; <C>oklch()</C> works as well.
      </P>

      <Heading id="colours">Colours it reads</Heading>
      <Table
        head={["Variable", "Used for"]}
        rows={[
          ["--foreground", "Text, icons, ticks and drawings. Most tints and hairlines are mixed from it"],
          ["--muted-foreground", "Hints, captions and units"],
          ["--background", "The page behind a part, and the gap in a focus ring"],
          ["--card, --popover", "Sheets on the page, and sheets above it: menus, dialogs"],
          ["--primary, --primary-foreground", "The main button, and a solid badge"],
          ["--secondary, --muted, --accent", "Quiet fills: a badge, a field, a row under the pointer"],
          ["--destructive", "Errors, and anything that deletes"],
          ["--border", "Lines between things"],
          ["--ring", "The keyboard focus ring"],
          ["--radius", "Corners, through Tailwind’s rounded classes. A few parts keep a corner of their own"],
        ]}
      />

      <Heading id="own">Its own variables</Heading>
      <P>
        The rest are the library’s, in <C>{FOLDER}/moonlit.css</C>. All of them start with <C>--moon-</C>, so they can’t clash with yours. Set one in your own stylesheet and yours wins; you don’t need to edit that file.
      </P>
      <CodeBlock code={ONE} label="Copy example" />
      <div className="mt-4">
        <Table
          head={["Variable", "As made", "What it sets"]}
          rows={[
            ["--moon-success, -foreground, -soft", "#2f6a4c", "Done, approved, paid: the ink, the text on it, and its tint"],
            ["--moon-warning, -foreground, -soft", "#85601a", "Needs a look"],
            ["--moon-ink-oxblood, -green, -blue, -graphite", "#9a2f24 …", "The four inks for Stamp"],
            ["--moon-elevation-control, -float, -overlay, -sheet", "shadows", "How high a thing sits: a control, a menu, a dialog, a card"],
            ["--moon-scrim, --moon-halftone", "22%, 16%", "What a dialog lays over the page"],
            ["--moon-font-sans, -mono, -editorial", "your fonts", "Typefaces: see Installation, Fonts"],
          ]}
        />
      </div>

      <Heading id="dark">Dark mode</Heading>
      <P>
        Dark colours apply inside anything with the class <C>.dark</C>, as in shadcn. Usually that’s <C>&lt;html&gt;</C>, but any element can carry it, and <C>.light</C> turns it back: a dark panel on a light page needs nothing more than the class. <A href="/components/theme-toggle">Theme toggle</A> switches the whole page and remembers the choice.
      </P>

      <Heading id="motion">Motion</Heading>
      <P>The parts answer at once and settle slowly. Each kind of movement has one length, shared by every part:</P>
      <Table
        head={["Variable", "As made", "What moves"]}
        rows={[
          ["--moon-tempo-hover, -leave", "280, 440 ms", "Colour arriving under a pointer, and letting go"],
          ["--moon-tempo-open, -close", "340, 220 ms", "Menus, popovers, tooltips"],
          ["--moon-tempo-sheet", "520 ms", "Dialogs and drawers"],
          ["--moon-tempo-mark", "360 ms", "Ticks and markers"],
          ["--moon-tempo-swap", "400 ms", "One thing taking another’s place"],
          ["--moon-tempo-drift, -turn", "640, 760 ms", "Decoration: arrows, underlines, letters turning over"],
        ]}
      />
      <P>When someone’s system asks for reduced motion, the parts change without travelling. You don’t have to do anything for that.</P>

      <Heading id="one">Changing one part</Heading>
      <P>
        For one use, pass <C>className</C>. Nearly every part takes it, and Tailwind classes there win over the part’s own. For every use, open the file in <C>{FOLDER}</C> and change it. It’s your code now.
      </P>
    </Guide>
  );
}
