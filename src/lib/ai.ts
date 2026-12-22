import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { HttpError } from "./http";
import type { MaterialPart } from "./material";
import { SLIDE_ICONS } from "./slide-icons";
import { DATA_DIAGRAMS, DIAGRAM_IDS, LIBRARY, diagramGuide } from "./diagrams";
import { SIM_IDS, SIMS } from "./sims";
import { wrapBareMathDeep } from "./math-text";
import { mixPaperMcq, mixQuiz } from "./options";
import { blueprint, LABEL_KEYS, paperTime, typeLabel, type Paper, type PaperQuestion } from "./paper";

export type Kind = "lesson" | "quiz" | "recap" | "paper";

export interface GenInput {
  kind: Kind;
  board: string;
  grade: string;
  subject: string;
  language: string;
  topic: string;
  book?: string; // the NCERT book the chapter was picked from
  notes?: string;
  count?: number; // slides, questions, or total marks for a paper
  source?: unknown; // an existing lesson to build a quiz/recap from
  material?: MaterialPart[]; // the teacher's own files or pasted text
}

export interface GenResult {
  content: any;
  model: string;
  inputTokens: number;
  outputTokens: number;
  testMode: boolean;
}

export const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";
const EFFORT = (process.env.CLAUDE_EFFORT || "low") as "low" | "medium" | "high" | "xhigh" | "max";

export function aiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

// ---------- JSON schemas (structured outputs guarantee the shape) ----------
const str = { type: "string" };
const strList = { type: "array", items: str };
function obj(properties: Record<string, unknown>) {
  return { type: "object", properties, required: Object.keys(properties), additionalProperties: false };
}

export const LAYOUTS = ["intro", "bullets", "diagram", "cycle", "steps", "compare", "formula", "fact", "example", "simulation", "activity", "summary"] as const;
const num = { type: "number" };
const numList = { type: "array", items: num };

const slideSchema = obj({
  layout: { type: "string", enum: LAYOUTS },
  icon: { type: "string", enum: SLIDE_ICONS },
  heading: str,
  subheading: str,
  points: strList,
  steps: { type: "array", items: obj({ title: str, detail: str }) },
  compare: obj({ left_title: str, right_title: str, rows: { type: "array", items: obj({ left: str, right: str }) } }),
  formula: obj({ latex: str, caption: str, terms: { type: "array", items: obj({ symbol: str, meaning: str }) } }),
  fact: obj({ value: str, label: str }),
  diagram: obj({
    name: { type: "string", enum: ["none", ...DIAGRAM_IDS] },
    labels: { type: "array", items: obj({ part: str, text: str }) },
    items: { type: "array", items: obj({ label: str, value: num, group: str }) },
    curves: { type: "array", items: obj({ expression: str, label: str }) },
    x_range: numList,
    y_range: numList,
    titles: strList,
  }),
  simulation: { type: "string", enum: ["none", ...SIM_IDS] },
  activity_minutes: { type: "integer" },
  ask_the_class: str,
  board_activity: str,
  visual_idea: str,
});

const termSchema = obj({ term: str, meaning: str });

const SCHEMAS: Record<Kind, Record<string, unknown>> = {
  lesson: obj({
    title: str,
    summary: str,
    learning_objectives: strList,
    slides: { type: "array", items: slideSchema },
    key_terms: { type: "array", items: termSchema },
    teacher_tips: strList,
  }),
  quiz: obj({
    title: str,
    questions: {
      type: "array",
      items: obj({ question: str, options: strList, answer_index: { type: "integer" }, explanation: str, concept: str }),
    },
  }),
  paper: obj({
    title: str,
    labels: obj(Object.fromEntries(LABEL_KEYS.map((k) => [k, k === "assertion_options" ? strList : str]))),
    instructions: strList,
    questions: {
      type: "array",
      items: obj({
        n: { type: "integer" }, passage: str, question: str, options: strList,
        parts: { type: "array", items: obj({ text: str, marks: { type: "integer" } }) },
        or_question: str, answer: str, marking: strList, or_answer: str,
      }),
    },
  }),
  recap: obj({
    title: str,
    summary: str,
    notes: strList,
    key_terms: { type: "array", items: termSchema },
    homework: strList,
    parent_message: str,
  }),
};

// ---------- Prompts ----------
const SYSTEM = `You write classroom material for teachers in Indian schools. The teacher shows it on a large interactive panel at the front of the class, so it must be readable from the back row and visually engaging.

Rules:
- Follow the named board's syllabus (CBSE/NCERT, ICSE, or the named state board) for the given class and subject. Match the depth and vocabulary of that class. Do not add content from higher classes.
- Use Indian examples, names, places, festivals, food, money (₹) and metric units where examples help.
- Be factually careful. If a fact is uncertain, leave it out rather than guess.
- Keep on-screen text short: each point is at most about 15 words.
- Mathematics and science notation: write every formula, equation, fraction, power, unit with exponent or symbol as LaTeX between single dollar signs, e.g. $\\frac{3}{4}$, $x^2 + 2x$, $9.8\\ \\text{m/s}^2$, $\\angle ABC = 90^\\circ$. Write chemical formulas and equations with mhchem inside dollar signs, e.g. $\\ce{H2O}$, $\\ce{6CO2 + 6H2O ->[sunlight] C6H12O6 + 6O2}$. Never use the dollar sign for money; use ₹.
- Language: write all student-facing text in the requested language. For "Bilingual (English + Hindi)", write each line in English followed by the Hindi in brackets. For Indian languages, use the native script and simple school-level words; keep standard scientific terms in English in brackets after the local word when that helps. LaTeX stays as LaTeX.
- Teacher-facing fields (board_activity, visual_idea, teacher_tips) may be in English unless the language is Hindi or another Indian language, in which case use that language.
- No content that is unsafe or unsuitable for children.`;

const GUIDE = diagramGuide();
const LESSON_LAYOUTS = `Choose the layout that best represents each slide's idea, and use at least 4 different layouts across the lesson:
- intro (first slide only): icon, heading (lesson title), subheading = a hook question or everyday Indian situation, points = 0-2 short lines.
- bullets: 2-4 points.
- diagram: a real picture or chart. Use it whenever one of these fits the topic; most Science, Geography and Maths lessons should have one or two. Set diagram.name and the fields below.
  Ready-made labelled pictures: diagram.labels = 4-9 of the listed parts that this class needs, each { part: the exact id listed, text: the label in the lesson's language, at most 5 words }. Never invent a part id.
  points = 1-3 short things for the teacher to explain while pointing at the picture (only the teacher sees them, so anything students must read goes on another slide).
${GUIDE.lib}
  Drawn from your data (labels stays []):
${GUIDE.data}
  In items, value is 0 and group is "" when they are not needed. Use only real, well-known figures in charts.
- simulation: an interactive simulation the class runs on the panel. Use at most one, only when it matches the topic exactly. simulation = its id, points = 2-4 short things to try and watch for. Available: ${SIM_IDS.map((id) => `${id} (${SIMS[id].about})`).join("; ")}.
- cycle: a repeating process (water cycle, life cycle, rock cycle, carbon cycle). steps = 3-6 stages, each title (1-3 words) and a detail of at most about 10 words.
- steps: a sequence or procedure (how a bill becomes law, method of an experiment, a reaction mechanism). steps = 2-5, each title (1-4 words) and a detail of at most about 14 words; put at most one short equation in a detail.
- compare: differences between two things (plant vs animal cell, mass vs weight). compare.left_title, compare.right_title, compare.rows = 3-5 rows of left/right. points = 0-1 extra line shown under the table.
- formula: a central formula or equation (Maths, Physics, Chemistry). formula.latex = the formula as raw LaTeX WITHOUT dollar signs (use \\ce{...} for chemical equations), formula.caption = what it means in one line, formula.terms = each symbol (LaTeX, no dollar signs) with its meaning. points = 0-2 lines on when to use it.
- fact: one striking number or fact. fact.value (short, e.g. "71%" or "3 lakh km/s"), fact.label, points = 1-2 lines.
- example: a worked example. subheading = the problem, steps = solution steps (title = short step name, detail = the working, with LaTeX), points = [the final answer in one line].
- activity: a hands-on or think-pair-share activity. points = 2-4 instructions, activity_minutes = 2-10.
- summary (last slide): points = 3-5 key takeaways.
Every slide also has: icon = the name from the allowed list that best fits the idea (for example flask for a chemistry experiment, sigma or calculator for algebra, landmark for civics, globe for geography); ask_the_class = one question to ask aloud; board_activity = something a student does at the panel or the class does together (1-2 minutes); visual_idea = what the teacher could draw or show.
Fields a layout does not use must be empty: "" for text, [] for lists, 0 for activity_minutes, "none" for diagram.name and simulation, and empty strings/lists inside compare, formula, fact and diagram.`;

function context(i: GenInput) {
  return `Board: ${i.board}\nClass: ${i.grade}\nSubject: ${i.subject}\nLanguage: ${i.language}\nTopic / chapter: ${i.topic || "(take it from the teacher's material)"}${
    i.book ? `\nThis is a chapter of the NCERT textbook "${i.book}" (2026-27). Follow that chapter's scope. Never quote page or exercise numbers.` : ""
  }${
    i.notes ? `\nTeacher's notes: ${i.notes}` : ""
  }`;
}

const MATERIAL_RULE = `\n\nThe teacher has attached their own material above (textbook pages, notes, slides or a worksheet). Build from it: follow its content, order, examples and figures; keep its facts and definitions; simplify the language for the class where needed. Do not add topics the material does not cover, apart from a short hook and summary. If something in the material is unreadable, skip it rather than guess.`;

function userPrompt(i: GenInput): string {
  const source = i.source ? `\n\nThe lesson that was taught (base your output on this):\n${JSON.stringify(i.source)}` : "";
  const material = i.material?.length ? MATERIAL_RULE : "";

  if (i.kind === "lesson") {
    const n = clamp(i.count ?? 6, 3, 14);
    return `${context(i)}${material}\n\nCreate an interactive lesson with exactly ${n} slides for one class period (about 35-40 minutes).\n${LESSON_LAYOUTS}\nAlso give: title, a one-sentence summary, 3-4 learning objectives, 4-8 key terms with simple meanings, and 2-4 practical teacher tips (common misconceptions, timing).`;
  }
  if (i.kind === "quiz") {
    const n = clamp(i.count ?? 5, 3, 15);
    return `${context(i)}${source}${material}\n\nCreate a quiz of exactly ${n} multiple-choice questions for students to answer on phones during class.
- Each question has exactly 4 short options; answer_index is 0-3 for the correct one. Never name an option by its letter or position.
- Mix recall and understanding; one or two questions should apply the idea to an everyday situation. For Maths and Science, include calculation questions with LaTeX.
- Options must be clearly right or wrong, with no "all of the above".
- explanation: one or two sentences on why the answer is right, shown after the class answers.
- concept: the one idea the question tests, in 2-5 words in the requested language (for example "Series circuits"). Questions on the same idea use exactly the same words; the teacher uses this to see what the class is weak in.`;
  }
  if (i.kind === "paper") {
    const bp = blueprint(i.grade, i.count ?? 40);
    const plan = bp.sections
      .map((s) => `${s.name}\n${s.slots.map((q) => `  Q${q.n}: ${typeLabel(q.type)}, ${q.marks} mark${q.marks > 1 ? "s" : ""}, ${q.competency ? "COMPETENCY" : "knowledge"}${q.choice ? ", with an OR choice" : ""}`).join("\n")}`)
      .join("\n");
    return `${context(i)}${source}${material}

Write a ${bp.marks}-mark question paper with its answer key. Fill exactly this plan, one entry per question, in this order, with n as numbered here:
${plan}

How to write each type:
- COMPETENCY questions make the student use the idea in a new, realistic situation (a home, a market, a farm, a news report, data in a table), read or judge information, or find a mistake. They cannot be answered from memory alone. Knowledge questions test definitions, facts and standard methods.
- Multiple choice: exactly 4 options, one clearly right, wrong options based on common mistakes. No "all of the above". Never name an option by its letter inside the question.
- Assertion and reason: question = "Assertion (A): …\\nReason (R): …", options = [] (the standard four are added for you), answer = the letter A, B, C or D, then a short reason. The four choices are: A both true and R explains A; B both true but R does not explain A; C only A true; D only R true.
- Case based: passage = a situation, source or data of 60-120 words; parts = 3-4 sub-questions whose marks add up to the question's marks.
- Long answer: parts if it has sub-parts, otherwise []. or_question = a different question on the same chapter of equal difficulty and marks, or_answer = its answer. Leave or_question and or_answer "" for questions without an OR choice.
- For all other fields a question does not use: "" or [].
- answer = the full correct answer (for multiple choice: the letter, then the option, e.g. "B. 6 N"). Work out every calculation carefully before writing the answer.
- marking = how marks are given, one line per mark or half mark, for questions of 2 marks or more.
- Before you finish, read each question back as a student would: natural wording, real everyday objects, one clear meaning, and every value needed to solve it.
- Do not number the questions, do not write marks inside the question text, and never refer to a figure or picture, because none is printed.
- Cover all the chapters named, in balance, from easy to hard within each section.
- labels = ${/^English$/i.test(i.language) ? `"" for every label and [] for assertion_options.` : `the printed headings of the paper in the requested language, as Indian school papers write them (time = "Time allowed", max_marks = "Maximum marks", or = "OR", mcq = "Multiple choice", case = "Case based" and so on; section = only the word "Section"). assertion_options = the four assertion and reason choices, in order.`}
- title = a neutral exam title such as "Periodic Test: Heat". instructions = 3-5 general instructions for students, not repeating marks or time.`;
  }
  return `${context(i)}${source}${material}\n\nCreate an end-of-class recap.
- summary: 2-3 sentences on what was covered.
- notes: 5-8 short notes students can copy into their notebooks (include key formulas in LaTeX).
- key_terms: 4-6 terms with simple meanings.
- homework: 2-4 small tasks that take about 20 minutes in total, doable at home without special materials.
- parent_message: a warm WhatsApp message (60-100 words) to parents saying what the class learned today and one simple way to help at home. Plain text only, no LaTeX. Write it in the requested language (for Bilingual, English then Hindi). Do not include student names.`;
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, Math.round(Number(n) || lo)));
}

/** Turn the teacher's files into content blocks Claude can read (PDFs and images natively). */
function materialBlocks(parts: MaterialPart[] = []): Anthropic.Beta.Messages.BetaContentBlockParam[] {
  return parts.map((p) => {
    if (p.type === "pdf") {
      return { type: "document", title: p.name, source: { type: "base64", media_type: "application/pdf", data: p.data } };
    }
    if (p.type === "image") {
      return { type: "image", source: { type: "base64", media_type: p.media_type, data: p.data } };
    }
    return { type: "document", title: p.name, source: { type: "text", media_type: "text/plain", data: p.text } };
  });
}

// ---------- Claude call ----------
let client: Anthropic | null = null;
function getClient() {
  if (!client) client = new Anthropic({ maxRetries: 2, timeout: 280_000 });
  return client;
}

export async function generate(input: GenInput): Promise<GenResult> {
  if (!aiConfigured()) return testModeContent(input);

  const anthropic = getClient();
  let message;
  try {
    const stream = anthropic.beta.messages.stream({
      model: MODEL,
      max_tokens: 64000,
      system: SYSTEM,
      messages: [
        { role: "user", content: [...materialBlocks(input.material), { type: "text", text: userPrompt(input) }] },
      ],
      output_config: { effort: EFFORT, format: { type: "json_schema", schema: SCHEMAS[input.kind] } },
      // If a safety classifier wrongly declines (e.g. a biology chapter), the API retries on a fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
    message = await stream.finalMessage();
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      throw new HttpError(500, "The AI key is not valid. Check ANTHROPIC_API_KEY in your Vercel settings.");
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new HttpError(429, "The AI service is busy. Please try again in a minute.");
    }
    if (err instanceof Anthropic.BadRequestError) {
      throw new HttpError(400, `The AI could not use this request or file: ${err.message}`);
    }
    if (err instanceof Anthropic.APIError) {
      throw new HttpError(502, `The AI service returned an error (${err.status}). Please try again.`);
    }
    throw err;
  }

  if (message.stop_reason === "refusal") {
    throw new HttpError(422, "The AI declined this topic. Try wording it as the chapter name from the textbook.");
  }
  if (message.stop_reason === "max_tokens") {
    throw new HttpError(502, "The AI response was cut off. Try fewer slides or questions.");
  }

  // After a fallback, unfinished JSON can come first, so read the LAST text block.
  const texts = message.content.filter((b) => b.type === "text") as { type: "text"; text: string }[];
  const raw = texts.at(-1)?.text;
  if (!raw) throw new HttpError(502, "The AI returned no content. Please try again.");

  let content: any;
  try {
    content = wrapBareMathDeep(JSON.parse(raw));
  } catch {
    throw new HttpError(502, "The AI returned content in an unexpected format. Please try again.");
  }

  return {
    content: input.kind === "paper" ? buildPaper(input, content) : tidy(input.kind, content),
    model: message.model,
    inputTokens: message.usage.input_tokens + (message.usage.cache_read_input_tokens ?? 0),
    outputTokens: message.usage.output_tokens,
    testMode: false,
  };
}

/** Defensive clean-up so the UI never breaks on an odd answer. */
function tidy(kind: Kind, c: any) {
  if (kind === "quiz") {
    c.questions = (c.questions ?? [])
      .map((qq: any) => ({ ...qq, options: (qq.options ?? []).slice(0, 4) }))
      .filter((qq: any) => qq.options.length >= 2 && qq.answer_index >= 0 && qq.answer_index < qq.options.length);
    c.questions = mixQuiz(c.questions);
  }
  if (kind === "lesson") {
    c.slides = (c.slides ?? []).map((s: any) => ({
      ...s,
      layout: (LAYOUTS as readonly string[]).includes(s.layout) ? s.layout : "bullets",
      points: (s.points ?? []).filter((p: string) => p && p.trim()),
      steps: (s.steps ?? []).filter((x: any) => x && (x.title || x.detail)),
    })).map(tidySlide);
  }
  return c;
}

/** Keep only diagram parts that exist, and turn a picture slide with nothing to show back into points. */
function tidySlide(s: any) {
  if (s.simulation === "none" || !SIMS[s.simulation]) s.simulation = "";
  const d = s.diagram;
  if (!d || d.name === "none") delete s.diagram;
  else if (LIBRARY[d.name]) s.diagram = { name: d.name, labels: (d.labels ?? []).filter((l: any) => LIBRARY[d.name].parts[l.part] && l.text?.trim()) };
  else if (!DATA_DIAGRAMS[d.name]) delete s.diagram;
  if ((s.layout === "diagram" && !s.diagram) || (s.layout === "simulation" && !s.simulation)) s.layout = "bullets";
  return s;
}

/** Put the AI's questions into the blueprint. Marks, type and competency come from the blueprint, never from the AI. */
function buildPaper(i: GenInput, c: any): Paper {
  const bp = blueprint(i.grade, i.count ?? 40);
  const byN = new Map<number, any>((c.questions ?? []).map((x: any) => [Number(x.n), x]));
  const sections = bp.sections.map((s) => ({
    name: s.name,
    questions: s.slots.flatMap((slot): PaperQuestion[] => {
      const a = byN.get(slot.n);
      if (!a?.question?.trim() && !a?.passage?.trim()) return [];
      const parts = (a.parts ?? []).filter((p: any) => p.text?.trim()).map((p: any) => ({ text: p.text, marks: Math.max(0, Number(p.marks) || 0) }));
      return [{
        ...slot,
        passage: a.passage ?? "", question: a.question ?? "",
        options: slot.type === "mcq" ? (a.options ?? []).slice(0, 4) : [],
        parts: parts.reduce((t: number, p: any) => t + p.marks, 0) === slot.marks ? parts : parts.map((p: any) => ({ ...p, marks: 0 })),
        or_question: slot.choice ? a.or_question ?? "" : "", or_answer: slot.choice ? a.or_answer ?? "" : "",
        answer: a.answer ?? "", marking: (a.marking ?? []).filter((m: string) => m?.trim()),
      }];
    }),
  })).filter((s) => s.questions.length).map((s) => ({ ...s, questions: mixPaperMcq(s.questions) }));
  if (!sections.length) throw new HttpError(502, "The AI returned an empty paper. Please try again.");
  return { title: c.title, labels: c.labels ?? {}, time_minutes: paperTime(bp.marks), instructions: (c.instructions ?? []).filter((x: string) => x?.trim()), sections };
}

// ---------- Test mode (no API key): a sample that shows every slide layout ----------
function testModeContent(i: GenInput): GenResult {
  const t = i.topic || i.material?.[0]?.name || "Your topic";
  // In test mode, show what was read from each file so uploads can be checked without the AI.
  const from = i.material?.length
    ? ` (built from: ${i.material
        .map((m) => (m.type === "text" ? `${m.name}: "${m.text.replace(/\s+/g, " ").slice(0, 60)}"` : m.name))
        .join(", ")})`
    : "";
  const empty = {
    subheading: "", points: [], steps: [],
    compare: { left_title: "", right_title: "", rows: [] },
    formula: { latex: "", caption: "", terms: [] },
    fact: { value: "", label: "" }, simulation: "",
    activity_minutes: 0, board_activity: "Invite one student to the panel to circle the key word.",
    visual_idea: "Draw a simple labelled diagram.", ask_the_class: `Where have you seen ${t} around you?`,
  };
  const all = [
    { ...empty, layout: "intro", icon: "sprout", heading: `${t} (sample)`, subheading: `TEST MODE${from}. Add ANTHROPIC_API_KEY for a real lesson.`, points: [`Class ${i.grade} · ${i.subject}`] },
    { ...empty, layout: "bullets", icon: "bulb", heading: "Key ideas", points: ["Sample point one with a fraction $\\frac{3}{4}$", "Sample point two with a power $x^2$", "Sample point three with water $\\ce{H2O}$"] },
    { ...empty, layout: "diagram", icon: "microscope", heading: "Look closely: a plant cell", points: ["The cell wall is the firm outer layer", "Chloroplasts make food using sunlight"], diagram: { name: "plant-cell", labels: [["cell-wall", "Cell wall"], ["cell-membrane", "Cell membrane"], ["nucleus", "Nucleus"], ["chloroplast", "Chloroplast"], ["vacuole", "Large vacuole"], ["mitochondrion", "Mitochondrion"]].map(([part, text]) => ({ part, text })) } },
    { ...empty, layout: "cycle", icon: "cycle", heading: "A cycle", steps: [{ title: "Evaporation", detail: "Water turns into vapour" }, { title: "Condensation", detail: "Vapour forms clouds" }, { title: "Precipitation", detail: "Rain falls" }, { title: "Collection", detail: "Water gathers in rivers" }] },
    { ...empty, layout: "formula", icon: "calculator", heading: "The formula", formula: { latex: "A = l \\times b", caption: "Area of a rectangle", terms: [{ symbol: "A", meaning: "area" }, { symbol: "l", meaning: "length" }, { symbol: "b", meaning: "breadth" }] }, points: ["Use it for any rectangular floor or field."] },
    { ...empty, layout: "compare", icon: "scale", heading: "Compare", compare: { left_title: "Plant cell", right_title: "Animal cell", rows: [{ left: "Has a cell wall", right: "No cell wall" }, { left: "Has chloroplasts", right: "No chloroplasts" }, { left: "Large vacuole", right: "Small vacuoles" }] }, points: ["Both have a nucleus, a membrane and mitochondria"] },
    { ...empty, layout: "example", icon: "pencil", heading: "Worked example", subheading: "A room is 5 m long and 4 m wide. Find its area.", steps: [{ title: "Write the formula", detail: "$A = l \\times b$" }, { title: "Substitute", detail: "$A = 5 \\times 4$" }, { title: "Calculate", detail: "$A = 20\\ \\text{m}^2$" }], points: ["Area $= 20\\ \\text{m}^2$"] },
    { ...empty, layout: "fact", icon: "globe", heading: "Did you know?", fact: { value: "71%", label: "of Earth's surface is covered by water" }, points: ["Only about 3% of it is fresh water."] },
    { ...empty, layout: "steps", icon: "flask", heading: "Steps of the experiment", steps: [{ title: "Take", detail: "Fill a glass with water" }, { title: "Heat", detail: "Warm it in the sun" }, { title: "Observe", detail: "See droplets on a cold lid" }] },
    { ...empty, layout: "diagram", icon: "chart", heading: "Read the graph", diagram: { name: "graph", curves: [{ expression: "x^2", label: "$y = x^2$" }], x_range: [-4, 4], y_range: [], titles: ["x", "y"], items: [{ label: "(2, 4)", value: 2, group: "4" }], labels: [] } },
    { ...empty, layout: "simulation", icon: "bolt", heading: "Try it: build a circuit", simulation: "circuit-construction-kit-dc", points: ["Light one bulb with one cell.", "Add a second bulb in series.", "Now connect the bulbs in parallel."] },
    { ...empty, layout: "activity", icon: "hand", heading: "Class activity", points: ["Work in pairs.", "List three places you see this at home.", "Share one with the class."], activity_minutes: 3 },
    { ...empty, layout: "summary", icon: "checklist", heading: "What we learned", points: ["Sample takeaway one", "Sample takeaway two", "Sample takeaway three"] },
  ];
  const n = clamp(i.count ?? 6, 3, 14);
  const slides = n >= all.length ? all : [...all.slice(0, n - 1), all[all.length - 1]];

  let content: any;
  if (i.kind === "lesson") {
    content = {
      title: `${t} (sample)`,
      summary: `TEST MODE${from}: placeholder content showing every slide layout.`,
      learning_objectives: [`Explain what ${t} means`, `Give an everyday example`, `Use the formula $A = l \\times b$`],
      slides,
      key_terms: [{ term: t, meaning: "Sample meaning" }, { term: "Area", meaning: "Space covered by a flat shape" }],
      teacher_tips: ["Sample tip: check for the common misconception early."],
    };
  } else if (i.kind === "quiz") {
    const qn = clamp(i.count ?? 5, 3, 15);
    content = {
      title: `Quiz: ${t} (sample)`,
      questions: Array.from({ length: qn }, (_, k) => ({
        question: k === 1 ? "What is $\\frac{1}{2} + \\frac{1}{4}$?" : `Sample question ${k + 1} about ${t}?`,
        options: k === 1 ? ["$\\frac{3}{4}$", "$\\frac{2}{6}$", "$\\frac{1}{8}$", "$1$"] : ["Option A", "Option B", "Option C", "Option D"],
        answer_index: k === 1 ? 0 : k % 4,
        explanation: "TEST MODE: placeholder explanation.",
        concept: k === 1 ? "Adding fractions" : k % 2 ? "Sample concept B" : "Sample concept A",
      })),
    };
  } else if (i.kind === "paper") {
    const questions = blueprint(i.grade, i.count ?? 40).sections.flatMap((s) => s.slots).map((q) => ({
      n: q.n,
      passage: q.type === "case" ? `Sample case: Meena measures how ${t} changes at home over five days and writes her readings in a table.` : "",
      question: q.type === "assertion" ? "Assertion (A): Ice floats on water.\nReason (R): Ice is less dense than water." : q.type === "case" ? "Read the case and answer:" : `Sample ${typeLabel(q.type).toLowerCase()} question on ${t}, with $\\frac{1}{2}mv^2$.`,
      options: q.type === "mcq" ? ["$\\frac{3}{4}$", "Option B", "Option C", "Option D"] : [],
      parts: q.type === "case" ? [{ text: "What does the first reading show?", marks: 1 }, { text: "Compare day 1 and day 5.", marks: 1 }, { text: "Suggest one improvement and give a reason.", marks: 2 }] : [],
      or_question: q.choice ? `Alternative sample question on ${t}.` : "", or_answer: q.choice ? "Sample answer to the alternative." : "",
      answer: q.type === "mcq" || q.type === "assertion" ? "A. Sample reason." : "Sample answer (test mode).",
      marking: q.marks > 1 ? Array.from({ length: q.marks }, (_, k) => `Point ${k + 1}: 1 mark`) : [],
    }));
    content = buildPaper(i, { title: `Test paper: ${t} (sample)`, instructions: ["All questions are compulsory.", "Write neatly and show your working."], questions });
  } else {
    content = {
      title: `Recap: ${t} (sample)`,
      summary: `TEST MODE${from}: placeholder recap. Add ANTHROPIC_API_KEY for real content.`,
      notes: [`Sample note 1 about ${t}`, "Area of a rectangle: $A = l \\times b$", "Water is $\\ce{H2O}$"],
      key_terms: [{ term: t, meaning: "Sample meaning" }],
      homework: ["Sample homework task 1", "Sample homework task 2"],
      parent_message: `Dear parents, today in Class ${i.grade} ${i.subject} we learned about ${t}. (Test mode sample message.)`,
    };
  }
  return { content, model: "test-mode", inputTokens: 0, outputTokens: 0, testMode: true };
}

// ---------- Cost estimate (USD per million tokens) ----------
const PRICES: Record<string, [number, number]> = {
  "claude-opus-5-5": [4, 20],
  "claude-sonnet-5-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
  "claude-opus-4-8": [5, 25],
};

export function estimateUsd(model: string, inTok: number, outTok: number) {
  const key = Object.keys(PRICES).find((k) => model?.startsWith(k));
  const [pi, po] = key ? PRICES[key] : PRICES["claude-opus-5-5"];
  return (inTok * pi + outTok * po) / 1_000_000;
}
