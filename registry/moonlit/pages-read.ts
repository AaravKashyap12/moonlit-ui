/** From one page to another, both counted, starting at 1. */
export type PageRange = readonly [from: number, to: number];
export type ReadFile = {
  id: string;
  name: string;
  /** How many pages it has. */
  pages: number;
  /** Read in full. */
  read?: PageRange[];
  /** Looked over, or only searched. */
  skimmed?: PageRange[];
  /** Opened, and nothing could be made of them: scans, pictures. */
  lost?: PageRange[];
  /** Pages the answer came from. */
  used?: number[];
  /** Asked for, and not read yet. */
  asked?: PageRange[];
  /** Where its parts begin: "Payment", from page 41. */
  parts?: { title: string; from: number }[];
  /** Why it couldn't be opened at all. */
  error?: string;
};
export type PageState = "used" | "read" | "skimmed" | "lost" | "asked" | "closed";

const holds = (ranges: PageRange[] | undefined, page: number) => !!ranges?.some(([a, b]) => page >= a && page <= b);

export function pageState(file: ReadFile, page: number): PageState {
  if (file.used?.includes(page)) return "used";
  if (holds(file.read, page)) return "read";
  if (holds(file.asked, page)) return "asked";
  if (holds(file.lost, page)) return "lost";
  if (holds(file.skimmed, page)) return "skimmed";
  return "closed";
}
/** One sheet for each page, or for every few when there are very many. A sheet that stands for several is only as good as the worst read of them. */
export function sheets(file: ReadFile, most = 320) {
  const per = Math.max(1, Math.ceil(file.pages / most));
  const worst: PageState[] = ["closed", "lost", "asked", "skimmed", "read"];
  return Array.from({ length: Math.ceil(file.pages / per) }, (_, i) => {
    const from = i * per + 1;
    const to = Math.min(file.pages, from + per - 1);
    const states = Array.from({ length: to - from + 1 }, (_, k) => pageState(file, from + k));
    return { from, to, state: states.includes("used") ? ("used" as const) : worst.find((s) => states.includes(s))! };
  });
}
const count = (file: ReadFile, [a, b]: PageRange, is: (s: PageState) => boolean) => {
  let n = 0;
  for (let p = a; p <= Math.min(b, file.pages); p++) if (is(pageState(file, p))) n++;
  return n;
};
/** Pages read in full. */
export const pagesRead = (file: ReadFile, range: PageRange = [1, file.pages]) => count(file, range, (s) => s === "read" || s === "used");
/** Pages there's still something to gain from. */
export const pagesLeft = (file: ReadFile, range: PageRange = [1, file.pages]) => count(file, range, (s) => s === "closed" || s === "skimmed");
export const partAt = (file: ReadFile, page: number) => file.parts?.findLast((p) => p.from <= page)?.title;
/** The named parts it never opened a page of. */
export const partsMissed = (file: ReadFile) =>
  (file.parts ?? []).filter((p, i, all) => {
    const to = (all[i + 1]?.from ?? file.pages + 1) - 1;
    return count(file, [p.from, to], (s) => s === "closed") === to - p.from + 1;
  });
