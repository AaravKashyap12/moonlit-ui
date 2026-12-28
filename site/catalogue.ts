/**
 * Every part in the library, in catalogue order. Each part's metadata lives
 * beside its demo in site/demos/<id>.tsx; this file only numbers them.
 */
import { partList } from "@/site/parts";

export type PartKind = "Component" | "Section";

export type Part = {
  id: string;
  no: number;
  name: string;
  kind: PartKind;
  /** One line: what it is for. */
  purpose: string;
  /** Its own behaviour, in one sentence. */
  behaviour: string;
  /** Registry source file, relative to the project root. */
  file: string;
  deps: string[];
  /** States the stage can show. The first is the default. */
  states: { id: string; label: string }[];
  /** What a consumer can rely on. Shown as the checklist. */
  checklist: string[];
  keys: [keys: string, action: string][];
  props: [name: string, type: string, note: string][];
  motion: [what: string, value: string][];
  /** Extra rules for an agent using this part. */
  rules: string[];
  wide?: boolean;
  /** Anything to do once, besides copying the files. Shown on the page and by the CLI after installing. */
  setup?: { say: string; code: string };
  /** The example on the part's page. Whatever it imports is installed with the part, so it runs as it is. */
  usage?: { imports: string; code: string };
};

export const parts: Part[] = partList.map((p, i) => ({ ...p, no: i + 1 }));

export const partById: Record<string, Part> = Object.fromEntries(parts.map((p) => [p.id, p]));

export const plateNo = (n: number) => String(n).padStart(2, "0");
