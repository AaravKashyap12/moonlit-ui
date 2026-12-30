/*
 * Reads an address however it is written, and sets it out as the post of that country wants it.
 *
 * It works by the shape of things and looks nothing up: a postcode has a pattern, a street has a number or a word such
 * as "road", and what is left before is who and what is left after is where. It can be wrong, so every piece can be
 * put right by hand.
 */

export type AddressPart = "name" | "extra" | "street" | "town" | "region" | "postcode";
export type Address = Record<AddressPart, string> & { /** Two letters: "GB". */ country: string };
export const EMPTY: Address = { name: "", extra: "", street: "", town: "", region: "", postcode: "", country: "" };

type Land = {
  /** The lines, in order. One letter a part, with anything printed between them. */
  lines: string;
  /** A postcode, whole. */
  code: RegExp;
  /** How it is spaced. */
  neat?: (raw: string) => string;
  /** Its name for one: "ZIP code". */
  called?: string;
  /** Towns are printed in capitals. */
  loud?: boolean;
  /** A region has to be there. */
  region?: string;
  /** Names it goes by, in lower case. */
  names: string;
  /** Words that give it away. */
  hints?: string;
  example: string;
};
const split = (at: number, by = " ") => (raw: string) => {
  const s = raw.replace(/[\s-]/g, "").toUpperCase();
  return s.length > at ? `${s.slice(0, at)}${by}${s.slice(at)}` : s;
};
export const LANDS: Record<string, Land> = {
  GB: { lines: "n/x/s/t/p", code: /^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/, neat: (r) => { const s = r.replace(/\s/g, "").toUpperCase(); return s.length > 4 ? `${s.slice(0, -3)} ${s.slice(-3)}` : r.toUpperCase().trim(); }, loud: true, names: "united kingdom,uk,great britain,england,scotland,wales,northern ireland", hints: "london,manchester,edinburgh,glasgow,bristol,leeds,cardiff,birmingham,liverpool,oxford,cambridge,bath,york", example: "BS1 4DJ" },
  IE: { lines: "n/x/s/t/p", code: /^[A-Z]\d[\dW] [A-Z\d]{4}$/, neat: split(3), called: "Eircode", names: "ireland,éire,eire,republic of ireland", hints: "dublin,cork,galway,limerick", example: "D02 AF30" },
  US: { lines: "n/s/x/t, r p", code: /^\d{5}(-\d{4})?$/, called: "ZIP code", region: "State", names: "united states,united states of america,usa,us,u.s.a.,america", hints: "new york,chicago,boston,seattle,san francisco,los angeles,portland,austin,denver,brooklyn", example: "10012" },
  CA: { lines: "n/s/x/t r p", code: /^[A-Z]\d[A-Z] \d[A-Z]\d$/, neat: split(3), called: "Postal code", region: "Province", names: "canada", hints: "toronto,montreal,montréal,vancouver,ottawa,calgary", example: "M5V 2T6" },
  AU: { lines: "n/x/s/t r p", code: /^\d{4}$/, region: "State", names: "australia", hints: "sydney,melbourne,brisbane,perth,adelaide", example: "3065" },
  NZ: { lines: "n/x/s/t p", code: /^\d{4}$/, names: "new zealand,aotearoa", hints: "auckland,wellington,christchurch,dunedin", example: "6011" },
  DE: { lines: "n/s/x/p t", code: /^\d{5}$/, names: "germany,deutschland", hints: "straße,strasse,str.,platz,berlin,hamburg,münchen,munich,köln,cologne,frankfurt,leipzig,dresden", example: "10119" },
  AT: { lines: "n/s/x/p t", code: /^\d{4}$/, names: "austria,österreich", hints: "wien,vienna,graz,salzburg,linz,innsbruck", example: "1070" },
  CH: { lines: "n/s/x/p t", code: /^\d{4}$/, names: "switzerland,schweiz,suisse,svizzera", hints: "zürich,zurich,genève,geneva,basel,bern,lausanne,luzern", example: "8004" },
  FR: { lines: "n/x/s/p t", code: /^\d{5}$/, loud: true, names: "france", hints: "rue,avenue de,boulevard,quai,impasse,paris,lyon,marseille,bordeaux,lille,nantes,toulouse", example: "75011" },
  BE: { lines: "n/s/x/p t", code: /^\d{4}$/, names: "belgium,belgië,belgique", hints: "brussels,bruxelles,brussel,gent,ghent,antwerpen,antwerp,liège,brugge", example: "1000" },
  NL: { lines: "n/s/x/p t", code: /^\d{4} [A-Z]{2}$/, neat: split(4), names: "netherlands,the netherlands,nederland,holland", hints: "straat,gracht,laan,amsterdam,rotterdam,utrecht,den haag,eindhoven", example: "1016 GC" },
  ES: { lines: "n/s/x/p t", code: /^\d{5}$/, names: "spain,españa,espana", hints: "calle,plaza,paseo,avenida,madrid,barcelona,sevilla,valencia,bilbao", example: "28004" },
  IT: { lines: "n/s/x/p t r", code: /^\d{5}$/, names: "italy,italia", hints: "via,piazza,corso,viale,roma,rome,milano,milan,napoli,torino,firenze,bologna,venezia", example: "20121" },
  PT: { lines: "n/s/x/p t", code: /^\d{4}-\d{3}$/, neat: split(4, "-"), names: "portugal", hints: "rua,travessa,largo,lisboa,lisbon,porto,coimbra,braga", example: "1200-109" },
  SE: { lines: "n/s/x/p t", code: /^\d{3} \d{2}$/, neat: split(3), names: "sweden,sverige", hints: "gatan,vägen,stockholm,göteborg,malmö,uppsala", example: "114 55" },
  DK: { lines: "n/s/x/p t", code: /^\d{4}$/, names: "denmark,danmark", hints: "gade,københavn,copenhagen,aarhus,odense", example: "2200" },
  NO: { lines: "n/s/x/p t", code: /^\d{4}$/, names: "norway,norge", hints: "gata,veien,oslo,bergen,trondheim", example: "0171" },
  FI: { lines: "n/s/x/p t", code: /^\d{5}$/, names: "finland,suomi", hints: "katu,helsinki,tampere,turku,espoo", example: "00120" },
  PL: { lines: "n/s/x/p t", code: /^\d{2}-\d{3}$/, neat: split(2, "-"), names: "poland,polska", hints: "ulica,ul.,warszawa,warsaw,kraków,krakow,gdańsk,wrocław", example: "00-363" },
  IN: { lines: "n/x/s/t p/r", code: /^\d{6}$/, neat: (r) => r.replace(/\s/g, ""), called: "PIN code", names: "india,bharat", hints: "marg,nagar,mumbai,delhi,new delhi,bengaluru,bangalore,chennai,kolkata,pune,hyderabad,ahmedabad", example: "400050" },
  JP: { lines: "n/x/s/t, r p", code: /^\d{3}-\d{4}$/, neat: split(3, "-"), names: "japan,nippon", hints: "chome,-ku,tokyo,osaka,kyoto,nagoya,sapporo", example: "150-0001" },
  BR: { lines: "n/s/x/t r/p", code: /^\d{5}-\d{3}$/, neat: split(5, "-"), called: "CEP", region: "State", names: "brazil,brasil", hints: "são paulo,sao paulo,rio de janeiro,salvador,curitiba,recife", example: "01310-100" },
};
export const PARTS: Record<string, AddressPart> = { n: "name", x: "extra", s: "street", t: "town", r: "region", p: "postcode" };

const STATES = "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC".split(" ");
const PROVINCES = "AB BC MB NB NL NS NT NU ON PE QC SK YT".split(" ");
const OZ = "NSW VIC QLD SA WA TAS ACT NT".split(" ");
const REGIONS: Record<string, string[]> = { US: STATES, CA: PROVINCES, AU: OZ };

const STREET = /(?:^|\s)(?:street|st|road|rd|lane|ln|avenue|ave|drive|dr|close|court|ct|crescent|terrace|place|pl|square|sq|way|row|hill|gardens|grove|mews|walk|park|parade|quay|wharf|boulevard|blvd|highway|hwy|broadway|marg|nagar)\.?(?=\s|$)/gi;
const LOCAL = /(?:^|\s)(?:rue|quai|impasse|calle|plaza|paseo|avenida|via|piazza|corso|viale|rua|travessa|largo|ulica|ul\.)\s|(?:stra(?:ß|ss)e|str\.|platz|allee|straat|gracht|laan|plein|gatan|vägen|gade|vej|gata|veien|katu)(?=\s|$)/i;
const ENDINGS = "straße strasse straat gracht laan gatan vägen gade gata veien katu".split(" ");
/** Counties are not needed on a British envelope, but people write them. */
const COUNTIES = /^(?:(?:north|south|east|west|greater|county|co\.?)\s+)?(?:avon|bedfordshire|berkshire|buckinghamshire|cambridgeshire|cheshire|cornwall|cumbria|derbyshire|devon|dorset|durham|essex|gloucestershire|hampshire|herefordshire|hertfordshire|kent|lancashire|leicestershire|lincolnshire|middlesex|norfolk|northamptonshire|northumberland|nottinghamshire|oxfordshire|rutland|shropshire|somerset|staffordshire|suffolk|surrey|sussex|warwickshire|midlands|wiltshire|worcestershire|yorkshire|fife|lothian|gwynedd|powys|dyfed|antrim|down|tyrone)$/i;
const WITHIN = /^(?:flat|apt|apartment|unit|suite|room|floor|studio|level|no\.?|c\/o|\d+(?:st|nd|rd|th) floor)\b/i;

/** Postcodes nobody else's could be mistaken for. */
const PLAIN: [string, RegExp][] = [
  ["GB", /\b(?:[A-Z]{1,2}\d[A-Z\d]?)\s*\d[A-Z]{2}\b/i],
  ["CA", /\b[A-Z]\d[A-Z][\s-]?\d[A-Z]\d\b/i],
  ["JP", /\b\d{3}-\d{4}\b/],
  ["BR", /\b\d{5}-\d{3}\b/],
  ["PT", /\b\d{4}-\d{3}\b/],
  ["PL", /\b\d{2}-\d{3}\b/],
  ["NL", /\b\d{4}\s?[A-Z]{2}\b(?!\s*\d)/],
];
const LOOSE: Record<string, RegExp> = { IE: /\b[A-Z]\d[\dW]\s?[A-Z\d]{4}\b/i, US: /\b\d{5}(?:-\d{4})?\b/, AU: /\b\d{4}\b/, NZ: /\b\d{4}\b/, AT: /\b\d{4}\b/, CH: /\b\d{4}\b/, BE: /\b\d{4}\b/, DK: /\b\d{4}\b/, NO: /\b\d{4}\b/, SE: /\b\d{3}\s?\d{2}\b/, IN: /\b\d{3}\s?\d{3}\b/, NL: /\b\d{4}\s?[A-Z]{2}\b/i };
const FIVE = /\b\d{5}\b/;

const SMALL = new Set(["de", "la", "le", "du", "des", "van", "von", "der", "den", "and", "of", "the", "on", "in", "upon", "di", "da", "do", "dos", "el", "los", "rue", "via", "calle"]);
/** Gives capitals to words typed without any. What has some already is left alone. */
export const capital = (s: string) =>
  /\p{Lu}/u.test(s) ? s : s.replace(/[\p{L}\d][\p{L}\d'’.]*/gu, (w, at: number) => (at > 0 && SMALL.has(w) ? w : /^\d/.test(w) ? (/^\d+[a-z]$/.test(w) ? w.toUpperCase() : w) : w[0].toUpperCase() + w.slice(1)));

export function readAddress(text: string, home: string): Address {
  const out: Address = { ...EMPTY, country: home };
  let rest = text.replace(/\r/g, "").replace(/[ \t]+/g, " ").trim();
  if (!rest) return out;
  const low = () => ` ${rest.toLowerCase().replace(/[\n,;]/g, " , ")} `;

  // where: said outright, given away by a postcode, or by a word
  let country = "";
  for (const [iso, l] of Object.entries(LANDS))
    for (const n of l.names.split(",")) {
      const m = new RegExp(`(?:^|[\\n,;]|\\s)\\s*${n.replace(/\./g, "\\.")}\\.?\\s*$`, "i").exec(rest);
      // "Wales" at the end is a country; "New South Wales" is not
      if (m && !(n === "wales" && /south\s+wales\s*$/i.test(rest)) && !(n.length === 2 && !/[\n,;\s]/.test(rest))) {
        if (!country || n.length > country.length) [country, out.country] = [n, iso];
      }
    }
  if (country) rest = rest.replace(new RegExp(`[\\n,;\\s]*${country.replace(/\./g, "\\.")}\\.?\\s*$`, "i"), "");
  else {
    const code = PLAIN.find(([, re]) => re.test(rest));
    const state = /\b([A-Z]{2})[\s,]+\d{5}(?:-\d{4})?\b/.exec(rest);
    if (state && STATES.includes(state[1])) out.country = "US";
    else if (/\b(?:NSW|VIC|QLD|TAS|ACT)\b/.test(rest)) out.country = "AU";
    else if (code) out.country = code[0];
    else {
      const l = low();
      // a town settles it; the ending of a street only suggests: Zürich has its Strassen too
      let most = 0;
      for (const [iso, x] of Object.entries(LANDS)) {
        const sum = (x.hints?.split(",") ?? []).reduce((n, h) => n + (ENDINGS.includes(h) ? (l.includes(`${h} `) ? 1 : 0) : l.includes(` ${h} `) ? 2 : 0), 0);
        if (sum > most) [most, out.country] = [sum, iso];
      }
    }
  }
  const land = LANDS[out.country] ?? LANDS.GB;

  // the postcode, from the end: a house may have a number like one
  const re = PLAIN.find(([c]) => c === out.country)?.[1] ?? LOOSE[out.country] ?? FIVE;
  const all = [...rest.matchAll(new RegExp(re.source, `${re.flags.replace("g", "")}g`))];
  const hit = all.at(-1);
  let after = "";
  if (hit && !(hit.index === 0 && /^\d{3,5}$/.test(hit[0]) && /^\s+\p{L}/u.test(rest.slice(hit[0].length)) && !/[\n,]/.test(rest))) {
    out.postcode = land.neat ? land.neat(hit[0]) : hit[0].toUpperCase();
    after = rest.slice(hit.index + hit[0].length);
    rest = `${rest.slice(0, hit.index)}\u0001${after}`;
  }
  // a state or a province stands alone
  const known = REGIONS[out.country];
  if (known) {
    const r = [...rest.matchAll(/(?:^|[\s,])([A-Za-z]{2,3})(?=[\s,\u0001]|$)/g)].reverse().find((m) => known.includes(m[1]) || (known.includes(m[1].toUpperCase()) && /^[\s,]*\u0001/.test(rest.slice(m.index + m[0].length))));
    if (r) {
      out.region = r[1].toUpperCase();
      rest = rest.slice(0, r.index) + rest.slice(r.index + r[0].length);
    }
  }

  // "75011 Paris": what stands after the code, on its line, is the town
  const first = land.lines.includes("p t");
  if (first && rest.includes("\u0001")) {
    const m = /\u0001\s*([^\n,;]+)/.exec(rest);
    if (m) {
      out.town = m[1].trim();
      rest = rest.replace(m[0], "\n");
    }
  }
  const pieces = rest.replace(/\u0001/g, "\n").split(/[\n,;]+/).map((p) => p.trim()).filter(Boolean);
  if (out.country === "GB" && pieces.length > 1 && COUNTIES.test(pieces.at(-1)!)) out.region = pieces.pop()!;
  // "Roma RM", "Curitiba PR"
  if (out.country === "IT" || out.country === "BR") {
    const at = out.town ? null : pieces.length - 1;
    const m = /^(.+?)[\s-]+([A-Z]{2})$/.exec(at === null ? out.town : (pieces[at] ?? ""));
    if (m) {
      out.region = m[2];
      if (at === null) out.town = m[1];
      else pieces[at] = m[1];
    }
  }
  const isStreet = (p: string) => !WITHIN.test(p) && (/\d/.test(p) || new RegExp(STREET.source, "i").test(p) || LOCAL.test(p));
  const s = pieces.findIndex(isStreet);
  if (s < 0) {
    // no street yet: who it is for, and then the town if there is more
    const lone = pieces.filter((p) => !WITHIN.test(p));
    const town = land.hints?.split(",") ?? [];
    if (lone.length > 2) {
      // a house with a name, on a road with no number
      [out.name, out.street, out.town] = lone;
      out.extra = [...pieces.filter((p) => WITHIN.test(p)), ...lone.slice(3)].join(", ");
    } else if (lone.length === 1 && town.includes(lone[0].toLowerCase()) && !out.town) out.town = lone[0];
    else out.name = lone[0] ?? "";
    if (lone.length === 2 && !out.town) out.town = lone[1];
    if (lone.length < 3) out.extra = pieces.filter((p) => WITHIN.test(p)).join(", ");
  } else {
    let street = pieces[s];
    // a flat, then the house: "Flat 3 14 Hill Street"
    // everything written in one breath: who, number, street, town
    const head = /^([^\d]+?)\s+(?=\d)/.exec(street);
    // one word before a number is a street, as in Mannerheimintie 14; two are somebody
    if (head && s === 0 && head[1].includes(" ") && !LOCAL.test(`${head[1]} `) && !new RegExp(STREET.source, "i").test(head[1]) && /\p{L}{2}/u.test(head[1])) {
      out.name = head[1];
      street = street.slice(head[0].length);
    }
    const kinds = [...street.matchAll(new RegExp(STREET.source, "gi"))].filter((m) => m.index > 0);
    // "Hill Street" is two such words, and one street
    let end = -1;
    for (const m of kinds) if (end < 0 || m.index <= end) end = m.index + m[0].length;
    if (end > 0 && end < street.length && !pieces[s + 1] && !out.town) {
      out.town = street.slice(end).trim();
      street = street.slice(0, end);
    }
    out.street = street.trim();
    const before = pieces.slice(0, s);
    const later = pieces.slice(s + 1);
    if (before.length) out.name = before[0] && !WITHIN.test(before[0]) ? before.shift()! : out.name;
    if (!out.town && later.length) {
      const i = later.findLastIndex((p) => !WITHIN.test(p));
      if (i >= 0) out.town = later.splice(i, 1)[0];
    }
    if (land.region === undefined && out.country === "IN" && later.length && !out.region) out.region = "";
    out.extra = [...before, ...later].join(", ");
  }
  for (const k of ["name", "extra", "street", "town"] as const) out[k] = capital(out[k].replace(/^[\s,.-]+|[\s,-]+$/g, ""));
  return out;
}

export type AddressLine = { part: AddressPart; before: string }[];
/** Its lines, in the order that country's post wants. */
export const linesFor = (country: string): AddressLine[] =>
  (LANDS[country] ?? LANDS.GB).lines.split("/").map((l) => [...l.matchAll(/([^a-z]*)([a-z])/g)].map((m) => ({ before: m[1], part: PARTS[m[2]] })));

/** What still has to be there before it will arrive. */
export function wanting(a: Address): AddressPart[] {
  const land = LANDS[a.country] ?? LANDS.GB;
  const need: AddressPart[] = ["name", "street", "town", ...(land.region ? (["region"] as const) : []), "postcode"];
  return need.filter((p) => !a[p].trim() || (p === "postcode" && !land.code.test(a.postcode.trim())));
}

/** Ready to print. The country is there if it goes abroad. */
export function writeAddress(a: Address, home?: string, countryName = a.country) {
  const land = LANDS[a.country] ?? LANDS.GB;
  const out = linesFor(a.country)
    .map((l) => l.reduce((s, p) => { const v = p.part === "town" && land.loud ? a.town.toUpperCase() : a[p.part]; return v ? s + (s ? p.before || " " : "") + v : s; }, ""))
    .filter(Boolean);
  return [...out, ...(home && home !== a.country ? [countryName.toUpperCase()] : [])].join("\n");
}
