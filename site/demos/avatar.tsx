"use client";

import { useEffect, useState } from "react";
import { Avatar, AvatarGroup, type AvatarPerson } from "@/registry/moonlit/avatar";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/avatar";

const team: AvatarPerson[] = [
  { name: "Ines Duarte", src: "/art/face-ines.avif", status: "online" },
  { name: "Kofi Mensah", src: "/art/face-kofi.avif", status: "online" },
  { name: "Mei Tanaka", src: "/art/face-mei.avif", status: "away" },
  { name: "Ravi Iyer", src: "/art/face-ravi.avif", status: "busy" },
  { name: "Sara Lind", src: "/art/face-sara.avif", status: "offline" },
  { name: "Tomás Vega", status: "away" },
  { name: "Ada Okafor", src: "/art/face-ada.avif", status: "online" },
];

function Proof({ state }: { state: string }) {
  if (state === "presence")
    return (
      <div className="flex flex-col items-center gap-6">
        <div className="flex items-end gap-5">
          <Avatar name="Ines Duarte" size="xs" status="online" />
          <Avatar name="Kofi Mensah" src="/art/face-kofi.avif" size="sm" status="online" />
          <Avatar name="Mei Tanaka" src="/art/face-mei.avif" size="md" status="away" />
          <Avatar name="Ravi Iyer" size="lg" status="busy" count={3} />
          <Avatar name="Sara Lind" src="/art/face-sara.avif" size="lg" shape="square" status="offline" />
        </div>
        <p className="max-w-xs text-center text-[13px]/[18px] text-muted-foreground">
          Solid is online, hollow is away, oxblood is busy, a grey ring is offline. The dot is cut out of the portrait,
          so it reads on any paper.
        </p>
      </div>
    );
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-xl border-[0.5px] border-(--moon-border-strong) bg-card shadow-(--moon-highlight) [--avatar-halo:var(--card)]">
      <div className="flex flex-col items-start gap-8 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:py-5">
        <div className="min-w-0">
          <p className="text-sm font-medium">Q4 brand review</p>
          <p className="text-[13px]/[18px] text-muted-foreground">Edited 4 minutes ago</p>
        </div>
        <AvatarGroup people={team} max={4} size="md" label="Editors" />
      </div>
    </div>
  );
}

/** Tile: a card, and who is on it. The name label glides over the portraits, each lifting as it arrives; at rest it stands over the first. */
function Tile({ run }: { run: number }) {
  const people = team.slice(0, 4);
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!run) return;
    setAt(0);
    const steps = [1, 2, 3, 0].map((index, i) => setTimeout(() => setAt(index), 260 + i * 640));
    return () => steps.forEach(clearTimeout);
  }, [run]);
  // centres of 44 px portraits overlapping by 8 px
  const x = 22 + at * 36;
  return (
    <div className="w-[236px] rounded-[15px] bg-card px-5 pt-4 pb-5 shadow-(--moon-elevation-sheet)">
      <p className="text-[14px]/[20px] font-medium">Spring catalogue</p>
      <p className="text-[12.5px]/[17px] text-muted-foreground">Edited 4 minutes ago</p>
      <div className="moon-avatar-group relative mt-[46px] inline-flex items-center [--avatar-halo:var(--card)]">
        <span className="moon-avatar-tag" data-visible="" data-glide="" style={{ translate: `${x}px 0` }}>
          {people[at].name.split(" ")[0]}
        </span>
        {people.map((p, i) => (
          <Avatar
            key={p.name}
            name={p.name}
            src={p.src}
            status={p.status}
            size="md"
            data-active={at === i ? "" : undefined}
            className={cn("moon-avatar-sheet relative [--avatar-size:44px]", i > 0 && "-ml-2")}
            style={{ zIndex: people.length - i + 1, width: 44, height: 44 }}
          />
        ))}
        <span className="moon-avatar-sheet relative -ml-2 inline-flex size-11 items-center justify-center rounded-full bg-secondary text-[13.5px] font-medium tabular-nums text-secondary-foreground">
          +3
        </span>
      </div>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
};
