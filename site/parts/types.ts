/** What is written about a part: for its page, for search engines and for agents. No React here, so the server can read it. */
export type Part = {
  id: string;
  name: string;
  /** One line: what it is for. */
  purpose: string;
  /** Its own behaviour, in one sentence. */
  behaviour: string;
  /** Registry source file, relative to the project root. */
  file: string;
  /** The packages its files import (tools/fix-deps.mjs). */
  deps: string[];
  /** The examples on its page. The first is the one it opens with. */
  states: { id: string; label: string }[];
  /** What a consumer can rely on. Agents read it. */
  checklist: string[];
  keys: [keys: string, action: string][];
  props: [name: string, type: string, note: string][];
  motion: [what: string, value: string][];
  /** When to use it, and how. */
  rules: string[];
  /** Anything to do once, besides copying the files. Shown on the page and by the CLI after installing. */
  setup?: { say: string; code: string };
  /** The example on the part's page. Whatever it imports is installed with the part, so it runs as it is. */
  usage?: { imports: string; code: string };
};
