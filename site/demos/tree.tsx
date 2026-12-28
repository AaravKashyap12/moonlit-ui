"use client";

import { useEffect, useMemo, useState } from "react";
import { Tree, type TreeNode } from "@/registry/moonlit/tree";
import type { Demo } from "./types";
import { part } from "@/site/parts/tree";

const files: TreeNode[] = [
  {
    id: "spreads",
    label: "Spreads",
    meta: "8",
    children: [
      { id: "s-cover", label: "01 Cover.indd", meta: "4.2 MB" },
      { id: "s-contents", label: "02–03 Contents.indd", meta: "1.8 MB" },
      { id: "s-linen", label: "04–05 Linen.indd", meta: "6.1 MB" },
      { id: "s-stoneware", label: "06–07 Stoneware.indd", meta: "5.4 MB" },
      { id: "s-paper", label: "08–09 Paper goods.indd", meta: "3.9 MB" },
      { id: "s-index", label: "10 Index.indd", meta: "0.9 MB" },
      { id: "s-colophon", label: "11 Colophon.indd", meta: "0.4 MB" },
      { id: "s-back", label: "12 Back cover.indd", meta: "2.2 MB" },
    ],
  },
  {
    id: "images",
    label: "Images",
    meta: "5",
    children: [
      {
        id: "i-selects",
        label: "Selects",
        meta: "3",
        children: [
          { id: "i-jug", label: "jug-north-light.tif", meta: "84 MB" },
          { id: "i-bowls", label: "bowls-stacked.tif", meta: "71 MB" },
          { id: "i-cloth", label: "cloth-detail.tif", meta: "66 MB" },
        ],
      },
      { id: "i-cover", label: "cover-final.tif", meta: "92 MB" },
      { id: "i-outtakes", label: "Outtakes", meta: "0", children: [] },
    ],
  },
  {
    id: "proofs",
    label: "Proofs",
    meta: "2",
    children: [
      { id: "p-first", label: "First proof.pdf", meta: "12 Mar" },
      { id: "p-second", label: "Second proof.pdf", meta: "19 Mar" },
    ],
  },
  { id: "brief", label: "Brief.md", meta: "6 KB" },
  { id: "colours", label: "Colour notes.md", meta: "3 KB" },
];

const outline: TreeNode[] = [
  {
    id: "o-1",
    label: "1 Before you print",
    children: [
      { id: "o-1-1", label: "1.1 Choosing a stock" },
      { id: "o-1-2", label: "1.2 Bleed and trim" },
      {
        id: "o-1-3",
        label: "1.3 Colour",
        children: [
          { id: "o-1-3-1", label: "Spot or process" },
          { id: "o-1-3-2", label: "Rich black" },
          { id: "o-1-3-3", label: "Proofing on screen" },
        ],
      },
    ],
  },
  {
    id: "o-2",
    label: "2 On press",
    children: [
      { id: "o-2-1", label: "2.1 Make-ready" },
      { id: "o-2-2", label: "2.2 Registration" },
      { id: "o-2-3", label: "2.3 Signing off a sheet" },
    ],
  },
  {
    id: "o-3",
    label: "3 Finishing",
    children: [
      { id: "o-3-1", label: "3.1 Folding" },
      { id: "o-3-2", label: "3.2 Binding" },
    ],
  },
  { id: "o-glossary", label: "Glossary" },
];

function pathTo(items: TreeNode[], id: string | null, trail: string[] = []): string[] | null {
  if (!id) return null;
  for (const n of items) {
    if (n.id === id) return [...trail, n.label];
    const hit = n.children && pathTo(n.children, id, [...trail, n.label]);
    if (hit) return hit;
  }
  return null;
}

function Scene({ items, title, initialOpen, initialSelected }: { items: TreeNode[]; title: string; initialOpen: string[]; initialSelected: string }) {
  const [selected, setSelected] = useState<string | null>(initialSelected);
  const path = useMemo(() => pathTo(items, selected), [items, selected]);
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[14px] bg-card p-2 shadow-(--moon-elevation-sheet)">
      <p id={`tree-${title}`} className="px-2.5 pt-2.5 pb-2 text-sm font-medium text-foreground">
        {title}
      </p>
      <Tree items={items} defaultExpanded={initialOpen} selected={selected} onSelectedChange={setSelected} aria-labelledby={`tree-${title}`} />
      <p className="mt-2 truncate border-t px-2.5 pt-2.5 pb-1 text-[13px]/[18px] text-muted-foreground">
        {path ? path.join(" / ") : "Nothing chosen"}
      </p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "outline" ? (
    <Scene key="outline" items={outline} title="Press handbook" initialOpen={["o-1"]} initialSelected="o-1-2" />
  ) : (
    <Scene key="files" items={files} title="Spring catalogue" initialOpen={["images"]} initialSelected="i-cover" />
  );
}

const tileItems: TreeNode[] = [
  {
    id: "t-spreads",
    label: "Spreads",
    children: [
      { id: "t-cover", label: "01 Cover" },
      { id: "t-contents", label: "02–03 Contents" },
      { id: "t-linen", label: "04–05 Linen" },
    ],
  },
];

/** Tile: the folder folds shut, then opens again with its branch drawing and the children cascading in. */
function Tile({ run }: { run: number }) {
  const [open, setOpen] = useState(["t-spreads"]);
  useEffect(() => {
    if (!run) return;
    setOpen([]);
    const t = window.setTimeout(() => setOpen(["t-spreads"]), 520);
    return () => window.clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[210px]">
      <Tree items={tileItems} expanded={open} onExpandedChange={setOpen} selected="t-contents" aria-label="Spreads" />
    </div>
  );
}

type Plain = { label: string; children?: Plain[] };
const plain: Plain[] = [
  { label: "Spreads", children: [{ label: "01 Cover.indd" }, { label: "02–03 Contents.indd" }, { label: "04–05 Linen.indd" }] },
  { label: "Images", children: [{ label: "cover-final.tif" }] },
  { label: "Brief.md" },
];

function PlainNode({ node }: { node: Plain }) {
  const [open, setOpen] = useState(true);
  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-1 rounded px-2 py-1 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
      >
        <span className="w-3 text-gray-400">{node.children ? (open ? "▾" : "▸") : ""}</span>
        {node.label}
      </button>
      {node.children && open && (
        <ul className="ml-4">
          {node.children.map((c) => (
            <PlainNode key={c.label} node={c} />
          ))}
        </ul>
      )}
    </li>
  );
}

function Default() {
  return (
    <ul className="mx-auto w-full max-w-[300px] rounded-lg border border-gray-200 bg-white p-2 dark:border-gray-800 dark:bg-gray-900">
      {plain.map((n) => (
        <PlainNode key={n.label} node={n} />
      ))}
    </ul>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
