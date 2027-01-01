import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "skeleton",
  name: "Skeleton",
  kind: "Component",
  purpose: "Holds a region’s exact layout while its content loads.",
  behaviour:
    "No shimmer: the placeholders deepen to their tone once, slowly, like a print developing, then hold still. When the content arrives it crossfades into the same place under a 2 px blur.",
  file: "registry/moonlit/skeleton.tsx",
  deps: ["motion"],
  states: [
    { id: "card", label: "Card" },
    { id: "list", label: "List" },
  ],
  checklist: [
    "One slow develop, never a loop or a sweep; a quick load never flashes grey",
    "Placeholder and content share one grid cell, so nothing around them moves",
    "SkeletonText lines are line boxes (1lh): set them in the content’s type and they match its height",
    "aria-busy on the region while loading; optional polite “Loading …” status",
    "Placeholders are hidden from screen readers",
    "Going back to loading mid-swap reverses from where it is",
    "Reduced motion: full tone at once, the swap is a 100 ms fade",
  ],
  keys: [],
  props: [
    ["SkeletonSwap", "loading, placeholder, label?", "Holds the layout and crossfades placeholder to content"],
    ["Skeleton", "span props", "One shape; size and round it with classes"],
    ["SkeletonText", "lines?, widths?", "Text lines measured in line boxes; the last line is shorter"],
  ],
  motion: [
    ["Develop", "opacity 0 → 1 · 1400 ms · cubic-bezier(.77,0,.175,1), once, then still"],
    ["Placeholder leaves", "opacity and 2 px blur · 240 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Content arrives", "opacity, 2 px blur clears · 520 ms, on the same curve"],
    ["Back to loading", "content fades 240 ms; the new placeholder develops from blank"],
    ["Reduced motion", "no develop; swap is opacity only · 100 ms"],
  ],
  rules: [
    "Mirror the loaded layout: same sizes, same line count, same type classes on SkeletonText.",
    "Use a skeleton for content that takes more than a moment; for actions, use the button’s loading state.",
    "Put aria-busy on the region (SkeletonSwap does) rather than on each placeholder.",
  ],
  usage: {
    imports: `import { Skeleton, SkeletonSwap, SkeletonText } from "@/components/moonlit/skeleton";`,
    code: `<SkeletonSwap
  loading={!client}
  label="client"
  placeholder={
    <div className="flex items-center gap-3">
      <Skeleton className="size-10 rounded-full" />
      <div className="flex-1">
        <SkeletonText className="text-sm" widths={["40%"]} />
        <SkeletonText className="text-[13px]" widths={["64%"]} />
      </div>
    </div>
  }
>
  {client && <ClientRow client={client} />}
</SkeletonSwap>`,
  },
};
