"use client";

import { useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/registry/moonlit/button";
import { CheckboxItem } from "@/registry/moonlit/checkbox";
import { OtpInput } from "@/registry/moonlit/otp-input";
import { Progress } from "@/registry/moonlit/progress";
import { Slider } from "@/registry/moonlit/slider";
import { Tabs, TabsList, TabsTab } from "@/registry/moonlit/tabs";
import { Cell } from "./cell";

/* The small controls among the larger things. Each is the part itself, and `act` is what the hand does with it. */

export function SliderCell() {
  const [v, setV] = useState(24);
  return (
    <Cell id="slider" act={async (h) => {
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
export function ButtonCell() {
  const [state, setState] = useState<"rest" | "busy" | "done">("rest");
  const go = () => {
    if (state !== "rest") return;
    setState("busy");
    setTimeout(() => setState("done"), 1300);
    setTimeout(() => setState("rest"), 3600);
  };
  return (
    <Cell id="button" rest={4600} act={async (h) => { await h.click(h.find("button"), 0.62, 0.66); await h.wait(1500); }}>
      <Button onClick={go} loading={state === "busy"}>{state === "done" ? <><Check />Published</> : <>Publish<ArrowUpRight /></>}</Button>
    </Cell>
  );
}
export function TasksCell() {
  return (
    <Cell id="checkbox" act={async (h) => {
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
export function CodeCell() {
  const [code, setCode] = useState("");
  return (
    <Cell id="otp" rest={3600} act={async (h) => {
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
export function ProgressCell() {
  const [n, setN] = useState(18);
  return (
    <Cell id="progress" rest={3000} act={async (h) => {
      setN(0);
      await h.wait(300);
      for (const v of [4, 9, 13, 18, 21, 24]) { setN(v); await h.wait(420); }
      await h.wait(1500);
    }}>
      <div className="w-[216px]"><Progress label="Photographs" value={n} max={24} doneLabel="All in" /></div>
    </Cell>
  );
}
export function TabsCell() {
  return (
    <Cell id="tabs" act={async (h) => {
      const t = h.all("[role=tab]");
      for (const i of [1, 2, 0]) { await h.click(t[i], 0.62, 0.7); await h.wait(820); }
    }}>
      <Tabs defaultValue="week"><TabsList aria-label="Show">{["Day", "Week", "Year"].map((t) => <TabsTab key={t} value={t.toLowerCase()}>{t}</TabsTab>)}</TabsList></Tabs>
    </Cell>
  );
}
