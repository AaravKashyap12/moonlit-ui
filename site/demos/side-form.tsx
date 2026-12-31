"use client";

import { useEffect, useRef, useState } from "react";
import { SideField, SideForm } from "@/registry/moonlit/side-form";
import { cn } from "@/lib/utils";
import { Ware, wares } from "./snaps";
import type { Demo } from "./types";
import { part } from "@/site/parts/side-form";

const more = { pears: { paper: "Rough", left: "11", note: "The green one is a little darker than in the book." }, swifts: { paper: "Smooth", left: "4", note: "" }, fern: { paper: "Smooth", left: "0", note: "Print again in March." } };
type Id = (typeof wares)[number]["id"];

/** Types into a field as a person would, so that the form hears it. */
function type(root: ParentNode | null | undefined, name: string, value: string) {
  const el = root?.querySelector<HTMLInputElement>(`[name="${name}"]`);
  if (!el) return;
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")!.set!.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function Shop({ state }: { state: string }) {
  const [screen, setScreen] = useState<HTMLDivElement | null>(null);
  /** Whose form is open. One left with something in it folds to the edge, over the one before. */
  const [at, setAt] = useState<Id | null>(null);
  const [names, setNames] = useState<Record<Id, { name: string; price: string }>>(Object.fromEntries(wares.map((w) => [w.id, { name: w.name, price: w.price }])) as Record<Id, { name: string; price: string }>);
  // it opens once there is a page to open on, and somebody has been at it
  const once = useRef(false);
  useEffect(() => {
    if (!screen || state === "page" || once.current) return;
    once.current = true;
    setAt("pears");
    if (state === "open") return;
    const t = [
      window.setTimeout(() => (type(screen, "name", "Two pears, September"), type(screen, "price", "28.00")), 120),
      ...(state === "folded" ? [window.setTimeout(() => setAt(null), 200)] : []),
    ];
    return () => {
      t.forEach(clearTimeout);
      once.current = false;
    };
  }, [screen, state]);
  return (
    <div ref={setScreen} className="relative mx-auto h-[560px] w-full max-w-[860px] overflow-clip rounded-[18px] bg-background text-foreground shadow-(--moon-elevation-float)">
      <div className="h-full overflow-y-auto p-6 max-sm:p-4">
        <h2 className="text-[22px]/[28px] font-[580] tracking-[-0.022em]">Prints</h2>
        <p className="text-[13.5px]/[20px] text-muted-foreground">Three on sale. Prices go up on the first of the month.</p>
        <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3">
          {wares.map((w) => (
            <li key={w.id} className={cn("flex items-center gap-4 rounded-[15px] max-sm:gap-2.5 bg-card p-3 shadow-(--moon-elevation-sheet)")}>
              <Ware of={w.id} className="w-[76px] shrink-0 rounded-[9px] max-sm:w-[66px]" />
              <div className="min-w-0 flex-1 text-[13.5px]/[19px]"><p className="truncate text-[14.5px] font-[560]">{names[w.id].name}</p><p className="text-muted-foreground tabular-nums">£{names[w.id].price}, {+more[w.id].left ? `${more[w.id].left} left` : "none left"}</p></div>
              <button type="button" aria-label={`Change ${names[w.id].name}`} onClick={() => setAt(w.id)} className="h-9 rounded-[10px] px-3 text-[13.5px] font-[540] outline-none hover:bg-muted max-sm:px-1.5 focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:h-11">Change</button>
            </li>
          ))}
        </ul>
      </div>
      {wares.map((w, i) => (
        <div key={w.id} className="contents [&_.moon-side-tab]:bottom-(--tab)" style={{ "--tab": `${20 + i * 58}px` } as React.CSSProperties}>
          <SideForm
            title={names[w.id].name}
            open={at === w.id}
            onOpenChange={(on) => setAt(on ? w.id : null)}
            container={screen}
            onSave={async (values) => {
              await new Promise((r) => setTimeout(r, 450));
              const price = parseFloat(String(values.get("price")).replace(/[^\d.]/g, ""));
              setNames((n) => ({ ...n, [w.id]: { name: String(values.get("name")), price: Number.isFinite(price) ? price.toFixed(2) : n[w.id].price } }));
            }}
          >
            <SideField name="name" label="Name" defaultValue={w.name} />
            <SideField name="price" label="Price, in pounds" defaultValue={w.price} inputMode="decimal" />
            <SideField name="paper" label="Paper"><select defaultValue={more[w.id].paper}><option>Rough</option><option>Smooth</option><option>Cream</option></select></SideField>
            <SideField name="note" label="Note" hint="Only you see this"><textarea defaultValue={more[w.id].note} /></SideField>
          </SideForm>
        </div>
      ))}
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Shop key={state} state={state} />;
}

/** Tile: changed, folded to the edge, and back with everything in it. Drawn small. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!run) return;
    setAt(0);
    const t = [1, 2, 1, 0].map((n, i) => window.setTimeout(() => setAt(n), [500, 1700, 3000, 4400][i]));
    return () => t.forEach(clearTimeout);
  }, [run]);
  const slow = "transition-[translate] duration-[520ms] ease-(--moon-ease-drawer) motion-reduce:transition-none";
  return (
    <div className="relative h-[204px] w-[268px] overflow-clip rounded-[16px] bg-background text-[12px] text-foreground shadow-(--moon-elevation-float)">
      <div className="grid gap-2 p-3">{wares.map((w) => <div key={w.id} className="flex items-center gap-2.5 rounded-[10px] bg-card p-1.5 shadow-(--moon-elevation-sheet)"><Ware of={w.id} className="w-[54px] rounded-[6px]" /><span className="font-[540]">{w.name}</span></div>)}</div>
      <div className={cn(slow, "absolute inset-y-0 end-0 w-[158px] border-s bg-popover p-3")} style={{ translate: at === 2 ? "104% 0" : "0 0" }}>
        <p className="text-[13px] font-[570]">Two pears</p>
        {[["Name", "Two pears"], ["Price", at ? "£28.00" : "£24.00"]].map(([l, v], i) => <div key={l} className="mt-2"><p className="text-[11px]/[15px] text-muted-foreground">{l}</p><p className={cn("rounded-[7px] border px-2 py-1 tabular-nums", at && i && "border-(--moon-brand)")}>{v}</p>{i === 1 && <p className={cn("pt-0.5 text-[10.5px] text-muted-foreground", !at && "opacity-0")}>It was <span className="line-through">£24.00</span></p>}</div>)}
        <p className={cn("mt-2 rounded-[8px] py-1.5 text-center text-[11.5px] font-[540]", at ? "bg-(--moon-brand) text-(--moon-brand-foreground)" : "bg-muted text-muted-foreground")}>{at ? "Save 1 change" : "Nothing changed"}</p>
      </div>
      <div className={cn(slow, "absolute bottom-3 end-0 rounded-s-[10px] bg-popover py-1.5 ps-2.5 pe-3.5 shadow-(--moon-elevation-float)")} style={{ translate: at === 2 ? "0 0" : "104% 0" }}><p className="font-[560]">Two pears</p><p className="text-[11px]/[14px] text-muted-foreground">1 not saved</p></div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
