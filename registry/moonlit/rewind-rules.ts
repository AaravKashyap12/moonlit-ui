export type RewindEvent = {
  id: string;
  /** Whose lane it's in. */
  agent: string;
  /** What was done: "Moved 12 files to Archive". */
  label: string;
  /** When it began and, if it took any time, ended. Milliseconds since 1970. */
  at: number;
  to?: number;
  /** `undo` can be put back. `mark` leaves something behind, said in `leaves`. `never` can't be taken back at all. `none` changed nothing. */
  can: "undo" | "mark" | "never" | "none";
  /** What stays, for `mark` and `never`: "Ines has read it". */
  leaves?: string;
};

/** What going back to a moment would mean for everything after it. An event is undone whole or not at all. */
export function rewindTo(events: RewindEvent[], at: number) {
  const after = events.filter((e) => e.at >= at).sort((a, b) => b.at - a.at);
  return {
    /** Put back, newest first: the order to do it in. */
    undone: after.filter((e) => e.can === "undo" || e.can === "mark"),
    /** Stays done, whatever is chosen. */
    stays: after.filter((e) => e.can === "never" || e.can === "mark"),
    kept: events.filter((e) => e.at < at),
  };
}
