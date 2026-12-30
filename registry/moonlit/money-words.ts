/*
 * Money in words, as on a cheque, and the note to count it out in.
 *
 * "One thousand two hundred and fifty pounds, forty pence." English words; the figures follow the locale.
 */

const SMALL = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "  twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const BIG = ["", "thousand", "million", "billion", "trillion"];
/** What the money is called: one, many, one of the small ones, many, and how the small ones are written. */
const CALLED: Record<string, [string, string, string, string, string]> = {
  GBP: ["pound", "pounds", "penny", "pence", "p"],
  USD: ["dollar", "dollars", "cent", "cents", "¢"],
  EUR: ["euro", "euros", "cent", "cents", "c"],
  AUD: ["dollar", "dollars", "cent", "cents", "c"],
  CAD: ["dollar", "dollars", "cent", "cents", "¢"],
  NZD: ["dollar", "dollars", "cent", "cents", "c"],
  CHF: ["franc", "francs", "centime", "centimes", "c"],
  INR: ["rupee", "rupees", "paisa", "paise", "p"],
  JPY: ["yen", "yen", "", "", ""],
  CNY: ["yuan", "yuan", "fen", "fen", "f"],
  KRW: ["won", "won", "", "", ""],
  SEK: ["krona", "kronor", "öre", "öre", "ö"],
  NOK: ["krone", "kroner", "øre", "øre", "ø"],
  DKK: ["krone", "kroner", "øre", "øre", "ø"],
  ZAR: ["rand", "rand", "cent", "cents", "c"],
  BRL: ["real", "reais", "centavo", "centavos", "c"],
  MXN: ["peso", "pesos", "centavo", "centavos", "c"],
  AED: ["dirham", "dirhams", "fils", "fils", "f"],
};
export const calledOf = (currency: string) => CALLED[currency] ?? ([currency, currency, "", "", ""] as const);

function under1000(n: number) {
  const words: string[] = [];
  if (n >= 100) words.push(`${SMALL[Math.floor(n / 100)]} hundred`);
  const rest = n % 100;
  if (rest) words.push(`${words.length ? "and " : ""}${rest < 20 ? SMALL[rest] : TENS[Math.floor(rest / 10)] + (rest % 10 ? `-${SMALL[rest % 10]}` : "")}`);
  return words.join(" ");
}
export function numberInWords(n: number): string {
  if (n === 0) return "zero";
  const parts: string[] = [];
  for (let i = BIG.length - 1; i >= 0; i--) {
    const here = Math.floor(n / 1000 ** i) % 1000;
    if (here) parts.push(`${!i && here < 100 && parts.length ? "and " : ""}${under1000(here)}${BIG[i] && ` ${BIG[i]}`}`);
  }
  return parts.join(" ");
}
export function moneyInWords(amount: number, currency: string, digits: number): string {
  const [one, many, small, smalls] = calledOf(currency);
  const units = Math.round(amount * 10 ** digits);
  const whole = Math.floor(units / 10 ** digits);
  const rest = units % 10 ** digits;
  const said = [whole || !rest ? `${numberInWords(whole)} ${whole === 1 ? one : many}` : "", rest ? (small ? `${numberInWords(rest)} ${rest === 1 ? small : smalls}` : `${rest}/${10 ** digits}`) : ""].filter(Boolean).join(", ");
  return said[0].toUpperCase() + said.slice(1);
}

/** The note to count an amount out in: a round one, so that a hundred at most are needed. */
export function noteFor(most: number, digits: number) {
  const least = 10 ** -digits;
  for (let ten = least; ten < 1e13; ten *= 10) for (const n of [1, 2, 5]) if (most / (n * ten) <= 100) return Number((n * ten).toPrecision(3));
  return 1e13;
}
