import type { Metadata, Viewport } from "next";
import {
  Geist, Geist_Mono, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Gujarati, Noto_Sans_Kannada, Noto_Sans_Malayalam,
  Noto_Sans_Tamil, Noto_Sans_Telugu,
} from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import "./slides.css";
import "./paper.css";
import { UiHost } from "@/components/ui";

// Interface and slides: Geist. Indian scripts: Noto Sans, served by this site, because many panels have no fonts for them.
// Browsers download a script's file only when a page shows that script.
const ui = Geist({ subsets: ["latin"], variable: "--font-ui", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "500", "600", "700"], variable: "--font-deva", display: "swap" });
const knda = Noto_Sans_Kannada({ subsets: ["kannada"], weight: "variable", variable: "--font-knda", display: "swap", preload: false });
const taml = Noto_Sans_Tamil({ subsets: ["tamil"], weight: "variable", variable: "--font-taml", display: "swap", preload: false });
const telu = Noto_Sans_Telugu({ subsets: ["telugu"], weight: "variable", variable: "--font-telu", display: "swap", preload: false });
const mlym = Noto_Sans_Malayalam({ subsets: ["malayalam"], weight: "variable", variable: "--font-mlym", display: "swap", preload: false });
const beng = Noto_Sans_Bengali({ subsets: ["bengali"], weight: "variable", variable: "--font-beng", display: "swap", preload: false });
const gujr = Noto_Sans_Gujarati({ subsets: ["gujarati"], weight: "variable", variable: "--font-gujr", display: "swap", preload: false });
const FONTS = [ui, mono, deva, knda, taml, telu, mlym, beng, gujr].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: "SAAN ClassPilot",
  description: "Lesson slides, live quizzes and class recaps for interactive panels, in minutes.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f6f5f1" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={FONTS}>
      <body>{children}<UiHost /></body>
    </html>
  );
}
