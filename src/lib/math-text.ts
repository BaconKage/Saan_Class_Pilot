/**
 * The AI is asked to write maths between dollar signs, but now and then it forgets them ("(ओम, \Omega)"),
 * and the class would see the code. This adds the missing dollar signs around commands we know.
 */
const ARG = String.raw`\{(?:[^{}$]|\{[^{}$]*\})*\}`;
const SYMBOLS =
  "alpha|beta|gamma|delta|epsilon|varepsilon|theta|lambda|mu|pi|rho|sigma|tau|phi|omega|eta|Delta|Omega|Sigma|Theta|Phi|Pi|Lambda|" +
  "times|div|pm|cdot|circ|degree|leq?|geq?|neq|approx|propto|infty|angle|triangle|parallel|perp|rightarrow|Rightarrow|equiv|sim|cong|therefore|because";
const BARE = new RegExp(
  String.raw`\^\{?\\circ\}?|\\d?frac${ARG}${ARG}|\\(?:sqrt|text|mathrm|ce|overline|vec|hat)${ARG}|\\(?:${SYMBOLS})(?![a-zA-Z])`,
  "g",
);

export function wrapBareMath(text: string): string {
  if (!text.includes("\\")) return text;
  return text
    .split(/(\$[^$\n]+?\$)/g)
    .map((part, i) => (i % 2 ? part : part.replace(BARE, (m) => "$" + m + "$")))
    .join("");
}

/** The same for everything in a lesson, quiz, paper or recap, except fields that hold raw LaTeX already. */
export function wrapBareMathDeep(v: any, key = ""): any {
  if (typeof v === "string") return key === "latex" || key === "symbol" ? v : wrapBareMath(v);
  if (Array.isArray(v)) return v.map((x) => wrapBareMathDeep(x, key));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, wrapBareMathDeep(x, k)]));
  return v;
}
