"use client";

import { useEffect, useState } from "react";
import { OrgChart, type OrgPerson } from "@/registry/moonlit/org-chart";
import { part } from "@/site/parts/org-chart";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const staff = `ada|Ada Whitlock|Runs the company|
kit|Kit Marlow|Design|ada
tom|Tom Lindqvist|Engineering|ada
ines|Ines Moreau|Shop and customers|ada
raj|Raj Patel|Money|ada
amira|Amira Osei|Product designer|kit
priya|Priya Nair|Illustrator|kit
leo|Leo Hart|Type and print|kit
mei|Mei Tanaka|Web team|tom
sam|Sam Okafor|Apps team|tom
noor|Noor Haddad|Keeps it running|tom
otto|Otto Lange|Front end|mei
bea|Bea Costa|Search|mei
finn|Finn Doyle|Payments|mei
wren|Wren Abbott|Phones|sam
yuki|Yuki Mori|Tablets|sam
hana|Hana Ito|Orders|ines
gil|Gil Navarro|Returns|ines
rosa|Rosa Lind|Letters|ines
ola|Ola Berg|Bookkeeper|raj`;
const people: OrgPerson[] = staff.split("\n").map((line) => {
  const [id, name, role, manager] = line.split("|");
  return { id: id!, name: name!, role: role!, manager: manager || undefined };
});

function Proof({ state }: { state: string }) {
  return (
    <Tray title="Who's who" note={state === "plain" ? "Everybody, from the top" : "Seen from Amira's desk"} wide>
      {state === "plain" ? <OrgChart label="Everybody at work" people={people} /> : <OrgChart label="Everybody at work" people={people} me="amira" defaultSelected={state === "boss" ? "ada" : "bea"} />}
    </Tray>
  );
}

const few = people.filter((p) => ["ada", "kit", "tom", "amira"].includes(p.id));
const stops = ["tom", "ada", "kit"];
/** Tile: somebody else is chosen, and the way there is drawn again. */
function Tile({ run }: { run: number }) {
  const [who, setWho] = useState("tom");
  useEffect(() => {
    if (run) setWho(stops[run % stops.length]!);
  }, [run]);
  return (
    <div className="w-[258px] scale-[0.88] [&_.moon-org-bar]:hidden!">
      <OrgChart label="Who's who" people={few} me="amira" selected={who} hideSearch />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
