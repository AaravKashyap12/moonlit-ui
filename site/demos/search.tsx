"use client";

import { useEffect, useRef, useState } from "react";
import { SearchField } from "@/registry/moonlit/search-field";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/search";

const birds =
  "Avocet, Barn owl, Barn swallow, Bittern, Blackbird, Blackcap, Black grouse, Blue tit, Brambling, Bullfinch, Buzzard, Canada goose, Capercaillie, Carrion crow, Chaffinch, Chiffchaff, Chough, Coal tit, Collared dove, Common crane, Common gull, Common tern, Coot, Cormorant, Corncrake, Cuckoo, Curlew, Dipper, Dunlin, Dunnock, Eider, Fieldfare, Firecrest, Fulmar, Gannet, Goldcrest, Golden eagle, Golden plover, Goldfinch, Goosander, Goshawk, Great crested grebe, Great tit, Greenfinch, Greenshank, Green woodpecker, Grey heron, Grey partridge, Grey wagtail, Guillemot, Hen harrier, Herring gull, Hobby, Hooded crow, House martin, House sparrow, Jackdaw, Jay, Kestrel, Kingfisher, Kittiwake, Knot, Lapwing, Linnet, Little egret, Little grebe, Little owl, Little tern, Long-eared owl, Long-tailed tit, Magpie, Mallard, Marsh harrier, Marsh tit, Meadow pipit, Merlin, Mistle thrush, Moorhen, Mute swan, Nightingale, Nightjar, Nuthatch, Osprey, Oystercatcher, Peregrine, Pheasant, Pied flycatcher, Pied wagtail, Pintail, Ptarmigan, Puffin, Quail, Raven, Razorbill, Red grouse, Red kite, Redshank, Redstart, Redwing, Reed bunting, Reed warbler, Ringed plover, Robin, Rook, Sand martin, Sanderling, Sandwich tern, Shag, Shelduck, Short-eared owl, Shoveler, Siskin, Skylark, Snipe, Snow bunting, Song thrush, Sparrowhawk, Spoonbill, Starling, Stock dove, Stonechat, Storm petrel, Swift, Tawny owl, Teal, Treecreeper, Tree sparrow, Tufted duck, Turnstone, Turtle dove, Wheatear, Whimbrel, Whinchat, Whitethroat, Whooper swan, Wigeon, Willow tit, Willow warbler, Woodcock, Wood pigeon, Wood warbler, Wren, Yellowhammer, Yellow wagtail".split(", ");

/** The part of each word that was typed is in full ink. */
function Name({ name, typed }: { name: string; typed: string }) {
  const typedWords = typed.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  return name.split(/([ -])/).map((w, i) => {
    const t = typedWords.filter((q) => w.toLowerCase().startsWith(q)).sort((a, b) => b.length - a.length)[0];
    return (
      <span key={i}>
        {t && <b className="font-[620] text-foreground">{w.slice(0, t.length)}</b>}
        {w.slice(t?.length ?? 0)}
      </span>
    );
  });
}

function Birds({ start = "" }: { start?: string }) {
  const [found, setFound] = useState(birds);
  const [typed, setTyped] = useState(start);
  return (
    <div className="mx-auto w-full max-w-[420px]">
      <SearchField items={birds} noun={["bird", "birds"]} placeholder="Find a bird" label="Find a bird" shortcut="/" defaultValue={start} onValueChange={setTyped} onFind={setFound} />
      <ul className="mt-4 grid h-[104px] auto-rows-[26px] grid-cols-2 gap-x-6 overflow-clip px-4 text-[14px]/[26px] text-muted-foreground">
        {found.slice(0, 8).map((b) => (
          <li key={b} className="truncate">
            <Name name={b} typed={typed} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Birds key={state} start={state === "typed" ? "go" : state === "lost" ? "wrem" : ""} />;
}

/** Tile: "ow" is typed, and the index narrows. */
function Tile({ run }: { run: number }) {
  const [v, setV] = useState("g");
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setV("");
    const later = ["g", "go", "gol", "go", "g"].map((t, i) => window.setTimeout(() => setV(t), 500 + i * 620));
    return () => {
      later.forEach(clearTimeout);
      setV("g");
    };
  }, [run]);
  return (
    <div className="w-[400px]" style={{ zoom: 0.68 }}>
      <SearchField items={birds} noun={["bird", "birds"]} placeholder="Find a bird" value={v} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
