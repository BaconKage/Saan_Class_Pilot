/** A small, safe calculator for graph expressions in x. It parses the text itself; nothing is ever evaluated as code. */
const FN: Record<string, (x: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, ln: Math.log, log: Math.log10,
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
};

export function compile(source: string): ((x: number) => number) | null {
  const s = source.replace(/^\s*(y|f\(x\))\s*=\s*/i, "").replace(/\*\*/g, "^").replace(/[−–]/g, "-").replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/π/g, "pi").replace(/\s+/g, "").toLowerCase();
  let i = 0;
  type F = (x: number) => number;
  const eat = (c: string) => (s[i] === c ? (i++, true) : false);
  function sum(): F {
    let a = product();
    for (;;) {
      if (eat("+")) { const l = a, r = product(); a = (x) => l(x) + r(x); }
      else if (eat("-")) { const l = a, r = product(); a = (x) => l(x) - r(x); }
      else return a;
    }
  }
  function product(): F {
    let a = unary();
    for (;;) {
      if (eat("*")) { const l = a, r = unary(); a = (x) => l(x) * r(x); }
      else if (eat("/")) { const l = a, r = unary(); a = (x) => l(x) / r(x); }
      else if (i < s.length && /[a-z(0-9]/.test(s[i])) { const l = a, r = power(); a = (x) => l(x) * r(x); } // 2x, 3(x+1)
      else return a;
    }
  }
  function unary(): F {
    if (eat("-")) { const r = unary(); return (x) => -r(x); }
    if (eat("+")) return unary();
    return power();
  }
  function power(): F {
    const a = atom();
    if (eat("^")) { const r = unary(); return (x) => Math.pow(a(x), r(x)); }
    return a;
  }
  function atom(): F {
    if (eat("(")) { const a = sum(); if (!eat(")")) throw new Error("bracket"); return a; }
    const num = /^\d+(\.\d+)?|^\.\d+/.exec(s.slice(i));
    if (num) { i += num[0].length; const v = Number(num[0]); return () => v; }
    const fn = /^(asin|acos|atan|sin|cos|tan|sqrt|abs|exp|ln|log)\(/.exec(s.slice(i));
    if (fn) { i += fn[0].length; const a = sum(); if (!eat(")")) throw new Error("bracket"); const f = FN[fn[1]]; return (x) => f(a(x)); }
    if (s.startsWith("pi", i)) { i += 2; return () => Math.PI; }
    if (eat("x")) return (x) => x;
    if (eat("e")) return () => Math.E;
    throw new Error("unexpected " + s[i]);
  }
  try {
    if (!s || s.length > 200) return null;
    const f = sum();
    return i === s.length ? f : null;
  } catch {
    return null;
  }
}

/** A round step (1, 2, 5 x 10^n) giving about `n` ticks over the span. */
export function niceStep(span: number, n: number) {
  const raw = span / n;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

export const fmtNum = (v: number) => String(Number(v.toFixed(6))).replace("-", "−");
