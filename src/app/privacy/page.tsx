"use client";
import { LegalPage } from "@/components/legal";

export default function Privacy() {
  return (
    <LegalPage title="Privacy" updated="22 December 2026">
      {({ app, company }) => (
        <>
          <p className="lede">{app} is made for teachers. Students do not have accounts, and we keep as little about them as a class quiz needs.</p>

          <h2>Students</h2>
          <ul>
            <li>To join a live quiz, a student types the code on the board and a <b>nickname</b>. We do not ask for a name, phone number, email, photo or roll number. Teachers should ask students not to use their full name.</li>
            <li>The nickname, the answers and the score are shown on the class board during the quiz. They are <b>deleted automatically within 24 hours</b>.</li>
            <li>After a quiz we keep only class totals, such as “18 of 30 answers were right” for a question. These totals cannot be traced to a student.</li>
            <li>We do not track students, show them advertising, or build a profile of any child.</li>
          </ul>

          <h2>Teachers and school staff</h2>
          <ul>
            <li>We keep your name, email address, school, role and an encrypted (hashed) form of your password, so that you can sign in.</li>
            <li>We keep the lessons, quizzes, papers and recaps you make until you delete them or your school closes its account.</li>
            <li>We record when something is generated, its type, class and subject, and how much AI it used. Your principal can see how many items each teacher made. They cannot see your private items unless you share them.</li>
            <li>If you report a mistake, we keep the report with your name, your note and a copy of the slide, question or recap you reported, even if you later delete the item. {company} reads it to improve the service, and so does the partner that set up your school&apos;s account, if there is one. It is deleted when your school&apos;s account is deleted.</li>
            <li>We use one sign-in cookie. There are no advertising or tracking cookies.</li>
          </ul>

          <h2>Material you upload</h2>
          <p>When you upload a textbook page, notes or a presentation, the file is used once to prepare your lesson. We do not store the file. We keep its name with the lesson. Please do not upload anything that contains students&apos; names, marks or photos.</p>

          <h2>Who helps us run the service</h2>
          <ul>
            <li><b>Anthropic</b> (Claude) writes the content. It receives the class, subject, topic, your notes and any file you upload. It does not receive student nicknames or answers.</li>
            <li><b>Vercel</b> hosts the website and <b>Neon</b> hosts the database.</li>
            <li><b>Resend</b> sends password emails, where your school has this switched on.</li>
            <li>Simulations on slides load from the <b>University of Colorado Boulder</b> when a teacher opens one.</li>
          </ul>
          <p>These companies may process data outside India. We do not sell data to anyone.</p>

          <h2>Your rights</h2>
          <p>You can ask to see, correct or delete your information, or withdraw your consent. Start with your principal, who can remove your account at once. You can also contact {company}, who set up your school&apos;s account. If we do not settle your complaint, you can take it to the Data Protection Board of India.</p>

          <h2>Changes</h2>
          <p>If we change how we use information, we will update this page and tell schools before the change applies.</p>
        </>
      )}
    </LegalPage>
  );
}
