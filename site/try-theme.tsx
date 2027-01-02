"use client";

import { useState } from "react";
import { Badge } from "@/registry/moonlit/badge";
import { Button } from "@/registry/moonlit/button";
import { CheckboxItem } from "@/registry/moonlit/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/registry/moonlit/field";
import { Input } from "@/registry/moonlit/input";
import { QuantityField } from "@/registry/moonlit/quantity-field";
import { RangeDots } from "@/registry/moonlit/range-dots";
import { Slider } from "@/registry/moonlit/slider";
import { Switch } from "@/registry/moonlit/switch";
import { Tabs, TabsList, TabsTab } from "@/registry/moonlit/tabs";
import { useTheme } from "@/registry/moonlit/use-theme";
import { cn } from "@/lib/utils";
import { focus, hair } from "@/site/docs";
import { THEMES } from "@/site/themes";

/*
 * The example on the Theming page: real parts in a theme of the reader's choosing. What they are styled with comes with
 * that page alone (site/sheets.ts), and the site's own exact colours stay out of it (app/globals.css).
 */

const TEMPI = [
  ["quick", "Quicker", 0.6],
  ["made", "As made", 1],
  ["slow", "Slower", 1.7],
] as const;
const TIMES = { hover: 280, leave: 440, release: 260, open: 340, close: 220, sheet: 520, mark: 360, swap: 400, drift: 640, turn: 760 };

function Swatch({ colours }: { colours: { background: string; primary: string } }) {
  return <span aria-hidden className="size-3.5 rounded-full shadow-[inset_0_0_0_1px_rgb(from_var(--foreground)_r_g_b/0.2)]" style={{ background: `linear-gradient(135deg, ${colours.background} 50%, ${colours.primary} 50%)` }} />;
}

/** What a printer has on the shelf: how heavy, and how many of each. */
const PAPERS = ([[60, 2], [70, 3], [80, 8], [90, 7], [100, 9], [110, 6], [120, 7], [130, 4], [140, 5], [160, 6], [170, 3], [200, 5], [220, 2], [250, 4], [300, 3]] as const).flatMap(([grams, many]) =>
  Array.from({ length: many }, (_, i) => ({ id: `${grams}-${i}`, value: grams, label: `${grams} gram paper` })),
);

/** Real parts in a theme of the reader's choosing. */
export function TryTheme({ theme, setTheme }: { theme: (typeof THEMES)[number]; setTheme: (id: string) => void }) {
  const { resolvedTheme: resolved } = useTheme();
  const [tempo, setTempo] = useState<string>("made");
  const c = theme[resolved === "dark" ? "dark" : "light"];
  const by = TEMPI.find(([id]) => id === tempo)![2];
  const vars = {
    ...Object.fromEntries(Object.entries(c).map(([n, v]) => [`--${n}`, v])),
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
        <div className="mx-auto grid w-full max-w-[460px] grid-cols-[minmax(0,1fr)] items-start gap-5 md:max-w-[740px] md:grid-cols-2">
          <div className="rounded-[14px] bg-card p-5 text-card-foreground shadow-(--moon-elevation-sheet) sm:p-6">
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
          {/* in these two the live colour is seen at once */}
          <div className="flex flex-col items-center gap-5">
            <QuantityField label="Copies for the shop" noun={["copy", "copies"]} price={4.2} breaks={[{ from: 6, price: 3.4 }, { from: 12, price: 2.95 }]} max={40} defaultValue={5} />
            <RangeDots label="Weight of the paper" items={PAPERS} noun={["paper", "papers"]} format={(v) => `${v} g`} min={50} max={310} step={10} defaultValue={[90, 160]} />
          </div>
        </div>
      </div>
    </div>
  );
}
