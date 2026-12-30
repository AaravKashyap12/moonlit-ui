/* Days as plain numbers, counted from 1 January 1970, so that no clock or time zone can move one. */

export type Day = number;
export const toDay = (iso: string): Day => Math.round(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / 864e5);
export const toIso = (d: Day) => new Date(d * 864e5).toISOString().slice(0, 10);
export const fromParts = (y: number, m: number, d: number): Day => Math.round(Date.UTC(y, m, d) / 864e5);
export const partsOf = (d: Day) => {
  const t = new Date(d * 864e5);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() };
};
/** 0 is Monday. */
export const weekdayOf = (d: Day) => (((d + 3) % 7) + 7) % 7;
export const mondayOf = (d: Day) => d - weekdayOf(d);
export const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
export const today = (): Day => {
  const n = new Date();
  return fromParts(n.getFullYear(), n.getMonth(), n.getDate());
};
export const sayDay = (d: Day, locale: string, how: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }) => new Intl.DateTimeFormat(locale, { ...how, timeZone: "UTC" }).format(d * 864e5);
export const weekdayName = (i: number, locale: string, how: "long" | "short" | "narrow" = "long") => sayDay(4 + i, locale, { weekday: how });
export type Holiday = { /** "2027-03-26" */ date: string; name: string };
