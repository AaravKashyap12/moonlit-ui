import { others, usual } from "./password-words";

/*
 * What a password is worth, seen by someone guessing it.
 *
 * A guesser does not try letters one by one. They try whole things: the passwords everyone uses, words, names,
 * years, keys that sit together, the same thing again. So the password is cut into the pieces that would take
 * the fewest guesses, and each piece is worth as many digits as its guesses have: 3 digits is a thousand.
 *
 * It all happens on the page and nothing is sent. It knows about 5,000 words, names and places, and their endings;
 * any other is known by its shape. No list is whole, so your server should still refuse passwords known to be stolen.
 */

export type PieceKind = "common" | "own" | "word" | "year" | "date" | "run" | "keys" | "again" | "random" | "join";
export type Piece = { from: number; to: number; kind: PieceKind; digits: number; swapped?: boolean };
export type Worth = { pieces: Piece[]; digits: number; seconds: number };

const COMMON =
  "password 123456 qwerty letmein welcome admin iloveyou monkey dragon football baseball sunshine princess master shadow superman batman trustno1 login starwars hello freedom whatever michael jordan hunter ranger soccer hockey killer george charlie andrew michelle jessica pepper daniel access passw0rd joshua ashley thomas robert matthew cheese summer winter spring autumn flower computer internet secret samsung google liverpool arsenal chelsea england london scotland ireland maggie ginger buster tigger cookie chocolate banana orange purple yellow diamond silver golden pokemon minecraft blink182 love lovely angel jesus christ family friend friends amanda nicole hannah jennifer thunder phoenix mustang ferrari porsche mercedes corvette harley yankees lakers eagles steelers cowboys marina natasha oliver oscar harry william james david richard anthony patrick alexander samantha elizabeth victoria rachel rebecca sophie emma lucy lauren megan bailey rocky buddy max test guest user root changeme default temp demo pass abc123 qwerty123 1q2w3e4r 1qaz2wsx qazwsx zaq12wsx asdfgh asdf zxcvbn zxcvbnm 111111 000000 123123 654321 666666 696969 121212 112233 159753 987654321 matrix hacker ninja azerty money pussy biteme fuckyou fuckme sexy asshole cocacola nothing player snoopy tinkerbell babygirl loveme jasmine monster zombie wizard merlin falcon tiger lion panther wolf eagle bear"
    .split(" ");

/** For making one up: short, plain, easy to spell, no two alike. */
const WORDS =
  "acorn actor agree alarm album alley almond amber anchor ankle apple apron arch arrow artist atlas attic aunt autumn avenue axle bacon badge baker balcony ballet balloon bamboo banjo bank barley barn barrel basil basket beach bead beaker beam bean beaver beech beetle bell belt bench berry bicycle birch biscuit blanket blaze block blossom blouse board boat bobbin bonnet book boot border bottle boulder bowl bracket branch brass bread breeze brick bridge broom brush bucket buckle bugle bulb bundle butter button cabbage cabin cable cactus cake camel camera candle canoe canvas canyon carbon cargo carpet carrot cart castle cedar cellar cement cereal chalk chapel cherry chess chimney chorus cider cinema circle clam clay cliff cloak clock cloth cloud clover coal cobalt cobble cocoa coffee collar comet compass concert copper coral cork corner cotton county cousin cradle crane crater crayon cream cricket crumb crystal cuckoo curtain cushion cymbal daisy dance deer denim depot desert desk diary dinner dolphin domino donkey door dough drawer drift drill drum duck dune dusk eagle early earth easel echo editor eight elbow elm ember engine envelope errand escape evening fabric falcon farm feather fence fennel fern ferry fiddle field fig filter finch finger fjord flag flame flannel flask fleece flint flour flute foam fog forest fork fossil fountain fox frame frost fruit funnel galaxy gallery garage garden garlic gate gecko ginger glacier glass globe glove goose grain grape gravel grid guitar gully hammer hammock harbour harp harvest hazel heath hedge helmet herb heron hinge honey hood hook horizon hotel igloo indigo inkwell iris island ivory ivy jacket jam jasper jelly jersey jigsaw jug jungle juniper kayak kernel kettle kite kitten knot ladder ladle lagoon lake lamp lantern larch lark latch lava lawn leaf leather ledge lemon lens lentil letter lever library lichen lime linen lizard lobby locket lodge loom lotus lumber lunch magnet magpie mango mantle maple marble margin market marsh mason meadow melon menu mill mineral mint mirror mitten moat mole morning mosaic moss moth motor mountain muffin mural museum mushroom mustard napkin nectar needle nest nettle nickel noodle north notebook nutmeg oak oasis oat ocean olive onion opal orbit orchard organ otter oval oven owl oyster paddle painter palm panda panel paper parcel parrot parsley pastry path pavement peach pebble pelican pencil penguin pepper piano pickle picnic pigeon pillow pilot pine pistachio pitcher planet plank plaster plate plaza plum pocket poem pollen pond poppy porch portrait postcard potato pottery prairie prism pudding pulley pumpkin puzzle quarry quartz quilt quiver rabbit radio raft railway raisin raven recipe reef ribbon ridge river robin rocket roof rope rosemary rudder saddle saffron sail salad salmon sandal satchel saucer scarf school scooter seal season seed shadow shed shell shelf shepherd shore shovel shutter silk siren sketch sleeve slipper smoke snail snow sofa soup spade sparrow spice spider spinach spoon sprout squid stable stairs stamp station steam stone stool storm stove straw stream string studio sugar suitcase summit sundial supper swallow swan sweater swing syrup table tailor tambourine tandem teapot temple tent terrace theatre thimble thistle thread thumb thyme ticket tide timber toast token tomato torch towel tower tractor trail tray tulip tunnel turnip turtle twig umbrella valley vanilla vase velvet verse village vinegar violin wagon walnut walrus waltz water wave weaver wharf wheat whisk whistle willow window wing winter wool wren yarn yoghurt zebra zinc zipper"
    .split(" ");
const LISTED = WORDS.length;

let ranks: Map<string, number> | null = null;
/** How far down a guesser's list each word is. Unpacked the first time it is wanted. */
function ranked() {
  if (ranks) return ranks;
  const map = new Map<string, number>();
  const add = (list: string[], place: (i: number) => number) => list.forEach((w, i) => map.has(w) || map.set(w, place(i)));
  add(COMMON, (i) => i + 1);
  add(WORDS, () => LISTED);
  add(usual(), () => 1600);
  add(others(), () => 5000);
  return (ranks = map);
}
/* walks, walked, walking, walker: the same guess, with an ending */
const ENDINGS: [RegExp, string][] = [
  [/ies$/, "y"], [/ied$/, "y"], [/(ss|sh|ch|x|z)es$/, "$1"], [/s$/, ""], [/(.)\1ed$/, "$1"], [/ed$/, ""], [/ed$/, "e"], [/(.)\1ing$/, "$1"], [/ing$/, ""], [/ing$/, "e"],
  [/ily$/, "y"], [/ly$/, ""], [/(.)\1er$/, "$1"], [/er$/, ""], [/er$/, "e"], [/est$/, ""], [/iness$/, "y"], [/ness$/, ""], [/ful$/, ""], [/less$/, ""],
];
function rankOf(word: string) {
  const map = ranked();
  const own = map.get(word);
  if (own || word.length < 5) return own;
  for (const [re, to] of ENDINGS) {
    if (!re.test(word)) continue;
    const stem = map.get(word.replace(re, to));
    if (stem) return Math.max(1600, stem) * 2;
  }
}

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890", "qazwsxedcrfvtgbyhnujm", "1q2w3e4r5t6y7u8i9o0p", "azertyuiop"];
const ROWS_BOTH = ROWS.flatMap((r) => [r, [...r].reverse().join("")]);
const SWAPS: Record<string, string> = { "@": "a", "4": "a", "3": "e", "1": "i", "!": "i", "0": "o", $: "s", "5": "s", "7": "t", "+": "t", "8": "b" };
const log = Math.log10;

let threes: Set<string> | null = null;
/**
 * Whether it is made like a word: most of its letters, taken three at a time, stand together in words it does know.
 * Letters picked at random hardly ever do.
 */
function wordly(s: string) {
  if (s.length < 5 || s.length > 15 || !/^[a-z]+$/.test(s) || !/[aeiouy]/.test(s)) return false;
  if (!threes) {
    threes = new Set();
    for (const w of ranked().keys()) if (/^[a-z]{3,}$/.test(w)) for (let i = 0, p = `^${w}$`; i < p.length - 2; i++) threes.add(p.slice(i, i + 3));
  }
  const p = `^${s}$`;
  let known = 0;
  for (let i = 0; i < p.length - 2; i++) if (threes.has(p.slice(i, i + 3))) known++;
  return known / (p.length - 2) >= (s.length < 7 ? 0.84 : 0.74);
}

/** Everything a guesser would know at sight. */
function known(password: string, own: string[]): Piece[] {
  const found: Piece[] = [];
  const low = password.toLowerCase();
  const plain = [...low].map((c) => SWAPS[c] ?? c).join("");
  const mine = own.flatMap((o) => o.toLowerCase().split(/[^a-z0-9]+/)).filter((o) => o.length > 2);
  const n = low.length;
  const add = (from: number, to: number, kind: PieceKind, digits: number, swapped?: boolean) => found.push({ from, to, kind, digits: Math.max(0.05, digits), swapped });
  // a capital at the front or all through is tried as a matter of course; capitals dotted about cost more
  const capitals = (s: string) => {
    const up = s.replace(/[^A-Z]/g, "").length;
    return !up ? 0 : up === 1 && /^[A-Z]/.test(s) ? 0.3 : s === s.toUpperCase() ? 0.3 : 0.3 + up * 0.35;
  };
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j <= Math.min(n, i + 16); j++) {
      const s = low.slice(i, j);
      const t = plain.slice(i, j);
      const caps = capitals(password.slice(i, j));
      // a long one may be two run together
      const shape = j - i > 10 ? 5.5 : 4.5;
      const swaps = [...s].filter((c, k) => c !== t[k]).length;
      if (mine.includes(s) || mine.includes(t)) add(i, j, "own", 0.7 + caps, mine.includes(s) ? undefined : true);
      if (j - i < 3) continue;
      const plainly = rankOf(s);
      const rank = plainly ?? (s === t ? undefined : rankOf(t));
      if (rank) {
        const swapped = !plainly;
        add(i, j, rank <= COMMON.length && COMMON[rank - 1] === (swapped ? t : s) ? "common" : "word", log(rank + 1) + caps + (swapped ? 0.3 * swaps : 0), swapped || undefined);
      } else if (wordly(s)) add(i, j, "word", shape + caps);
      else if (swaps && swaps <= 3 && wordly(t)) add(i, j, "word", shape + caps + 0.3 * swaps, true);
      if ((j - i > 3 || /^\d+$/.test(s)) && ROWS_BOTH.some((r) => r.includes(s))) add(i, j, "keys", 0.9 + log(s.length));
    }
    // abc, 321
    for (const d of [1, -1]) {
      let j = i + 1;
      while (j < n && low.charCodeAt(j) - low.charCodeAt(j - 1) === d && /[a-z0-9]/.test(low[j])) j++;
      if (j - i >= 3) add(i, j, "run", 0.9 + log(j - i));
    }
    // aaa, or the same few letters again
    for (let size = 1; size <= 6; size++) {
      const unit = low.slice(i, i + size);
      let j = i + size;
      while (low.slice(j, j + size) === unit && unit.length === size) j += size;
      const times = (j - i) / size;
      if (times >= (size === 1 ? 3 : 2)) add(i, j, "again", (size === 1 ? 1 : Math.min(size * 1.2, 4.5)) + log(times));
    }
    const year = /^(19\d\d|20[0-3]\d)/.exec(low.slice(i));
    if (year) add(i, i + 4, "year", 1.9);
    const date = /^(0?[1-9]|[12]\d|3[01])([-/. ]?)(0?[1-9]|1[0-2])\2((?:19|20)\d\d|\d\d)/.exec(low.slice(i));
    if (date && date[0].length >= 6) add(i, i + date[0].length, "date", 4.4);
  }
  return found;
}

/** Splits a password into the pieces that would take the fewest guesses. `rate` is guesses a second. */
export function worthOf(password: string, { own = [], rate = 1e5 }: { own?: string[]; rate?: number } = {}): Worth {
  const text = password.slice(0, 160);
  const n = text.length;
  const found = known(text, own);
  const pool = (/[a-z]/.test(text) ? 26 : 0) + (/[A-Z]/.test(text) ? 26 : 0) + (/\d/.test(text) ? 10 : 0) + (/[^a-zA-Z0-9]/.test(text) ? 33 : 0);
  const one = (i: number): Piece => {
    const c = text[i];
    // a space or a dash between words, and the 1 or ! people put at the end, are expected
    if (/[\s\-_.]/.test(c) && i > 0 && i < n - 1) return { from: i, to: i + 1, kind: "join", digits: 0.1 };
    if (i === n - 1 && /[!1?.]/.test(c) && /[a-z\d]/i.test(text[i - 1] ?? "")) return { from: i, to: i + 1, kind: "random", digits: 0.7 };
    return { from: i, to: i + 1, kind: "random", digits: log(pool) };
  };
  const best: { digits: number; last: Piece | null }[] = [{ digits: 0, last: null }];
  for (let j = 1; j <= n; j++) {
    const last = one(j - 1);
    let top = { digits: best[j - 1].digits + last.digits, last };
    for (const p of found) if (p.to === j && best[p.from].digits + p.digits < top.digits) top = { digits: best[p.from].digits + p.digits, last: p };
    best[j] = top;
  }
  const pieces: Piece[] = [];
  for (let j = n; j > 0; ) {
    const p = best[j].last!;
    const next = pieces[0];
    // characters with nothing to them stand together as one piece
    if (p.kind === "random" && next?.kind === "random") pieces[0] = { ...next, from: p.from, digits: next.digits + p.digits };
    else pieces.unshift(p);
    j = p.from;
  }
  const digits = best[n].digits;
  return { pieces, digits, seconds: 10 ** digits / 2 / rate };
}

/** Letters it could make nothing of, but which could be said: a word or a name it doesn't know, perhaps. */
export function unknownWord(password: string, worth: Worth) {
  for (const p of worth.pieces) {
    const run = p.kind === "random" ? /[a-z]{5,}/i.exec(password.slice(p.from, p.to))?.[0] : undefined;
    if (run && (run.match(/[aeiouy]/gi)?.length ?? 0) / run.length >= 0.2) return run;
  }
  return null;
}

/** "at once", "in 3 hours", "in 40 years". */
export function guessedIn(seconds: number) {
  if (seconds < 1) return "at once";
  const steps: [number, string][] = [[60, "second"], [60, "minute"], [24, "hour"], [30.4, "day"], [12, "month"], [1000, "year"]];
  let v = seconds;
  for (const [size, name] of steps) {
    if (v < size) return `in ${Math.max(1, Math.round(v))} ${name}${Math.round(v) > 1 ? "s" : ""}`;
    v /= size;
  }
  return v < 1000 ? `in ${Math.round(v)} thousand years` : "in longer than anyone will try";
}

/** Makes one up: words picked at random by the browser, enough of them to be worth `digits`. */
export function makePassword(digits = 13.5, between = "-", own: string[] = []) {
  const buffer = new Uint32Array(1);
  const word = (): string => {
    crypto.getRandomValues(buffer);
    // throw away the few numbers at the top that would favour the first words
    return buffer[0] < Math.floor(2 ** 32 / LISTED) * LISTED ? WORDS[buffer[0] % LISTED] : word();
  };
  const count = Math.ceil(digits / log(LISTED));
  for (let tries = 0; ; tries++) {
    // one with a word everybody tries, or the same word twice, may fall short: it is thrown away whole, and another made
    const made = Array.from({ length: count + Math.floor(tries / 40) }, word).join(between);
    if (worthOf(made, { own }).digits >= digits || tries > 400) return made;
  }
}
