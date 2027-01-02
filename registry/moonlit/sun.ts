/*
 * When the sun comes up and goes down on a day, by the clock on the wall there. Worked out from the date and how far
 * north it is, so it is right to about a quarter of an hour: near enough to draw by, and not to sail by.
 */

const TURN = Math.PI * 2;

/** Both in hours, so that 6.5 is half past six. North is counted in degrees; London is at 51.5. */
export function sunOn(day: Date, north = 51.5): { rises: number; sets: number } {
  const year = day.getFullYear();
  const nth = Math.round((Date.UTC(year, day.getMonth(), day.getDate()) - Date.UTC(year, 0, 1)) / 864e5);
  const tilt = -0.4091 * Math.cos(((nth + 10) / 365) * TURN);
  const reach = Math.min(1, Math.max(-1, -Math.tan((north * Math.PI) / 180) * Math.tan(tilt)));
  const half = (Math.acos(reach) * 12) / Math.PI + 0.06;
  // in summer the clocks are put forward, and noon with them
  const plain = Math.max(new Date(year, 0, 1).getTimezoneOffset(), new Date(year, 6, 1).getTimezoneOffset());
  const noon = 12 + (plain - day.getTimezoneOffset()) / 60;
  return { rises: noon - half, sets: noon + half };
}
