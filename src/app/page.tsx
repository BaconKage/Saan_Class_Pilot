"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, BrandMark, useHostBrand, type Me } from "@/components/client";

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
  return (
    <>
      <header className="topbar">
        <BrandMark brand={brand} />
      </header>
      <section className="hero">
        <h1>Turn every interactive panel into a teaching co-pilot</h1>
        <p>
          Pick a class, subject and chapter. {brand?.app_name ?? "ClassPilot"} writes the lesson, runs a live quiz on
          students&apos; phones, and prepares notes and a parent message, in English, Hindi and regional languages.
        </p>
      </section>
      <div className="choices page" style={{ paddingTop: 0 }}>
        <Link href="/login" className="choice">
          <h3>Teacher sign in →</h3>
          <p className="muted">Already have an account? Sign in on the panel or your laptop.</p>
        </Link>
        <Link href="/join" className="choice">
          <h3>New teacher? Join your school →</h3>
          <p className="muted">Use the school code from your principal or SAAN to create your account.</p>
        </Link>
        <Link href="/play" className="choice">
          <h3>Student: join a quiz →</h3>
          <p className="muted">Type the 6-digit code shown on the board. No account needed.</p>
        </Link>
      </div>
    </>
  );
}
