import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { HttpError } from "./http";

export type Kind = "lesson" | "quiz" | "recap";

export interface GenInput {
  kind: Kind;
  board: string;
  grade: string;
  subject: string;
  language: string;
  topic: string;
  notes?: string;
  count?: number; // slides or questions
  source?: unknown; // an existing lesson to build a quiz/recap from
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
const termSchema = {
  type: "object",
  properties: { term: { type: "string" }, meaning: { type: "string" } },
  required: ["term", "meaning"],
  additionalProperties: false,
};

const SCHEMAS: Record<Kind, Record<string, unknown>> = {
  lesson: {
    type: "object",
    properties: {
      title: { type: "string" },
      summary: { type: "string" },
      learning_objectives: { type: "array", items: { type: "string" } },
      slides: {
        type: "array",
        items: {
          type: "object",
          properties: {
            heading: { type: "string" },
            points: { type: "array", items: { type: "string" } },
            visual_idea: { type: "string" },
            board_activity: { type: "string" },
            ask_the_class: { type: "string" },
          },
          required: ["heading", "points", "visual_idea", "board_activity", "ask_the_class"],
          additionalProperties: false,
        },
      },
      key_terms: { type: "array", items: termSchema },
      teacher_tips: { type: "array", items: { type: "string" } },
    },
    required: ["title", "summary", "learning_objectives", "slides", "key_terms", "teacher_tips"],
    additionalProperties: false,
  },
  quiz: {
    type: "object",
    properties: {
      title: { type: "string" },
      questions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            question: { type: "string" },
            options: { type: "array", items: { type: "string" } },
            answer_index: { type: "integer" },
            explanation: { type: "string" },
          },
          required: ["question", "options", "answer_index", "explanation"],
          additionalProperties: false,
        },
      },
    },
    required: ["title", "questions"],
    additionalProperties: false,
  },
  recap: {
    type: "object",
    properties: {
      title: { type: "string" },
      summary: { type: "string" },
      notes: { type: "array", items: { type: "string" } },
      key_terms: { type: "array", items: termSchema },
      homework: { type: "array", items: { type: "string" } },
      parent_message: { type: "string" },
    },
    required: ["title", "summary", "notes", "key_terms", "homework", "parent_message"],
    additionalProperties: false,
  },
};

// ---------- Prompts ----------
const SYSTEM = `You write classroom material for teachers in Indian schools. The teacher will show it on a large interactive panel at the front of the class, so it must be readable from the back row.

Rules:
- Follow the named board's syllabus (CBSE/NCERT, ICSE, or the named state board) for the given class and subject. Match the depth and vocabulary of that class. Do not add content from higher classes.
- Use Indian examples, names, places, festivals, food, money (₹) and units (metric) where examples help.
- Be factually careful. If a fact is uncertain, leave it out rather than guess.
- Keep on-screen text short: slide points are at most about 15 words each.
- Language: write all student-facing text in the requested language. For "Bilingual (English + Hindi)", write each line in English followed by the Hindi in brackets. For Indian languages, use the native script and simple, school-level words; keep standard scientific terms in English in brackets after the local word when that helps.
- Teacher-facing fields (board_activity, visual_idea, teacher_tips) may be in English unless the language is Hindi or another Indian language, in which case use that language.
- No content that is unsafe or unsuitable for children.`;

function userPrompt(i: GenInput): string {
  const ctx = `Board: ${i.board}\nClass: ${i.grade}\nSubject: ${i.subject}\nLanguage: ${i.language}\nTopic / chapter: ${i.topic}${
    i.notes ? `\nTeacher's notes: ${i.notes}` : ""
  }`;
  const source = i.source ? `\n\nThe lesson that was taught (base your output on this):\n${JSON.stringify(i.source)}` : "";

  if (i.kind === "lesson") {
    const n = clamp(i.count ?? 6, 3, 12);
    return `${ctx}\n\nCreate an interactive lesson with exactly ${n} slides for this class period (about 35-40 minutes).
- Slide 1 hooks the class with a question or everyday Indian situation. The last slide sums up.
- Each slide: a short heading, 2-4 short points, a visual_idea (what to draw or show on the panel), a board_activity (something a student does at the panel or the class does together, 1-2 minutes), and ask_the_class (one question to ask aloud).
- Also give 3-4 learning objectives, 4-8 key terms with simple meanings, and 2-4 practical teacher tips (common misconceptions, timing).`;
  }
  if (i.kind === "quiz") {
    const n = clamp(i.count ?? 5, 3, 15);
    return `${ctx}${source}\n\nCreate a quiz of exactly ${n} multiple-choice questions for students to answer on phones during class.
- Each question has exactly 4 short options; answer_index is 0-3 for the correct one. Vary the position of the correct answer.
- Mix recall and understanding; one or two questions should apply the idea to an everyday situation.
- Options must be clearly right or wrong, with no "all of the above".
- explanation: one or two sentences on why the answer is right, shown after the class answers.`;
  }
  return `${ctx}${source}\n\nCreate an end-of-class recap.
- summary: 2-3 sentences on what was covered.
- notes: 5-8 short notes students can copy into their notebooks.
- key_terms: 4-6 terms with simple meanings.
- homework: 2-4 small tasks that take about 20 minutes in total, doable at home without special materials.
- parent_message: a warm WhatsApp message (60-100 words) to parents saying what the class learned today and one simple way to help at home. Write it in the requested language (for Bilingual, English then Hindi). Do not include student names.`;
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, Math.round(Number(n) || lo)));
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
      messages: [{ role: "user", content: userPrompt(input) }],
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
      throw new HttpError(400, `The AI request was rejected: ${err.message}`);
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
    content = JSON.parse(raw);
  } catch {
    throw new HttpError(502, "The AI returned content in an unexpected format. Please try again.");
  }

  return {
    content: tidy(input.kind, content),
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
  }
  return c;
}

// ---------- Test mode (no API key) ----------
function testModeContent(i: GenInput): GenResult {
  const t = i.topic;
  let content: any;
  if (i.kind === "lesson") {
    const n = clamp(i.count ?? 6, 3, 12);
    content = {
      title: `${t} (sample)`,
      summary: `TEST MODE: this is placeholder content. Add ANTHROPIC_API_KEY to generate a real ${i.subject} lesson on "${t}" for Class ${i.grade}.`,
      learning_objectives: [`Explain what ${t} means`, `Give an everyday example of ${t}`, `Answer questions about ${t}`],
      slides: Array.from({ length: n }, (_, k) => ({
        heading: k === 0 ? `What do you already know about ${t}?` : `${t}: part ${k}`,
        points: [`Sample point ${k + 1}.1 about ${t}`, `Sample point ${k + 1}.2`, `Sample point ${k + 1}.3`],
        visual_idea: `Draw a simple labelled diagram for part ${k + 1}.`,
        board_activity: `Invite one student to the panel to circle the key word.`,
        ask_the_class: `Where have you seen ${t} at home?`,
      })),
      key_terms: [
        { term: t, meaning: "Sample meaning" },
        { term: "Example term", meaning: "Sample meaning" },
      ],
      teacher_tips: ["Sample tip: check for the common misconception early."],
    };
  } else if (i.kind === "quiz") {
    const n = clamp(i.count ?? 5, 3, 15);
    content = {
      title: `Quiz: ${t} (sample)`,
      questions: Array.from({ length: n }, (_, k) => ({
        question: `Sample question ${k + 1} about ${t}?`,
        options: ["Option A", "Option B", "Option C", "Option D"],
        answer_index: k % 4,
        explanation: "TEST MODE: placeholder explanation.",
      })),
    };
  } else {
    content = {
      title: `Recap: ${t} (sample)`,
      summary: "TEST MODE: placeholder recap. Add ANTHROPIC_API_KEY for real content.",
      notes: [`Sample note 1 about ${t}`, "Sample note 2", "Sample note 3"],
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
