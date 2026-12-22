"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark, useHostBrand, type Brand } from "./client";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: (b: { app: string; company: string }) => ReactNode }) {
  const brand = useHostBrand() as Brand | null;
  const app = brand?.app_name ?? "SAAN ClassPilot";
  return (
    <div className="landing">
      <header className="topbar plain"><BrandMark brand={brand} /><div className="spacer" /><Link href="/login" className="btn secondary">Sign in</Link></header>
      <main className="page legal">
        <h1 className="display">{title}</h1>
        <p className="muted">Last updated: {updated}</p>
        {children({ app, company: "SAAN" })}
      </main>
      <LegalFooter brand={brand} />
    </div>
  );
}

export function LegalFooter({ brand }: { brand?: Brand | null }) {
  const name = brand?.app_name ?? "SAAN ClassPilot";
  return (
    <footer className="page site-foot small muted">
      <span>{brand?.partner_name ? `${name} by ${brand.partner_name}` : name}</span>
      <span className="row"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></span>
    </footer>
  );
}
