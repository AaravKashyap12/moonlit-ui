"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar } from "@/registry/moonlit/avatar";
import { ChatApp } from "@/registry/moonlit/chat-app";
import type { Demo } from "./types";
import { part } from "@/site/parts/chat-app";

const NEW = [{ id: "garden", name: "Garden", messages: [] }];
/** The same people with their pictures, and two who haven't given one. */
const FACES = [
  { id: "ada", name: "Ada Okafor", src: "/art/face-ada.avif" },
  { id: "ines", name: "Ines Moreau", src: "/art/face-ines.avif" },
  { id: "mei", name: "Mei Tanaka", src: "/art/face-mei.avif" },
  { id: "priya", name: "Priya Nair", src: "/art/face-sara.avif" },
  { id: "theo", name: "Theo Lark", tint: "#12925a" },
  { id: "hana", name: "Hana Ito", tint: "#a86400" },
];
function Proof({ state }: { state: string }) {
  return <ChatApp key={state} rooms={state === "new" ? NEW : undefined} people={state === "faces" ? FACES : undefined} className="mx-auto max-w-[1180px]" />;
}

const SAID = [["Theo Lark", "#12925a", "Tuesday?"], ["Mei Tanaka", "#0f8a8a", "Lisbon is on Tuesday."], ["Ines Moreau", "#c02c68", "Thursday at 10, then."]];
/** Tile: a talk folds up behind what it decided, and opens again. */
function Tile({ run }: { run: number }) {
  const [shut, setShut] = useState(false);
  useEffect(() => {
    if (!run) return;
    setShut(true);
    const t = setTimeout(() => setShut(false), 1700);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="flex h-[168px] w-[256px] items-center">
      <div className="moon-tray w-full text-[13px]/[18px]">
        <div className="moon-fold" data-shut={shut ? "" : undefined}>
          <div>
            <div className="space-y-2 px-2 pt-1.5 pb-2.5">
              {SAID.map(([who, tint, text]) => (
                <p key={who} className="flex items-center gap-2">
                  <Avatar name={who} tint={tint} size="xs" /> {text}
                </p>
              ))}
            </div>
          </div>
        </div>
        <div className="moon-panel flex items-center gap-2.5 px-3 py-2.5 font-[570]">
          <span className="grid size-5 place-items-center rounded-full bg-(--moon-success-soft) text-(--moon-success)">
            <Check className="size-3" strokeWidth={3} />
          </span>
          We launch on Thursday
        </div>
        <div className="moon-fold" data-shut={shut ? undefined : ""}>
          <p className="px-2.5 text-[12px]/[17px] text-muted-foreground"><span className="block pt-2 pb-1">6 messages, 9 min</span></p>
        </div>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
