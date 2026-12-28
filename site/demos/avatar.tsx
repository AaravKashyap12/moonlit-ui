"use client";

import { useEffect, useState } from "react";
import { Avatar, AvatarGroup, initials, type AvatarPerson } from "@/registry/moonlit/avatar";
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
      <div className="flex flex-col items-start gap-8 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pt-12">
        <div className="min-w-0">
          <p className="text-sm font-medium">Q4 brand review</p>
          <p className="text-[13px]/[18px] text-muted-foreground">Edited 4 minutes ago</p>
        </div>
        <AvatarGroup people={team} max={4} size="md" label="Editors" />
      </div>
    </div>
  );
}

/** Tile: the name label glides across three portraits, each lifting as it arrives, then fades. */
function Tile({ run }: { run: number }) {
  const people = team.slice(0, 4);
  const [tag, setTag] = useState({ index: 0, visible: false });
  useEffect(() => {
    if (!run) return;
    const steps = [0, 1, 2].map((index) => setTimeout(() => setTag({ index, visible: true }), 60 + index * 520));
    const end = setTimeout(() => setTag((t) => ({ ...t, visible: false })), 60 + 3 * 520 + 300);
    return () => [...steps, end].forEach(clearTimeout);
  }, [run]);
  // centres of 32 px portraits overlapping by 6 px
  const x = 16 + tag.index * 26;
  return (
    // room above for the name label, outside the group so the label sits 8 px over the portraits
    <div className="pt-8">
      <div className="moon-avatar-group relative inline-flex items-center [--avatar-halo:var(--background)]">
        <span
          className="moon-avatar-tag"
          data-visible={tag.visible ? "" : undefined}
          data-glide={tag.visible && tag.index > 0 ? "" : undefined}
          style={{ translate: `${x}px 0` }}
        >
          {people[tag.index].name}
        </span>
        {people.map((p, i) => (
          <Avatar
            key={p.name}
            name={p.name}
            src={p.src}
            status={p.status}
            size="sm"
            data-active={tag.visible && tag.index === i ? "" : undefined}
            className={cn("moon-avatar-sheet relative", i > 0 && "-ml-1.5")}
            style={{ zIndex: people.length - i + 1 }}
          />
        ))}
        <span className="moon-avatar-sheet relative -ml-1.5 inline-flex size-8 items-center justify-center rounded-full bg-secondary text-[11.5px] font-medium tabular-nums text-secondary-foreground">
          +3
        </span>
      </div>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const people = state === "group" || !state ? team.slice(0, 4) : team.slice(0, 5);
  return (
    <div className="flex -space-x-2">
      {people.map((p) => (
        <span
          key={p.name}
          className="relative inline-flex size-10 items-center justify-center rounded-full bg-gray-200 text-sm font-medium text-gray-600 ring-2 ring-white dark:bg-gray-700 dark:text-gray-200 dark:ring-gray-900"
        >
          {initials(p.name)}
          <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-green-500 ring-2 ring-white dark:ring-gray-900" />
        </span>
      ))}
      <span className="inline-flex size-10 items-center justify-center rounded-full bg-gray-100 text-sm text-gray-600 ring-2 ring-white dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-900">
        +3
      </span>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
