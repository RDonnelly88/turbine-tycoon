/**
 * Works out what's typed into an answer box, so "170 / 100 / 0.0293071" will
 * do as well as "58.01". A % inside a longer sum is a share, so "80 × 5%" is 4. Null for anything that isn't a sum.
 */
export function sum(text: string): number | null {
  const s = text
    .replaceAll(/[£,\s]|p$|m$/g, "")
    .replaceAll(/[×x]/g, "*")
    .replaceAll("÷", "/")
    .replaceAll("−", "-");
  let i = 0;
  let ok = s.length > 0;
  const alone = /^-?[\d.]+%$/.test(s);
  const number = (): number => {
    const found = /^\d*\.?\d+|^\d+\.?/.exec(s.slice(i));
    if (!found) {
      ok = false;
      return Number.NaN;
    }
    i += found[0].length;
    const n = Number(found[0]);
    if (s[i] !== "%") return n;
    i++;
    // "1.01 / 0.93 × 100%" is how people write a percentage, and so is "108.6%"
    return alone || n === 100 ? n : n / 100;
  };
  const atom = (): number => {
    if (s[i] === "-") {
      i++;
      return -atom();
    }
    if (s[i] === "√") {
      i++;
      return Math.sqrt(atom());
    }
    if (s[i] !== "(") return number();
    i++;
    const inside = addition();
    if (s[i] === ")") i++;
    else ok = false;
    return inside;
  };
  const product = (): number => {
    let a = atom();
    while (ok && (s[i] === "*" || s[i] === "/")) {
      const by = s[i++];
      const b = atom();
      a = by === "*" ? a * b : a / b;
    }
    return a;
  };
  const addition = (): number => {
    let a = product();
    while (ok && (s[i] === "+" || s[i] === "-")) {
      const by = s[i++];
      const b = product();
      a = by === "+" ? a + b : a - b;
    }
    return a;
  };
  const value = addition();
  return ok && i === s.length && Number.isFinite(value) ? value : null;
}
