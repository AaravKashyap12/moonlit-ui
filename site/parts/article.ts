import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "article",
  name: "Article",
  kind: "Section",
  wide: true,
  purpose: "A piece of writing that is as long as the time somebody has for it.",
  behaviour:
    "Whoever writes it says of each sentence whether it could be done without. Slide the minutes, and those sentences leave, the least needed first, and come back marked as with a pen. Where something was left out there is a small mark, and pressing it opens only that. The heading, the opening and the point of it are always there.",
  file: "registry/moonlit/article.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "all", label: "All of it" },
    { id: "short", label: "A minute of it" },
  ],
  checklist: [
    "Cut by its author, a sentence at a time, and not by a machine",
    "Reads as whole sentences at every length",
    "A heading with nothing left under it goes as well",
    "Says when it was changed, and what",
    "Searching the page, copying and printing find what is there",
  ],
  keys: [
    ["← →", "A little less, a little more"],
    ["Home · End", "Only the point of it, all of it"],
    ["Tab", "To each place where something was left out"],
  ],
  props: [
    ["blocks", "ArticleBlock[]", "Paragraphs of sentences, headings and figures. [3, \"…\"] goes first, [2, \"…\"] next, and a plain sentence stays"],
    ["title, opening, by, published", "", ""],
    ["changed", "{ on, what }", "What is different since it was published"],
    ["pace", "number = 210", "Words a minute"],
    ["defaultMinutes, onMinutesChange", "number", "Left out, it begins whole"],
    ["locale", "string", ""],
  ],
  motion: [
    ["What stays", "goes to its new place on the page · 460 ms · cubic-bezier(.2,.8,.12,1)"],
    ["What comes back", "is marked, and the mark dries · 1.5 s"],
    ["Reduced motion", "nothing slides, and the mark is only a colour"],
  ],
  rules: [
    "Read it aloud at its shortest before you publish it. It has to stand up.",
    "Begin with all of it. People who have the time shouldn't have to ask.",
  ],
  usage: {
    imports: `import { Article } from "@/components/moonlit/article";`,
    code: `<Article
  title="The bus that waits for the boat"
  opening="For eleven years the last bus left on time, and empty."
  by="Sample Writer"
  blocks={[
    { p: ["The last bus left at nine.", [3, "Ten minutes is enough to walk."], [2, "On two nights in five it wasn’t."]] },
    { h: "What we changed" },
    { p: ["The timetable now says “after the boat”."] },
  ]}
/>`,
  },
};
