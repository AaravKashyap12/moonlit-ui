/*
 * What a password is worth, seen by someone guessing it.
 *
 * A guesser does not try letters one by one. They try whole things: the passwords everyone uses, words, names,
 * years, keys that sit together, the same thing again. So the password is cut into the pieces that would take
 * the fewest guesses, and each piece is worth as many digits as its guesses have: 3 digits is a thousand.
 *
 * It all happens on the page and nothing is sent. The lists here are short, so that they cost little to load; a
 * word that is not in them is known by its shape. Your server should still refuse passwords known to be stolen.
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

const RANK = new Map<string, number>();
COMMON.forEach((w, i) => RANK.set(w, i + 1));
WORDS.forEach((w) => RANK.has(w) || RANK.set(w, LISTED));

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890", "qazwsxedcrfvtgbyhnujm", "1q2w3e4r5t6y7u8i9o0p", "azertyuiop"];
const ROWS_BOTH = ROWS.flatMap((r) => [r, [...r].reverse().join("")]);
const SWAPS: Record<string, string> = { "@": "a", "4": "a", "3": "e", "1": "i", "!": "i", "0": "o", $: "s", "5": "s", "7": "t", "+": "t", "8": "b" };
/** Pairs of letters that English is full of. A run made mostly of them is a word, or near enough to one. */
const PAIRS = new Set(
  "th he in er an re nd at on nt ha es st en ed to it ou ea hi is or ti as te et ng of al de se le sa si ar ve ra ld ur ro li ri io ic ne me ll co ta el ma ec no ch ce la ho us be ca ma om wa sh ow ly ot ee ss tt ut un ir ac pe pa po pl pr ai ay ad ag ab am ap da di do ev ey fi fo ga ge go gr ie ig il im ke ki ki lo lu mo mp mi mu na ni nn oa ob od og oi ok ol oo op os pi pp qu rd rk rm rn rr rs rt ry sc so sp su sw tr tu ty ub uc ue ug ui ul um up vi wh wi wo ye bi bl bo br bu cl cr cu ck ct dr du ef ei em ep ex fa fe fl fr fu gh gi gl gu gy hu ia id if iv iz ja je jo ju ka kn ks lt ls lk lf mb my ns oy ov pt sk sl sm sn ds dy ff gg hy lm ny nk nc rl rc rg rb rf rv rp rw ts tc tl tw yo ym zo ze za zz bb tb ph ew aw au av ax ak sb hd dw iv va gt ngs xt xp xc xa af yt ee aff".split(" "),
);
const log = Math.log10;

function wordly(s: string) {
  if (s.length < 5 || s.length > 10 || !/^[a-z]+$/.test(s) || !/[aeiouy]/.test(s) || /[^aeiouy]{5}/.test(s)) return false;
  let good = 0;
  for (let i = 1; i < s.length; i++) if (PAIRS.has(s.slice(i - 1, i + 1))) good++;
  return good / (s.length - 1) >= 0.86;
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
      const swaps = [...s].filter((c, k) => c !== t[k]).length;
      if (mine.includes(s) || mine.includes(t)) add(i, j, "own", 0.7 + caps, mine.includes(s) ? undefined : true);
      if (j - i < 3) continue;
      const rank = RANK.get(s) ?? RANK.get(t);
      if (rank) {
        const swapped = !RANK.has(s);
        add(i, j, rank <= COMMON.length && COMMON[rank - 1] === (swapped ? t : s) ? "common" : "word", log(rank + 1) + caps + (swapped ? 0.3 * swaps : 0), swapped || undefined);
      } else if (wordly(s)) add(i, j, "word", 4.5 + caps);
      else if (swaps && swaps <= 3 && wordly(t)) add(i, j, "word", 4.5 + caps + 0.3 * swaps, true);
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
