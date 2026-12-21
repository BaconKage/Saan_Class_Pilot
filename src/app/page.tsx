"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, BrandMark, useHostBrand, type Me } from "@/components/client";
import { Icon } from "@/components/icons";
import { SlideShowcase } from "@/components/showcase";

const FEATURES = [
  {
    icon: "lesson",
    title: "Slides that teach",
    body: "Cycles, timelines, comparisons and worked examples, with formulas and chemical equations set properly. Every slide fits the panel, whatever the content.",
  },
  {
    icon: "upload",
    title: "From your own material",
    body: "Photograph a textbook page or upload your notes, PDF or old PowerPoint. The lesson follows what you teach, not a generic syllabus.",
  },
  {
    icon: "quiz",
    title: "Live quiz on phones",
    body: "Students scan a code and answer with a nickname. The board shows the class's answers and the explanation, question by question.",
  },
  {
    icon: "recap",
    title: "Recap for parents",
    body: "Notebook notes, homework and a WhatsApp message for parents, in the language they read.",
  },
];

export default function Home() {
  const brand = useHostBrand();
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    api<Me>("/api/me")
      .then((m) => (m.user ? router.replace("/app") : setChecked(true)))
      .catch(() => setChecked(true));
  }, [router]);
  if (!checked) return null;
  const name = brand?.app_name ?? "ClassPilot";
  return (
    <div className="landing">
      <header className="topbar plain">
        <BrandMark brand={brand} />
        <div className="spacer" />
        <Link href="/play" className="btn ghost">Student? Join a quiz</Link>
        <Link href="/login" className="btn secondary">Sign in</Link>
      </header>

      <section className="hero2">
        <div className="hero-copy">
          <p className="eyebrow enter" style={{ "--i": 0 } as React.CSSProperties}>For interactive panels in Indian classrooms</p>
          <h1 className="enter" style={{ "--i": 1 } as React.CSSProperties}>
            A whole lesson on the board, <span className="accent-text">ready before the bell.</span>
          </h1>
          <p className="lede enter" style={{ "--i": 2 } as React.CSSProperties}>
            Pick the class and the chapter, or upload your own pages. {name} prepares the slides, a live quiz and the
            parent message, for CBSE, ICSE and state boards, in English, Hindi and regional languages.
          </p>
          <div className="hero-cta enter" style={{ "--i": 3 } as React.CSSProperties}>
            <Link href="/login" className="btn big">Teacher sign in<Icon name="arrow-right" size={18} className="nudge" /></Link>
            <Link href="/join" className="btn big secondary">Join with a school code</Link>
          </div>
        </div>
        <div className="hero-visual enter" style={{ "--i": 2 } as React.CSSProperties}>
          <SlideShowcase />
        </div>
      </section>

      <section className="features page">
        {FEATURES.map((f, k) => (
          <article key={f.title} className="feature enter" style={{ "--i": 4 + k } as React.CSSProperties}>
            <span className="feature-icon"><Icon name={f.icon} size={22} /></span>
            <h3>{f.title}</h3>
            <p>{f.body}</p>
          </article>
        ))}
      </section>

      <section className="page join-strip">
        <div>
          <h2>Students</h2>
          <p className="muted">Type the 6-digit code shown on the board. No account, no personal details.</p>
        </div>
        <Link href="/play" className="btn big secondary"><Icon name="qr" size={19} />Join a quiz</Link>
      </section>

      <footer className="page site-foot small muted">
        <span>{brand?.partner_name ? `${name} by ${brand.partner_name}` : name}</span>
        <span>Student nicknames and answers are deleted within 24 hours.</span>
      </footer>
    </div>
  );
}
