/*
 * What a standing permission lets through.
 *
 * The approval card uses these to show it, and they have no React in them, so
 * the same rule can be checked where the work is done. Check it there: a card
 * only asks.
 */

export type ApprovalValue = {
  id: string;
  /** "To", "Amount", "Branch". */
  label: string;
  value: string;
  /** Set in monospace, and judged as code: a command, a path, a query. */
  code?: boolean;
  /** Runs over several lines, so Enter starts a new one. */
  lines?: boolean;
  /** False for something to read but not to change. */
  editable?: boolean;
  /** Says what's wrong with a changed value, if anything is. */
  check?: (value: string) => string | null | undefined | false;
};

export type ApprovalReach = {
  id: string;
  /** One or two words for the scale: "Halden Press". It's always in sight, so it's what says a yes can go further. */
  label: string;
  /** What it may do without asking: "Any email to someone at Halden Press". */
  words: string;
  /**
   * The values that may be different next time. `true` frees all of one; text is the part that has to stay:
   * `{ subject: true, to: "@halden.example" }`.
   */
  frees: Record<string, true | string>;
  /** Wide enough to think twice about. */
  wide?: boolean;
};

/** Where the part that has to stay stands in a value: at its head, its foot, or inside it. */
export function keptAt(value: string, keep: string): [from: number, to: number] | null {
  const from = value.startsWith(keep) ? 0 : value.endsWith(keep) ? value.length - keep.length : value.indexOf(keep);
  return from < 0 ? null : [from, from + keep.length];
}

const flags = (text: string) => text.split(/\s+/).filter((w) => w.startsWith("-"));

/** Would this permission, given for `asked`, let `next` through? */
export function allows(reach: Pick<ApprovalReach, "frees">, asked: Pick<ApprovalValue, "id" | "value" | "code">[], next: Record<string, string>) {
  return asked.every(({ id, value, code }) => {
    const free = reach.frees[id];
    const given = next[id];
    if (given === undefined) return false;
    if (free === undefined) return given === value;
    if (free === true) return true;
    const at = keptAt(value, free);
    if (!at) return false;
    // it has to stay at the same end
    const atHead = at[0] === 0;
    const atFoot = !atHead && at[1] === value.length;
    if (!(atHead ? given.startsWith(free) : atFoot ? given.endsWith(free) : given.includes(free))) return false;
    const from = atHead ? 0 : atFoot ? given.length - free.length : given.indexOf(free);
    const after = given.slice(from + free.length);
    const rest = `${given.slice(0, from)} ${after}`;
    const was = `${value.slice(0, at[0])} ${value.slice(at[1])}`;
    if (code) {
      // whole words only: "git push origin" isn't the start of "git push originally"
      if (/\w$/.test(free) && /^\S/.test(after)) return false;
      // nothing chained behind it, no way out of a folder, and no flag that wasn't in what was asked
      if (/[;&|`$<>\n\\(){}]/.test(rest) || /(^|[\s/])\.\.(\/|\s|$)/.test(rest)) return false;
      const known = new Set(flags(value));
      return flags(rest).every((f) => known.has(f));
    }
    // one address can't become two
    return [/[,;]/, /\n/, /\S\s+\S/].every((kind) => !kind.test(rest) || kind.test(was));
  });
}

/** The stops for a shell command: exactly this, then the same with a freer and freer end. It never offers the program alone. */
export function commandReaches(id: string, command: string, stops = 2): ApprovalReach[] {
  const words = command.trim().split(/\s+/);
  const looser = words.slice(1, -1).map((_, i) => words.slice(0, words.length - 1 - i).join(" "));
  return [
    { id: "exact", label: "Exactly this", words: "This exact command", frees: {} },
    ...looser.slice(0, stops).map((start) => ({ id: start, label: `${start} …`, words: `Anything that starts “${start}”`, frees: { [id]: start } })),
  ];
}
