import type { DiagramData } from "./diagrams";
import { slideWords } from "./slide-words";

/* The slide model, used on screen and on the server. */
export interface Slide {
  layout: string;
  icon?: string;
  heading: string;
  subheading?: string;
  points?: string[];
  steps?: { title: string; detail: string }[];
  compare?: { left_title: string; right_title: string; rows: { left: string; right: string }[] };
  formula?: { latex: string; caption: string; terms: { symbol: string; meaning: string }[] };
  fact?: { value: string; label: string };
  diagram?: DiagramData;
  simulation?: string;
  activity_minutes?: number;
  ask_the_class?: string;
  board_activity?: string;
  visual_idea?: string;
  terms?: { term: string; meaning: string }[]; // the synthesized "words to remember" slide
}

/** Turn a stored lesson (new or older format) into the slides to present. */
export function lessonSlides(c: any, language?: string): Slide[] {
  const raw: Slide[] = (c?.slides ?? []).map((s: any) => ({ ...s, layout: s.layout || "bullets" }));
  const slides = [...raw];
  if (!raw[0] || raw[0].layout !== "intro") {
    slides.unshift({ layout: "intro", icon: "book", heading: c?.title ?? "Lesson", subheading: c?.summary ?? "", points: c?.learning_objectives ?? [] });
  }
  if (c?.key_terms?.length) slides.push({ layout: "terms", icon: "key", heading: slideWords(language).terms, terms: c.key_terms });
  return slides;
}
