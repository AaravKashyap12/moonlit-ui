"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { AvatarGroup } from "@/registry/moonlit/avatar";
import { Dial } from "@/registry/moonlit/dial";
import { NumberStepper } from "@/registry/moonlit/number-stepper";
import { Rating } from "@/registry/moonlit/rating";
import { Switch } from "@/registry/moonlit/switch";
import { ThemeToggle } from "@/registry/moonlit/theme-toggle";
import { partById } from "@/site/catalogue";
import { demos } from "@/site/demos";
import { Mark } from "@/site/logo";
import s from "./table.module.css";

/* A table, not a grid: the best things we make, at the size they are, lying round a quiet sentence. */
const TEAM = [{ name: "Ada Okafor", tint: "#2f5bff" }, { name: "Tom Lind", tint: "#12925a" }, { name: "Priya Nair", tint: "#e0407b" }, { name: "Kofi Mensah", tint: "#c97700" }];
function Thing({ id, className }: { id: string; className: string }) {
  const Proof = demos[id].Proof;
  return <div className={`${s.thing} ${className}`}><Proof state={partById[id].states[0].id} /></div>;
}
export function Table() {
  const [n, setN] = useState<number | null>(2);
  return (
    <main id="main" className={s.table}>
      <Thing id="turntable" className={s.turntable} />
      <Thing id="globe" className={s.globe} />
      <Thing id="seats" className={s.seats} />
      <Thing id="weather" className={s.weather} />
      <Thing id="loupe" className={s.loupe} />
      <div className={`${s.thing} ${s.dial}`}><Dial aria-label="Brightness" size={96} defaultValue={64} format={(v) => `${v}%`} /></div>
      <div className={`${s.thing} ${s.sky}`}><ThemeToggle variant="sky" /></div>
      <div className={`${s.thing} ${s.stars}`}><Rating aria-label="How was it?" defaultValue={4} step={1} size={25} /></div>
      <div className={`${s.thing} ${s.team}`}><AvatarGroup people={TEAM} size="md" label="Who is here" /></div>
      <label className={`${s.thing} ${s.quiet}`}><Switch defaultChecked />Quiet hours</label>
      <div className={`${s.thing} ${s.count}`}><NumberStepper aria-label="Copies" value={n} onValueChange={setN} min={0} max={99} /></div>
      <div className={s.words}>
        <p className={s.brand}><Mark small className="size-[22px]" />Moonlit UI</p>
        <h1 className={s.head}>Try it <span>before<br />you copy it.</span></h1>
        <p className={s.sub}>Free, open-source React components. Everything on this table works, so pick something up.</p>
        <div className={s.go}><a href="/components" className={s.main}>Browse components<ArrowRight aria-hidden /></a><a href="/agents" className={s.plain}>Ask your agent</a></div>
      </div>
    </main>
  );
}
