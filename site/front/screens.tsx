"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/registry/moonlit/tabs";
import { lightById as partById } from "@/site/light";
import { CopyLine } from "@/site/copy-line";
import { demos } from "@/site/demos";
import { WhenIdle } from "@/site/demos/lazy-demo";
import { installCommand } from "@/site/prompt";
import s from "./front.module.css";

/** Whole screens, one at a time in one window, so that changing from one to another moves nothing else on the page. */
const SCREENS = ["inbox", "dashboard", "notification-settings", "pricing", "changelog", "sign-in"];
const SHORT: Record<string, string> = { "notification-settings": "Notifications" };

export function Screens() {
  const [id, setId] = useState(SCREENS[0]);
  return (
    <section id="screens" aria-labelledby="screens-title" className="mx-auto w-full max-w-[1240px] scroll-mt-24 px-4 pt-28 sm:px-8 sm:pt-36">
      <Tabs value={id} onValueChange={(v) => setId(String(v))}>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div>
            <h2 id="screens-title" className={s.title}>Whole screens, too.</h2>
            <p className={s.under}>One command each. Every part in them is yours to change.</p>
          </div>
          <TabsList aria-label="Screens" className="max-w-full">
            {SCREENS.map((v) => <TabsTab key={v} value={v}>{SHORT[v] ?? partById[v].name}</TabsTab>)}
          </TabsList>
        </div>
        <WhenIdle value>
          {SCREENS.map((v) => {
            const Proof = demos[v].Proof;
            return (
              <TabsPanel key={v} value={v} className="mt-7">
                <div data-example className={s.screen} tabIndex={-1}>
                  <div className="m-auto w-full"><Proof state={partById[v].states[0].id} /></div>
                </div>
              </TabsPanel>
            );
          })}
        </WhenIdle>
      </Tabs>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <CopyLine value={installCommand(id)} className="w-full max-w-[560px]" />
        <a href={`/components/${id}`} className="link-ink text-[14px]/[20px]">Open {partById[id].name.toLowerCase()} on its own page</a>
      </div>
    </section>
  );
}
