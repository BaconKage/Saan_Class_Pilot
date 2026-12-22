/**
 * Subject icons the AI may choose for a slide. Each name has a hand-drawn SVG in
 * src/components/icons.tsx. Shared by the server (schema) and the client (rendering).
 */
export const SLIDE_ICONS = [
  "atom", "flask", "microscope", "dna", "leaf", "sprout", "tree", "drop", "cloud", "sun", "wave", "flame",
  "thermometer", "bolt", "magnet", "gear", "planet", "globe", "map", "compass", "mountain", "landmark", "scroll",
  "flag", "people", "heart", "eye", "coin", "chart", "percent", "calculator", "sigma", "triangle", "ruler",
  "book", "pencil", "language", "music", "palette", "bulb", "question", "cycle", "steps", "layers", "scale",
  "clock", "target", "star", "hand", "checklist", "key", "pin",
] as const;

export type SlideIcon = (typeof SLIDE_ICONS)[number];

/** Older lessons stored an emoji. Map the common ones to a drawn icon. */
const EMOJI: Record<string, SlideIcon> = {
  "🌱": "sprout", "🌿": "leaf", "🍃": "leaf", "🌾": "sprout", "🌳": "tree", "🌲": "tree", "💧": "drop", "🌧": "cloud",
  "☁": "cloud", "⛅": "cloud", "☀": "sun", "🌞": "sun", "🌍": "globe", "🌎": "globe", "🌏": "globe", "🔄": "cycle",
  "♻": "cycle", "🔁": "cycle", "⚖": "scale", "🧪": "flask", "⚗": "flask", "🔬": "microscope", "🧬": "dna", "⚛": "atom",
  "🧮": "calculator", "➗": "calculator", "➕": "calculator", "📐": "triangle", "📏": "ruler", "📊": "chart", "📈": "chart",
  "📉": "chart", "💰": "coin", "💵": "coin", "🪙": "coin", "🏛": "landmark", "📜": "scroll", "🗺": "map", "🧭": "compass",
  "👥": "people", "👨‍👩‍👧": "people", "🧑‍🤝‍🧑": "people", "📚": "book", "📖": "book", "📘": "book", "📗": "book", "✏": "pencil",
  "📝": "pencil", "🖊": "pencil", "💡": "bulb", "❓": "question", "🤔": "question", "🪜": "steps", "🔢": "sigma",
  "📌": "pin", "📍": "pin", "✅": "checklist", "☑": "checklist", "🎯": "target", "⭐": "star", "🌟": "star", "🪐": "planet",
  "🔭": "planet", "🚀": "planet", "🌊": "wave", "🎵": "music", "🎶": "music", "🎨": "palette", "🔤": "language",
  "🗣": "language", "🙋": "hand", "✋": "hand", "🔥": "flame", "⚡": "bolt", "🧲": "magnet", "⚙": "gear", "❤": "heart",
  "🫀": "heart", "🌡": "thermometer", "👁": "eye", "⏰": "clock", "🕒": "clock", "⏳": "clock", "🏔": "mountain",
  "⛰": "mountain", "🔑": "key", "🏳": "flag", "🚩": "flag", "🇮🇳": "flag", "🧱": "layers", "🖥": "book",
};

const BY_LAYOUT: Record<string, SlideIcon> = {
  intro: "book", bullets: "bulb", cycle: "cycle", steps: "steps", compare: "scale", formula: "sigma", fact: "star",
  example: "pencil", activity: "hand", summary: "checklist", terms: "key",
  diagram: "eye", simulation: "gear",
};

export function resolveSlideIcon(icon: string | undefined, layout: string): SlideIcon {
  const v = (icon ?? "").trim();
  if ((SLIDE_ICONS as readonly string[]).includes(v)) return v as SlideIcon;
  const base = v.replace(/[\uFE0E\uFE0F]/g, "");
  return EMOJI[base] ?? EMOJI[[...base][0] ?? ""] ?? BY_LAYOUT[layout] ?? "bulb";
}
