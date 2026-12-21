import type { Metadata, Viewport } from "next";
import { Poppins, Noto_Sans } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import "./slides.css";

// Headings: Poppins (Latin + Devanagari). Body: Noto Sans. Other Indian scripts fall back to system Noto fonts.
const head = Poppins({ subsets: ["latin", "devanagari"], weight: ["500", "600", "700", "800"], variable: "--font-head", display: "swap" });
const bodyFont = Noto_Sans({ subsets: ["latin", "devanagari"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "SAAN ClassPilot",
  description: "AI teaching co-pilot for interactive panels: lessons, live quizzes and class recaps in minutes.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${head.variable} ${bodyFont.variable}`}>
      <body>{children}</body>
    </html>
  );
}
