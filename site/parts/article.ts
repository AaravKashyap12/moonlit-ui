import type { Part } from "./types";

export const part: Part = {
  id: "article",
  name: "Article",
  purpose: "A piece of writing that is as long as the time somebody has for it.",
  behaviour:
    "It comes on a paper that is folded like a concertina, with its picture on it, engraved in your own inks. Pull that out as far as you have time. Whoever writes it says of each sentence whether it could be done without: as the paper folds up those sentences leave, the least needed first, and they come back marked as with a pen. Where something was left out there is a small fold, and pressing it opens only that. The heading, the opening and the point of it are always there.",
  file: "registry/moonlit/article.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "all", label: "All of it" },
    { id: "short", label: "A minute of it" },
    { id: "plain", label: "Without a picture" },
  ],
  checklist: [
    "Cut by its author, a sentence at a time, and not by a machine",
    "Reads as whole sentences at every length",
    "A heading with nothing left under it goes as well",
    "Says when it was changed, and what",
    "Further down the page the foot of the paper stays at the top, so it can be pulled out from there as well",
    "Without a picture the piece itself is on the paper in small, and what would leave first is palest",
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
    ["cover, coverAlt", "string", "The address of a picture for the paper, about four and a half times as wide as it’s tall, and what’s on it"],
    ["ArticlePaper", "{ picture, open }", "The paper by itself. picture is an address, or a function that is given your theme’s inks and how large it will be seen, and returns an SVG"],
    ["changed", "{ on, what }", "What is different since it was published"],
    ["pace", "number = 210", "Words a minute"],
    ["defaultMinutes, onMinutesChange", "number", "Left out, it begins whole"],
    ["locale", "string", ""],
    ["--moon-article-ground", "CSS colour = var(--background)", "What the page behind it is. The foot of the paper stays in sight, and the words go by under it"],
  ],
  motion: [
    ["The paper", "is where your hand is while you pull it, and folds or unfolds by itself in 620 ms"],
    ["What stays", "goes to its new place on the page · 460 ms · cubic-bezier(.2,.8,.12,1)"],
    ["What comes back", "is marked, and the mark dries · 1.7 s"],
    ["Reduced motion", "the paper is simply as far out as it should be, nothing slides, and the mark is only a colour"],
  ],
  rules: [
    "Read it aloud at its shortest before you publish it. It has to stand up.",
    "Begin with all of it. People who have the time shouldn’t have to ask.",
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
