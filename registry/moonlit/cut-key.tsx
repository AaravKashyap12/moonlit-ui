/*
 * A key, lying down, and cut by its own use: a tooth for each week, as tall as it was used that week.
 *
 * So no two are the same, one that was given up in the autumn has nothing but smooth metal since, and a new one is a
 * blank. What is printed on its cap is the end of it, as you have it written down. Drawn on a field 420 by 92.
 */

const WEEKS = 13;
const [NECK, TIP] = [108, 408];
const [LOW, HIGH, FOOT] = [51, 23, 66];
const STEP = (TIP - 20 - NECK) / WEEKS;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** What it did on each day, as thirteen weeks from 0 to 1. The last is the week that has just been. */
export function weeksOf(days: number[]) {
  const weeks: number[] = [];
  for (let end = days.length; weeks.length < WEEKS; end -= 7) {
    const week = days.slice(Math.max(0, end - 7), Math.max(0, end));
    weeks.unshift(week.length ? week.reduce((a, b) => a + b, 0) / week.length : 0);
  }
  const most = Math.max(...weeks, 1e-9);
  return weeks.map((w) => w / most);
}

const used = (week: number | undefined) => (week ?? 0) > 0.02;
/** The outline of the blade. `room` is how much wider than the key it is, for the place it lies in. */
function blade(weeks: number[], room = 0) {
  const top = (i: number) => r1(LOW - (used(weeks[i]) ? 5 + weeks[i]! * (LOW - HIGH - 5) : 0) - room);
  let d = `M${NECK - 12} ${FOOT + room}V${LOW - 22 - room}H${NECK}`;
  for (let i = 0; i < WEEKS; i++) {
    const [x, y] = [NECK + i * STEP, top(i)];
    d += used(weeks[i]) ? `L${r1(x + STEP * 0.28)} ${y}L${r1(x + STEP * 0.72)} ${y}` : `L${r1(x)} ${y}L${r1(x + STEP)} ${y}`;
    if (i < WEEKS - 1 && (used(weeks[i]) || used(weeks[i + 1]))) d += `L${r1(x + STEP)} ${r1(Math.min(LOW - room, Math.max(y, top(i + 1)) + 9))}`;
  }
  return `${d}L${TIP - 20} ${LOW - room}C${TIP - 8} ${LOW - room} ${TIP + room} ${LOW + 3} ${TIP + room} ${LOW + 7}C${TIP + room} ${LOW + 11} ${TIP - 8} ${FOOT + room} ${TIP - 18} ${FOOT + room}Z`;
}
const CAP = "M46 5C22 5 5 23 5 46C5 69 22 87 46 87C62 87 74 80 82 69L98 69V23L82 23C74 12 62 5 46 5Z";
const PLACE = "M46 0C19 0 0 20 0 46C0 72 19 92 46 92C64 92 77 85 85 74L103 74V18L85 18C77 7 64 0 46 0Z";

/** A web, in the corner where the last tooth ends. */
const WEB = (() => {
  const [ribs, across, up] = [5, 62, 44];
  const at = (i: number, q: number) => `${r1(Math.cos((i / ribs) * (Math.PI / 2)) * across * q)} ${r1(-Math.sin((i / ribs) * (Math.PI / 2)) * up * q)}`;
  let d = "";
  for (let i = 0; i <= ribs; i++) d += `M0 0L${at(i, 1)}`;
  for (const q of [0.3, 0.52, 0.74, 0.94]) for (let i = 0; i < ribs; i++) d += `M${at(i, q)}Q${at(i + 0.5, q * 0.85)} ${at(i + 1, q)}`;
  return d;
})();

export type CutKeyProps = {
  id: string;
  /** What it did on each of the last days, the oldest first. */
  days: number[];
  /** The last few letters of it. */
  ends?: string;
  /** Which colour its cap is. */
  cap?: number;
  /** Nobody has used it for so long that it has gone to rust, and something lives on it. */
  idle?: boolean;
  /** It has been taken out of its place. */
  out?: boolean;
  className?: string;
};
export function CutKey({ id, days, ends, cap = 0, idle, out, className }: CutKeyProps) {
  const weeks = weeksOf(days);
  const d = blade(weeks);
  const last = weeks.findLastIndex(used);
  return (
    <svg aria-hidden focusable="false" viewBox="0 0 420 92" className={className ? `moon-cutkey ${className}` : "moon-cutkey"} data-cap={cap % 6} data-idle={idle ? "" : undefined} data-out={out ? "" : undefined}>
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
      <g className="moon-cutkey-place">
        <path d={blade(weeks, 4)} />
        <path d={PLACE} />
      </g>
      <g className="moon-cutkey-itself">
        <path className="moon-cutkey-steel" d={d} />
        <g clipPath={`url(#${id})`}>
          <path className="moon-cutkey-steel" data-side="dark" d="M90 57H412V68H90Z" />
          <path className="moon-cutkey-steel" data-side="deep" d={`M90 53.5H${TIP - 24}V57H90Z`} />
          <path className="moon-cutkey-steel" data-side="light" d="M90 60.5H412V62H90Z" />
          <path className="moon-cutkey-edge" d={d} />
        </g>
        <path className="moon-cutkey-steel" data-side="dark" d="M92 21H101V71H92Z" />
        <path className="moon-cutkey-steel" data-side="light" d="M92 21H101V30H92Z" />
        <path className="moon-cutkey-cap" d={CAP} />
        <path className="moon-cutkey-cap" data-side="light" d="M46 5C22 5 5 23 5 46C5 55 8 62 13 68C15 38 30 20 60 8.5C56 6 51 5 46 5Z" />
        <path className="moon-cutkey-cap" data-side="dark" d="M98 69L82 69C74 80 62 87 46 87C34 87 25 83 18 76C42 80 68 74 83 56L98 56Z" />
        <circle className="moon-cutkey-hole" cx={25} cy={46} r={9} />
        <path className="moon-cutkey-lip" d="M16 46a9 9 0 0 1 9 -9" />
        {ends && (
          <text x={40} y={51.5} className="moon-cutkey-ends">
            {ends}
          </text>
        )}
        {idle && <path className="moon-cutkey-web" d={WEB} transform={`translate(${r1(NECK + (last + 1) * STEP)} ${LOW})`} />}
      </g>
    </svg>
  );
}
