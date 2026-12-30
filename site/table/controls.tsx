"use client";

import { useRef, useState } from "react";
import { AlignCenter, AlignLeft, AlignRight, ArrowUpRight, Check } from "lucide-react";
import { AvatarGroup } from "@/registry/moonlit/avatar";
import { Button } from "@/registry/moonlit/button";
import { CheckboxItem } from "@/registry/moonlit/checkbox";
import { Dial } from "@/registry/moonlit/dial";
import { KbdShortcut } from "@/registry/moonlit/kbd";
import { NumberStepper } from "@/registry/moonlit/number-stepper";
import { OtpInput } from "@/registry/moonlit/otp-input";
import { Progress } from "@/registry/moonlit/progress";
import { Radio, RadioGroup } from "@/registry/moonlit/radio-group";
import { Rating } from "@/registry/moonlit/rating";
import { Slider } from "@/registry/moonlit/slider";
import { Stat } from "@/registry/moonlit/stat";
import { Switch } from "@/registry/moonlit/switch";
import { Tabs, TabsList, TabsTab } from "@/registry/moonlit/tabs";
import { TagInput } from "@/registry/moonlit/tag-input";
import { ThemeToggle } from "@/registry/moonlit/theme-toggle";
import { TrashButton } from "@/registry/moonlit/trash-button";
import { TooltipToolbar, TooltipToolbarButton } from "@/registry/moonlit/tooltip";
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
export function ToolbarCell({ className }: { className?: string }) {
  const [side, setSide] = useState("left");
  const all = [["left", "Left", AlignLeft], ["centre", "Centre", AlignCenter], ["right", "Right", AlignRight]] as const;
  return (
    <Cell id="tooltip" className={className} name="Toolbar" act={async (h) => {
      const b = h.all("button[aria-pressed]");
      for (const i of [1, 2, 0]) { await h.click(b[i], 0.6, 0.62); await h.wait(700); }
    }}>
      <TooltipToolbar aria-label="Line up the text">
        {all.map(([id, label, Icon]) => <TooltipToolbarButton key={id} label={label} pressed={side === id} onClick={() => setSide(id)}><Icon /></TooltipToolbarButton>)}
      </TooltipToolbar>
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
export function RadioCell({ className }: { className?: string }) {
  return (
    <Cell id="radio" className={className} act={async (h) => {
      const r = h.all("[role=radio]");
      for (const i of [1, 2, 0]) { await h.click(r[i], 0.62, 0.66); await h.wait(780); }
    }}>
      <RadioGroup aria-label="How often" defaultValue="daily" className="gap-2.5 text-[13.5px]/[20px] font-[500]">
        {[["daily", "Every day"], ["weekly", "Every week"], ["never", "Not at all"]].map(([v, t]) => <label key={v} className="flex items-center gap-2.5"><Radio value={v} />{t}</label>)}
      </RadioGroup>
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
export function TagsCell({ className }: { className?: string }) {
  const [tags, setTags] = useState(["Paper", "Type"]);
  const next = useRef(["Colour", "Print", "Ink"]);
  return (
    <Cell id="tags" className={className} rest={3400} act={async (h) => {
      await h.to(h.find("input"), 0.4, 0.6);
      const word = next.current.shift()!;
      next.current.push(word);
      setTags((t) => [...t.filter((x) => x !== word).slice(-1), word]);
      await h.wait(1500);
    }}>
      <div className="w-[224px]"><TagInput aria-label="Subjects" value={tags} onValueChange={setTags} placeholder="" max={4} /></div>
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
export function StatCell({ className }: { className?: string }) {
  const [n, setN] = useState(0);
  const data = [31, 34, 33, 39, 42, 41, 47, 52, 58].map((v, i) => v + ((n * 7 + i * 3) % 9));
  return (
    <Cell id="stat" className={className} rest={5200} act={async (h) => { setN((x) => x + 1); await h.wait(900); }}>
      <div className="w-[250px] [zoom:0.8]"><Stat label="Orders today" value={318 + n * 7} change={0.082} data={data} live /></div>
    </Cell>
  );
}
export function KeysCell({ className }: { className?: string }) {
  const [down, setDown] = useState(false);
  return (
    <Cell id="kbd" className={className} act={async (h) => { setDown(true); await h.wait(220); setDown(false); await h.wait(900); }}>
      <div className="flex items-center gap-3 text-[13.5px]/[20px] font-[520]"><KbdShortcut keys={["mod", "K"]} pressed={down} />Search</div>
    </Cell>
  );
}
export function BinCell({ className }: { className?: string }) {
  return (
    <Cell id="bin" className={className} rest={4200} act={async (h) => { await h.click(h.find("button"), 0.6, 0.66); await h.wait(1700); }}>
      <TrashButton variant="secondary" row={false}>Throw away</TrashButton>
    </Cell>
  );
}
