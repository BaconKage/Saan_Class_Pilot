import { CHAPTERS, type Book } from "./chapters";

export const BOARDS = [
  "CBSE (NCERT)", "ICSE", "Karnataka State Board", "Tamil Nadu State Board", "Maharashtra State Board",
  "Kerala State Board", "Telangana State Board", "Andhra Pradesh State Board", "West Bengal Board",
  "Uttar Pradesh Board", "Gujarat State Board", "IB / Cambridge",
];
export const CLASSES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
export const LANGUAGES = [
  "English", "Hindi", "Bilingual (English + Hindi)", "Kannada", "Tamil", "Telugu", "Malayalam", "Marathi", "Bengali", "Gujarati",
];

const LANGUAGE_SUBJECTS = ["Hindi", "Kannada", "Tamil", "Telugu", "Malayalam", "Marathi", "Bengali", "Gujarati", "Sanskrit"];

/** The subjects a class actually studies, so the list stays short. */
export function subjectsFor(grade: string): string[] {
  const g = Number(grade);
  if (g <= 2) return ["Mathematics", "English", "EVS", ...LANGUAGE_SUBJECTS];
  if (g <= 5) return ["Mathematics", "EVS", "English", "Computer Science", ...LANGUAGE_SUBJECTS];
  if (g <= 10) {
    return ["Science", "Mathematics", "Social Science", "History", "Geography", "Civics", "Economics", "Physics", "Chemistry", "Biology",
      "English", "Computer Science", ...LANGUAGE_SUBJECTS];
  }
  return ["Physics", "Chemistry", "Biology", "Mathematics", "Accountancy", "Business Studies", "Economics", "History", "Geography",
    "Political Science", "Computer Science", "English", ...LANGUAGE_SUBJECTS];
}

/** Class 10 Social Science is four books; teachers often pick History, Geography, Civics or Economics by name. */
const CLASS_10_SOCIAL: Record<string, RegExp> = {
  History: /Contemporary World/, Geography: /Contemporary India/, Civics: /Democratic Politics/, Economics: /Economic Development/,
};

/** NCERT chapters for a class and subject, or [] when there is no list (the teacher types the topic instead). */
export function chaptersFor(grade: string, subject: string): Book[] {
  const c = CHAPTERS[grade] ?? {};
  if (c[subject]) return c[subject];
  if (grade === "10" && CLASS_10_SOCIAL[subject]) return (c["Social Science"] ?? []).filter((b) => CLASS_10_SOCIAL[subject].test(b.book));
  if (Number(grade) >= 6 && Number(grade) <= 9 && ["History", "Geography", "Civics", "Economics"].includes(subject)) return c["Social Science"] ?? [];
  if (Number(grade) >= 6 && Number(grade) <= 10 && ["Physics", "Chemistry", "Biology"].includes(subject)) return c["Science"] ?? [];
  return [];
}

/** Other boards teach similar chapters in their own order, so the NCERT list is a guide there, not the syllabus. */
export const usesNcert = (board: string) => /CBSE|NCERT/i.test(board);
