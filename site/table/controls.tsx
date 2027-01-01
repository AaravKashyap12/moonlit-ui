"use client";

import { useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { AvatarGroup } from "@/registry/moonlit/avatar";
import { Button } from "@/registry/moonlit/button";
import { CheckboxItem } from "@/registry/moonlit/checkbox";
import { Dial } from "@/registry/moonlit/dial";
import { NumberStepper } from "@/registry/moonlit/number-stepper";
import { OtpInput } from "@/registry/moonlit/otp-input";
import { Progress } from "@/registry/moonlit/progress";
import { Rating } from "@/registry/moonlit/rating";
import { Slider } from "@/registry/moonlit/slider";
import { Switch } from "@/registry/moonlit/switch";
import { Tabs, TabsList, TabsTab } from "@/registry/moonlit/tabs";
import { ThemeToggle } from "@/registry/moonlit/theme-toggle";
import { cn } from "@/lib/utils";
import { Cell } from "./cell";
import styles from "./table.module.css";

/* The small controls round the words. Each is the part itself, and `act` is what the hand does with it. */

export function SwitchCell({ className }: { className?: string }) {
  return (
    <Cell id="switch" className={className} act={async (h) => {
      await h.click(h.find("[role=switch]"), 0.62, 0.62);
      await h.wait(1500);
      await h.click(h.find("[role=switch]"), 0.38, 0.62);
      await h.wait(500);
    }}>
      <label className="flex items-center gap-3 text-[13.5px]/[20px] font-[540]"><Switch defaultChecked />Quiet hours</label>
    </Cell>
  );
}
export function SliderCell({ className }: { className?: string }) {
  const [v, setV] = useState(24);
  return (
    <Cell id="slider" className={className} act={async (h) => {
      const track = h.find("[data-slot=moon-slider-track]");
      await h.drag(track, [v / 100, 0.6], [0.78, 0.6], 900);
      await h.wait(500);
      await h.drag(track, [0.78, 0.6], [0.36, 0.6], 800);
      await h.wait(300);
    }}>
      <div className="w-[230px]"><Slider label="Volume" value={v} onValueChange={setV} ticks={{ minor: 5, major: 25 }} numerals={false} /></div>
    </Cell>
  );
}
export function ButtonCell({ className }: { className?: string }) {
  const [state, setState] = useState<"rest" | "busy" | "done">("rest");
  const go = () => {
    if (state !== "rest") return;
    setState("busy");
    setTimeout(() => setState("done"), 1300);
    setTimeout(() => setState("rest"), 3600);
  };
  return (
    <Cell id="button" className={className} rest={4600} act={async (h) => { await h.click(h.find("button"), 0.62, 0.66); await h.wait(1500); }}>
      <Button onClick={go} loading={state === "busy"}>{state === "done" ? <><Check />Published</> : <>Publish<ArrowUpRight /></>}</Button>
    </Cell>
  );
}
const TEAM = [
  { name: "Ada Okafor", tint: "#2f5bff" },
  { name: "Tom Lind", tint: "#12925a" },
  { name: "Priya Nair", tint: "#e0407b" },
  { name: "Kofi Mensah", tint: "#c97700" },
];
export function TeamCell({ className }: { className?: string }) {
  return (
    <Cell id="avatar" className={className} act={async (h) => {
      const all = h.all("[data-slot=moon-avatar]");
      for (const i of [0, 1, 2, 3]) { await h.to(all[i], 0.5, 0.66, i ? 320 : undefined); await h.wait(620); }
      await h.to(h.find("[data-slot=moon-avatar-group]"), 1.3, 1.6, 500);
    }}>
      <AvatarGroup people={TEAM} size="md" label="Who is here" />
    </Cell>
  );
}
export function DialCell({ className }: { className?: string }) {
  return (
    <Cell id="dial" className={className} act={async (h) => {
      const k = h.find("[role=slider]");
      if (!k) return;
      const [cx, cy] = h.at(k), r = k.clientWidth * 0.34;
      const on = (deg: number) => [cx + Math.sin((deg * Math.PI) / 180) * r, cy - Math.cos((deg * Math.PI) / 180) * r] as const;
      const now = -135 + (Number(k.getAttribute("aria-valuenow")) / 100) * 270;
      const to = now > 20 ? -70 : 88;
      const [x, y] = on(now);
      const box = k.clientWidth;
      await h.to(k, 0.5 + (x - cx) / box, 0.5 + (y - cy) / box);
      await h.wait(140);
      await h.press();
      await h.draw((q) => on(now + (to - now) * q), 1000);
      await h.wait(80);
      h.release();
      await h.wait(400);
    }}>
      <Dial aria-label="Brightness" size={98} defaultValue={32} format={(v) => `${v}%`} />
    </Cell>
  );
}
export function StepperCell({ className }: { className?: string }) {
  return (
    <Cell id="stepper" className={className} act={async (h) => {
      const b = h.all("button");
      for (let i = 0; i < 3; i++) { await h.click(b.at(-1), 0.6, 0.62); await h.wait(240); }
      await h.wait(700);
      for (let i = 0; i < 2; i++) { await h.click(b[0], 0.6, 0.62); await h.wait(260); }
    }}>
      <NumberStepper aria-label="Copies" defaultValue={2} min={0} max={99} />
    </Cell>
  );
}
/** No hand here: this one turns the whole page, and that is the reader's to do. */
export function SkyCell({ className }: { className?: string }) {
  return <Cell id="theme-toggle" className={className}><ThemeToggle variant="sky" /></Cell>;
}
export function StarsCell({ className }: { className?: string }) {
  return (
    <Cell id="rating" className={cn(styles.gold, className)} act={async (h) => {
      const box = h.find("[data-slot=moon-rating]");
      for (const i of [1, 3, 4]) { await h.to(box, (i + 0.55) / 5, 0.62, 420); await h.wait(260); }
      await h.click(box, 0.91, 0.62);
      await h.wait(900);
      await h.click(box, 0.71, 0.62);
    }}>
      <Rating aria-label="How was it?" defaultValue={4} step={1} size={25} />
    </Cell>
  );
}
export function TasksCell({ className }: { className?: string }) {
  return (
    <Cell id="checkbox" className={className} act={async (h) => {
      const c = h.all("[role=checkbox]");
      await h.click(c[1], 0.6, 0.66);
      await h.wait(1300);
      await h.click(c[1], 0.6, 0.66);
      await h.wait(300);
    }}>
      <div className="flex flex-col gap-2.5"><CheckboxItem variant="task" defaultChecked>Write the notes</CheckboxItem><CheckboxItem variant="task">Tag the build</CheckboxItem></div>
    </Cell>
  );
}
export function CodeCell({ className }: { className?: string }) {
  const [code, setCode] = useState("");
  return (
    <Cell id="otp" className={className} rest={3600} act={async (h) => {
      setCode("");
      await h.wait(400);
      await h.type(h.find("input") as HTMLInputElement, "4829", 260);
      await h.wait(1700);
      setCode("");
    }}>
      <OtpInput aria-label="Code" length={4} groupSize={4} value={code} onValueChange={setCode} onComplete={(c) => c === "4829"} />
    </Cell>
  );
}
export function ProgressCell({ className }: { className?: string }) {
  const [n, setN] = useState(18);
  return (
    <Cell id="progress" className={className} rest={3000} act={async (h) => {
      setN(0);
      await h.wait(300);
      for (const v of [4, 9, 13, 18, 21, 24]) { setN(v); await h.wait(420); }
      await h.wait(1500);
    }}>
      <div className="w-[216px]"><Progress label="Photographs" value={n} max={24} doneLabel="All in" /></div>
    </Cell>
  );
}
export function TabsCell({ className }: { className?: string }) {
  return (
    <Cell id="tabs" className={className} act={async (h) => {
      const t = h.all("[role=tab]");
      for (const i of [1, 2, 0]) { await h.click(t[i], 0.62, 0.7); await h.wait(820); }
    }}>
      <Tabs defaultValue="week"><TabsList aria-label="Show">{["Day", "Week", "Year"].map((t) => <TabsTab key={t} value={t.toLowerCase()}>{t}</TabsTab>)}</TabsList></Tabs>
    </Cell>
  );
}
