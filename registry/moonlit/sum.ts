/*
 * Works out a sum typed into a number field: “12*40”, “(3+4)×2”, “1.5k”, “200+10%”.
 *
 * A percentage after a plus or a minus is of what comes before it, the way it is said: 200+10% is 220.
 * Anywhere else it is a hundredth: 10%*50 is 5. Nothing is ever run as code.
 */

/** The answer, or undefined while the sum is unfinished or makes no sense. */
export function workOut(text: string): number | undefined {
  const t = text
    .replace(/[×xX·∙]/g, "*")
    .replace(/[÷:]/g, "/")
    .replace(/[−–—]/g, "-")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replace(/[\s£$€¥₹=]/g, "");
  if (!t) return undefined;
  let i = 0;
  let wrong = false;
  type Part = { n: number; percent: boolean };

  const number = (): Part => {
    const m = /^(\d+\.?\d*|\.\d+)([km]?)/i.exec(t.slice(i));
    if (!m) {
      wrong = true;
      return { n: 0, percent: false };
    }
    i += m[0].length;
    return { n: Number(m[1]) * (m[2].toLowerCase() === "k" ? 1e3 : m[2] ? 1e6 : 1), percent: false };
  };
  const single = (): Part => {
    let p: Part;
    if (t[i] === "-" || t[i] === "+") {
      const sign = t[i++] === "-" ? -1 : 1;
      p = single();
      return { ...p, n: p.n * sign };
    }
    if (t[i] === "(") {
      i++;
      p = { n: whole(), percent: false };
      if (t[i] === ")") i++;
      // a bracket left open at the end is closed for you
      else if (i < t.length) wrong = true;
    } else p = number();
    while (t[i] === "%") {
      i++;
      p = { n: p.n / 100, percent: true };
    }
    return p;
  };
  const product = (): Part => {
    let a = single();
    while (t[i] === "*" || t[i] === "/") {
      const times = t[i++] === "*";
      const b = single();
      a = { n: times ? a.n * b.n : a.n / b.n, percent: false };
    }
    return a;
  };
  function whole(): number {
    let sum = product().n;
    while (t[i] === "+" || t[i] === "-") {
      const sign = t[i++] === "+" ? 1 : -1;
      const b = product();
      sum += sign * (b.percent ? sum * b.n : b.n);
    }
    return sum;
  }

  const answer = whole();
  if (wrong || i < t.length || !Number.isFinite(answer)) return undefined;
  // 0.1 + 0.2 is 0.3 to anyone who is not a computer
  return Number(answer.toPrecision(12));
}

/** What a key means as part of a sum, or undefined if it is only a digit or a move. */
export const isSumKey = (key: string) => /^[*/+×÷x%(−-]$/i.test(key);
