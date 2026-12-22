"use client";
import Link from "next/link";
import { LegalPage } from "@/components/legal";

export default function Terms() {
  return (
    <LegalPage title="Terms of use" updated="22 December 2026">
      {({ app, company }) => (
        <>
          <p className="lede">These terms apply when you use {app}. By signing in, you agree to them. If your school has a written agreement with {company}, that agreement comes first.</p>

          <h2>Who can use it</h2>
          <p>Accounts are for teachers and school staff who were given a school code or an account by their school or {company}. Keep your password to yourself. Students join quizzes without an account, under a teacher&apos;s supervision.</p>

          <h2>AI-made content</h2>
          <ul>
            <li>Lessons, quizzes, papers and recaps are written by AI and <b>can contain mistakes</b>. Read them, and check the answers and calculations, before you use them in class or in an exam.</li>
            <li>Question papers follow the published pattern as closely as we can. They are not issued or approved by CBSE, CISCE, NCERT or any state board.</li>
            <li>You decide what is taught and how students are marked. Do not use {app} alone to make a decision about a student.</li>
          </ul>

          <h2>Your content</h2>
          <p>You may use, change, print and share what you make for teaching at your school. Upload only material you are allowed to use. If you upload pages from a textbook, you are responsible for having the right to do so.</p>

          <h2>Fair use</h2>
          <p>Each school has a daily limit on AI generations. Do not try to get around it, share accounts, copy or resell the service, or use it for anything unlawful or harmful to children.</p>

          <h2>Simulations</h2>
          <p>Some slides open interactive simulations by PhET Interactive Simulations, University of Colorado Boulder, licensed under CC BY 4.0. {app} is not connected with or endorsed by the University of Colorado.</p>

          <h2>Availability</h2>
          <p>We work to keep the service running, but it can stop for maintenance or for reasons outside our control. Download what you need for an important class or exam beforehand. As far as the law allows, {company} is not liable for indirect loss from using the service.</p>

          <h2>Ending access</h2>
          <p>A school can stop using {app} at any time. We may pause an account that breaks these terms. When a school&apos;s account is deleted, its accounts and content are deleted too.</p>

          <h2>Law</h2>
          <p>These terms follow the laws of India. See also our <Link href="/privacy">privacy page</Link>.</p>
        </>
      )}
    </LegalPage>
  );
}
