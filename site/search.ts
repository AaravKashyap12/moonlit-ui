import { SEARCH_WORDS } from "@/site/search-words";
import type { LightPart } from "@/site/light";

/** Everything a part can be found by: everybody's name for it, which counts for most (command-menu.tsx), ours, and what it is for. */
export const wordsOf = (p: Pick<LightPart, "id" | "name" | "purpose" | "called">) => `${p.called} ${SEARCH_WORDS[p.id] ?? ""} ${p.name} ${p.id} ${p.purpose}`.toLowerCase();

/** Each word of the question has to be somewhere in it, in any order: "bar progress" is a progress bar. */
export const finds = (text: string, question: string) => question.toLowerCase().split(/\s+/).every((w) => text.includes(w));
