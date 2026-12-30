/*
 * What a phone number says: its country, whether it is a mobile, how many digits are still to come, and the time there.
 *
 * One line a country: name, code, the figure dialled first at home ("-" for none), where the clocks are, then how its
 * numbers are written. "7=4-6m" is: starting with 7, four digits and then six, a mobile. "+2" is up to two more digits.
 */
const TABLE = `
AE 971 0 Asia/Dubai 5=2-3-4m [2-4679]=1-3-4f
AR 54 0 America/Argentina/Buenos_Aires 9=1-2-4-4m 11=2-4-4f .=3-3-4f
AT 43 0 Europe/Vienna 6=3-6+4m 1=1-6+6f .=3-4+6f
AU 61 0 Australia/Sydney,Australia/Perth 4=3-3-3m [2378]=1-4-4f
BD 880 0 Asia/Dhaka 1=4-6m .=2-6+2f
BE 32 0 Europe/Brussels 4=3-2-2-2m [239]=1-3-2-2f .=2-2-2-2f
BG 359 0 Europe/Sofia 8[789]|98|43=2-3-3+1m 2=1-3-3+1f .=2-3-2+1f
BH 973 - Asia/Bahrain [36]=4-4m 1=4-4f
BO 591 0 America/La_Paz [67]=4-4m [234]=1-3-4f
BR 55 0 America/Sao_Paulo,America/Manaus ..9=2-5-4m .=2-4-4f
CH 41 0 Europe/Zurich 7=2-3-2-2m .=2-3-2-2f
CI 225 - Africa/Abidjan 0=2-2-2-4m 2=2-2-2-4f
CL 56 - America/Santiago 9=1-4-4m 2=1-4-4f .=2-3-4f
CN 86 0 Asia/Shanghai 1[3-9]=3-4-4m 10|2=2-4-4f .=3-3-4+1f
CO 57 0 America/Bogota 3=3-3-4m 6=3-3-4f
CR 506 - America/Costa_Rica [5-8]=4-4m [24]=4-4f
CY 357 - Asia/Nicosia 9=2-6m 2=2-6f
CZ 420 - Europe/Prague [67]=3-3-3m .=3-3-3f
DE 49 0 Europe/Berlin 1[67]=3-7+1m 15=4-7m [346-9]0|69|89=2-6+5f .=3-5+7f
DK 45 - Europe/Copenhagen .=2-2-2-2
DZ 213 0 Africa/Algiers [5-7]=3-2-2-2m .=2-2-2-2f
EC 593 0 America/Guayaquil 9=2-3-4m .=1-3-4f
EE 372 - Europe/Tallinn 5=4-3+1m .=3-4f
EG 20 0 Africa/Cairo 1=3-3-4m [23]=1-7+1f .=2-7f
ES 34 - Europe/Madrid [67]=3-2-2-2m [89]=3-2-2-2f
ET 251 0 Africa/Addis_Ababa [79]=2-3-4m .=2-3-4f
FI 358 0 Europe/Helsinki 4|50=2-3-3+2m .=2-3-2+3f
FR 33 0 Europe/Paris [67]=1-2-2-2-2m .=1-2-2-2-2f
GB 44 0 Europe/London 7=4-6m 2=2-4-4f 1=4-6f .=3-3-4
GH 233 0 Africa/Accra [25]=2-3-4m .=2-3-4f
GR 30 - Europe/Athens 6=3-3-4m 2=3-3-4f
GT 502 - America/Guatemala [3-5]=4-4m .=4-4f
HK 852 - Asia/Hong_Kong [4-79]=4-4m [23]=4-4f
HR 385 0 Europe/Zagreb 9=2-3-3+1m 1=1-4-3f .=2-3-3f
HU 36 06 Europe/Budapest [2357]0|31=2-3-4m 1=1-3-4f .=2-3-3f
ID 62 0 Asia/Jakarta,Asia/Jayapura 8=3-3-3+3m .=2-3-3+3f
IE 353 0 Europe/Dublin 8=2-3-4m 1=1-3-4f .=2-3-2+2f
IL 972 0 Asia/Jerusalem 5=2-3-4m .=1-3-4f
IN 91 0 Asia/Kolkata [6-9]=5-5m .=2-4-4f
IQ 964 0 Asia/Baghdad 7=3-3-4m .=2-3-3+1f
IR 98 0 Asia/Tehran 9=3-3-4m .=2-4-4f
IS 354 - Atlantic/Reykjavik [678]=3-4m [45]=3-4f
IT 39 - Europe/Rome 3=3-3-3+1m 0=2-4-2+3f
JO 962 0 Asia/Amman 7=1-4-4m .=1-3-4f
JP 81 0 Asia/Tokyo [789]0=2-4-4m [36]=1-4-4f .=2-3-4f
KE 254 0 Africa/Nairobi [17]=3-6m .=2-5+2f
KR 82 0 Asia/Seoul 10=2-4-4m 2=1-3-4+1f .=2-3-4+1f
KW 965 - Asia/Kuwait [4569]=4-4m 2=4-4f
KZ 7 8 Asia/Almaty 7[07]=3-3-4m 7=3-3-4f
LB 961 0 Asia/Beirut 3=1-3-3m 7|81=2-3-3m .=1-3-3f
LK 94 0 Asia/Colombo 7=2-3-4m .=2-3-4f
LT 370 0 Europe/Vilnius 6=3-5m .=3-5f
LU 352 - Europe/Luxembourg 6=3-3-3m .=2-2-2+5f
LV 371 - Europe/Riga 2=2-3-3m 6=2-3-3f
MA 212 0 Africa/Casablanca [67]=3-6m 5=3-6f
MO 853 - Asia/Macau 6=4-4m 2=4-4f
MT 356 - Europe/Malta [79]=4-4m 2=4-4f
MU 230 - Indian/Mauritius 5=4-4m .=3-4f
MX 52 - America/Mexico_City,America/Tijuana 55|56|33|81=2-4-4 .=3-3-4
MY 60 0 Asia/Kuala_Lumpur 1[15]=2-4-4m 1=2-3-4m 3=1-4-4f 8=2-3-3f .=1-3-4f
NG 234 0 Africa/Lagos [789]=3-3-4m .=2-2-3+3f
NL 31 0 Europe/Amsterdam 6=1-4-4m .=2-3-4f
NO 47 - Europe/Oslo [49]=3-2-3m .=2-2-2-2f
NP 977 0 Asia/Kathmandu 9=3-7m 1=1-7f .=2-6f
NZ 64 0 Pacific/Auckland 2=2-3-3+2m .=1-3-4f
OM 968 - Asia/Muscat [79]=4-4m 2=4-4f
PA 507 - America/Panama 6=4-4m .=3-4f
PE 51 0 America/Lima 9=3-3-3m 1=1-3-4f .=2-3-3f
PH 63 0 Asia/Manila 9=3-3-4m 2=1-4-4f .=2-3-4f
PK 92 0 Asia/Karachi 3=3-7m 2|4=2-4-4f .=2-3-4+1f
PL 48 - Europe/Warsaw 45|5[0137]|6[069]|7[2389]|88=3-3-3m .=2-3-2-2f
PT 351 - Europe/Lisbon 9=3-3-3m 2=3-3-3f
PY 595 0 America/Asuncion 9=3-3-3m .=2-3-2+2f
QA 974 - Asia/Qatar [3567]=4-4m 4=4-4f
RO 40 0 Europe/Bucharest 7=3-3-3m .=2-3-4f
RS 381 0 Europe/Belgrade 6=2-3-3+2m .=2-3-2+5f
RU 7 8 Europe/Moscow,Asia/Kamchatka 9=3-3-2-2m .=3-3-2-2f
SA 966 0 Asia/Riyadh 5=2-3-4m 1=2-3-4f
SE 46 0 Europe/Stockholm 7=2-3-2-2m 8=1-3-3+2f .=2-3-2+2f
SG 65 - Asia/Singapore [89]=4-4m [36]=4-4f
SI 386 0 Europe/Ljubljana [37]0|[3-7]1|4[019]|51|6[4589]=2-3-3m .=1-3-2-2f
SK 421 0 Europe/Bratislava 9=3-3-3m 2=1-4-4f .=2-3-2-2f
SN 221 - Africa/Dakar 7=2-3-2-2m 3=2-3-2-2f
TH 66 0 Asia/Bangkok [689]=2-3-4m .=1-3-4f
TN 216 - Africa/Tunis [2459]=2-3-3m [37]=2-3-3f
TR 90 0 Europe/Istanbul 5=3-3-2-2m [2-4]=3-3-2-2f
TW 886 0 Asia/Taipei 9=3-3-3m 2=1-4-4f .=1-3-4+1f
TZ 255 0 Africa/Dar_es_Salaam [67]=3-3-3m 2=2-3-4f
UA 380 0 Europe/Kyiv 39|50|6[3678]|73|9=2-3-4m .=2-3-4f
UG 256 0 Africa/Kampala 7=3-6m .=3-6f
UY 598 0 America/Montevideo 9=2-3-3m [24]=4-4f
VE 58 0 America/Caracas 4=3-3-4m 2=3-3-4f
VN 84 0 Asia/Ho_Chi_Minh [35789]=2-3-2-2m 2=2-4-4f
ZA 27 0 Africa/Johannesburg [678]=2-3-4m .=2-3-4f
US 1 1 America/New_York,America/Los_Angeles .=3-3-4
CA 1 1 America/Toronto,America/Vancouver .=3-3-4
DO 1 1 America/Santo_Domingo .=3-3-4
JM 1 1 America/Jamaica .=3-3-4
PR 1 1 America/Puerto_Rico .=3-3-4
TT 1 1 America/Port_of_Spain .=3-3-4`;

/** Whose area codes are whose, where a calling code is shared. The rest are the United States. */
const SHARED: [string, RegExp][] = [
  ["KZ", /^7[67]/],
  ["CA", /^1(204|226|236|249|250|257|263|289|306|343|354|365|367|368|382|403|416|418|428|431|437|438|450|468|474|506|514|519|548|579|581|584|587|604|613|639|647|672|683|705|709|742|753|778|780|782|807|819|825|867|873|879|902|905|942)/],
  ["DO", /^1(809|829|849)/],
  ["JM", /^1(876|658)/],
  ["PR", /^1(787|939)/],
  ["TT", /^1868/],
];

type Way = { test: RegExp; groups: number[]; more: number; kind: "mobile" | "landline" | "" };
export type Country = { iso: string; dial: string; trunk: string; zones: string[]; ways: Way[] };

export const COUNTRIES: Country[] = TABLE.trim()
  .split("\n")
  .map((line) => {
    const [iso, dial, trunk, zones, ...ways] = line.split(" ");
    return {
      iso,
      dial,
      trunk: trunk === "-" ? "" : trunk,
      zones: zones.split(","),
      ways: ways.map((w) => {
        const [, test, groups, more, kind] = /^(.+)=([\d-]+)(?:\+(\d+))?([mf]?)$/.exec(w)!;
        return { test: new RegExp(`^(?:${test})`), groups: groups.split("-").map(Number), more: Number(more ?? 0), kind: kind === "m" ? "mobile" : kind === "f" ? "landline" : "" } as Way;
      }),
    };
  });
const byIso = new Map(COUNTRIES.map((c) => [c.iso, c]));
export const countryOf = (iso: string) => byIso.get(iso);

/** Whose number this is, from its digits with the country code first. Calling codes never begin one another. */
export function whose(digits: string): Country | undefined {
  for (const [iso, test] of SHARED) if (test.test(digits)) return byIso.get(iso);
  const c = COUNTRIES.find((x) => digits.startsWith(x.dial) && x.iso !== "KZ" && x.dial !== "1");
  return c ?? (digits.startsWith("1") ? byIso.get("US") : undefined);
}

export type PhoneReading = {
  /** "+919876543210", or "" while there is nothing in it. */
  e164: string;
  country?: Country;
  /** The digits after the country code, without the 0 dialled at home. */
  national: string;
  /** As it is written: "98765 43210". */
  shown: string;
  kind: "mobile" | "landline" | "";
  /** How many digits are still to come, at the least. */
  missing: number;
  /** How many there are too many of. */
  extra: number;
  complete: boolean;
  /** Numbers there are not all one length, so what is missing is a good guess. */
  loose: boolean;
};

const inGroups = (digits: string, groups: number[]) => {
  const out: string[] = [];
  let at = 0;
  groups.forEach((n, i) => {
    const end = i === groups.length - 1 ? digits.length : at + n;
    if (at < digits.length) out.push(digits.slice(at, end));
    at = end;
  });
  return out.join(" ");
};
export const MOST = 15;

/** Reads what is in the field, for the country that is chosen. "+" or "00" at the start names another. */
export function readPhone(raw: string, chosen?: Country): PhoneReading {
  const abroad = /^\s*(\+|00)/.exec(raw);
  let digits = raw.replace(/\D/g, "");
  if (abroad) {
    if (abroad[1] === "00") digits = digits.slice(2);
    const c = whose(digits);
    if (!c) return { e164: digits ? `+${digits.slice(0, MOST)}` : "", national: digits, shown: `+${digits.slice(0, MOST)}`, kind: "", missing: 0, extra: 0, complete: false, loose: true };
    return readPhone(digits.slice(c.dial.length), c);
  }
  if (!chosen) return { e164: digits, national: digits, shown: digits, kind: "", missing: 0, extra: 0, complete: false, loose: true };
  const c = chosen;
  // the 0 dialled at home is left where it was typed, and left out of the number
  const trunk = c.trunk && digits.startsWith(c.trunk) ? c.trunk : "";
  const national = digits.slice(trunk.length, trunk.length + MOST - c.dial.length);
  const way = c.ways.find((w) => w.test.test(national)) ?? c.ways[0];
  const sure = !!national && c.ways.some((w) => w.test.test(national));
  const long = way.groups.reduce((a, b) => a + b, 0);
  const written = inGroups(national, way.groups);
  const missing = Math.max(0, long - national.length);
  const extra = Math.max(0, national.length - long - way.more);
  return { e164: national ? `+${c.dial}${national}` : "", country: c, national, shown: trunk + written, kind: sure ? way.kind : "", missing, extra, complete: sure && !missing && !extra, loose: way.more > 0 };
}

/** The places still to be filled, spaced as they will be: after 98765 4, "····". */
export function blanks(r: PhoneReading): string {
  if (!r.country || !r.missing) return "";
  const way = r.country.ways.find((w) => w.test.test(r.national)) ?? r.country.ways[0];
  let left = r.national.length;
  // steps over the digits that are there, and keeps the rest with its spaces
  for (const [i, ch] of [...inGroups("·".repeat(r.national.length + r.missing), way.groups)].entries()) {
    if (!left) return inGroups("·".repeat(r.national.length + r.missing), way.groups).slice(i);
    if (ch !== " ") left--;
  }
  return "";
}

export type Hour = { hour: number; minute: number; text: string; /** "Friday", if it isn't the same day there as here. */ day: string };
export function timeIn(zone: string, now: Date, locale: string, here?: string): Hour {
  const parts = (z?: string) => Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: z, hour: "2-digit", minute: "2-digit", hourCycle: "h23", day: "numeric" }).formatToParts(now).map((p) => [p.type, p.value]));
  const there = parts(zone);
  const day = parts(here).day === there.day ? "" : new Intl.DateTimeFormat(locale, { timeZone: zone, weekday: "long" }).format(now);
  return { hour: Number(there.hour), minute: Number(there.minute), text: new Intl.DateTimeFormat(locale, { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(now), day };
}
/** What most people are doing at that hour. */
export const doing = (h: number) => (h < 6 ? "Probably asleep" : h < 8 ? "Early there" : h < 18 ? "A fair time to ring" : h < 21 ? "Evening there" : h < 23 ? "Late there" : "Probably asleep");
