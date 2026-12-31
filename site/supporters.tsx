"use client";

import { ArrowUpRight } from "lucide-react";
import { buttonVariants } from "@/registry/moonlit/button";
import { Sampler, type SamplerPerson } from "@/registry/moonlit/sampler";
import { SPONSOR_URL } from "@/site/config";

/** Everyone who has helped, in the order they came, and only if they said we may write their name. Never one made up. */
const PEOPLE: SamplerPerson[] = [];

/** Our mark, a letter to a stitch: the moon is sewn, the hare is bare cloth. */
const MARK = [
  ".........bbbbbbbbbb.........",
  ".......bbbbbbbbbbbbbb.......",
  ".....bbbbbbbbbbbbbbbbbb.....",
  "....bbbbbbbbbbbbbbbbbbbb....",
  "...bbbbbbbbbbbbbbbbbbbbbb...",
  "..bbbbbbbbb..bbbbb.bbbbbbb..",
  "..bbbbbbbbb...bbb..bbbbbbb..",
  ".bbbbbbbbbb...bbb..bbbbbbbb.",
  ".bbbbbbbbbb....b...bbbbbbbb.",
  "bbbbbbbbbbbb...b...bbbbbbbbb",
  "bbbbbbbbbbbb.......bbbbbbbbb",
  "bbbbbbbbbbbb......bbbbbbbbbb",
  "bbbbbbbbbbbbb.....bbbbbbbbbb",
  "bbbbbbbbbbbbbb....bbbbbbbbbb",
  "bbbbbbbbbbbbbb....bbbbbbbbbb",
  "bbbbbbbbbbbbbb.....bbbbbbbbb",
  "bbbbbbbbbbbbb.......bbbbbbbb",
  "bbbbbbbbbbbbb........bbbbbbb",
  "bbbbbbbbbbbb........bbbbbbbb",
  ".bbbbbbbbbb.......bbbbbbbbb.",
  ".bbbbbbbbb.......bbbbbbbbbb.",
  "..bbbbbbb........bbbbbbbbb..",
  "..bbbbbb..........bbbbbbbb..",
  "...bbbb...........bbbbbbb...",
  "....bb............bbbbbb....",
  "..................bbbbb.....",
  "..................bbb.......",
  "..................b.........",
];

/** The library's own Sampler, sewn by the people who keep it going. */
export function Supporters({ className }: { className?: string }) {
  return <Sampler className={className} pattern={MARK} inks={{ b: "#2f5bff" }} people={PEOPLE} find={PEOPLE.length > 12} unit={["stitch", "stitches"]} label="A hare in front of a full moon, in cross-stitch: one stitch for each person who has helped" />;
}

export const SponsorLink = ({ className }: { className?: string }) => (
  <a href={SPONSOR_URL} className={buttonVariants({ className })}>
    Sponsor on GitHub
    <ArrowUpRight aria-hidden />
  </a>
);
