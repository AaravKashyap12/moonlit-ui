"use client";

import { partById } from "@/site/catalogue";
import { partGroups } from "@/site/parts";
import { lazyDemo } from "./lazy-demo";
import type { Demo } from "./types";

export { groupOf, newParts } from "@/site/parts";

/** Where each part's demo lives. The code is fetched when the part comes near: see lazy-demo. */
const files: Record<string, () => Promise<{ demo: Demo }>> = {
  folio: () => import("./folio"),
  score: () => import("./score"),
  peel: () => import("./peel"),
  folder: () => import("./folder"),
  witness: () => import("./witness"),
  hours: () => import("./hours"),
  measure: () => import("./measure"),
  prints: () => import("./prints"),
  button: () => import("./button"),
  "split-button": () => import("./split-button"),
  copy: () => import("./copy"),
  bin: () => import("./bin"),
  stamp: () => import("./stamp"),
  confirm: () => import("./confirm"),
  "theme-toggle": () => import("./theme-toggle"),
  toast: () => import("./toast"),
  alert: () => import("./alert"),
  progress: () => import("./progress"),
  meter: () => import("./meter"),
  skeleton: () => import("./skeleton"),
  empty: () => import("./empty"),
  field: () => import("./field"),
  combobox: () => import("./combobox"),
  select: () => import("./select"),
  choice: () => import("./choice"),
  checkbox: () => import("./checkbox"),
  radio: () => import("./radio"),
  switch: () => import("./switch"),
  stepper: () => import("./stepper"),
  slider: () => import("./slider"),
  dial: () => import("./dial"),
  date: () => import("./date"),
  otp: () => import("./otp"),
  rating: () => import("./rating"),
  tags: () => import("./tags"),
  "inline-edit": () => import("./inline-edit"),
  composer: () => import("./composer"),
  signature: () => import("./signature"),
  file: () => import("./file"),
  upload: () => import("./upload"),
  tabs: () => import("./tabs"),
  breadcrumb: () => import("./breadcrumb"),
  pagination: () => import("./pagination"),
  steps: () => import("./steps"),
  tree: () => import("./tree"),
  command: () => import("./command"),
  dropdown: () => import("./dropdown"),
  "context-menu": () => import("./context-menu"),
  popover: () => import("./popover"),
  hovercard: () => import("./hovercard"),
  tooltip: () => import("./tooltip"),
  dialog: () => import("./dialog"),
  drawer: () => import("./drawer"),
  lightbox: () => import("./lightbox"),
  card: () => import("./card"),
  accordion: () => import("./accordion"),
  resizable: () => import("./resizable"),
  carousel: () => import("./carousel"),
  sortable: () => import("./sortable"),
  table: () => import("./table"),
  filters: () => import("./filters"),
  chart: () => import("./chart"),
  stat: () => import("./stat"),
  heatmap: () => import("./heatmap"),
  timeline: () => import("./timeline"),
  compare: () => import("./compare"),
  avatar: () => import("./avatar"),
  badge: () => import("./badge"),
  kbd: () => import("./kbd"),
  approval: () => import("./approval"),
  run: () => import("./run"),
  answer: () => import("./answer"),
  inbox: () => import("./inbox"),
  dashboard: () => import("./dashboard"),
  "sign-in": () => import("./sign-in"),
  "notification-settings": () => import("./notification-settings"),
  "hero-live": () => import("./hero-live"),
  changelog: () => import("./changelog"),
  footer: () => import("./footer"),
  pricing: () => import("./pricing"),
};

export const demos: Record<string, Demo> = Object.fromEntries(Object.entries(files).map(([id, load]) => [id, lazyDemo(partById[id], load)]));

/** The live demos, grouped and ordered like the catalogue. */
export const groups = partGroups.map((g) => ({ id: g.id, title: g.title, demos: g.parts.map((p) => demos[p.id]) }));

export const demoList: Demo[] = groups.flatMap((g) => g.demos);
