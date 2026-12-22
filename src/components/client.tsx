"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Icon, LogoMark } from "./icons";

export interface Brand {
  app_name: string;
  partner_name: string;
  brand_color: string;
  logo_url: string | null;
}

export interface Me {
  user: { id: number; role: string; name: string; email: string; school_id: number | null } | null;
  brand?: Brand;
  school?: { id: number; name: string; board: string | null; pilot_ends: string | null; status: string; blocked: string | null } | null;
  ai?: { configured: boolean; model: string };
}

export async function api<T = any>(url: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(url, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    headers: opts.body ? { "Content-Type": "application/json" } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: "no-store",
  });
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    /* empty */
  }
  if (!res.ok) {
    const msg =
      data?.error ||
      (res.status === 504
        ? "This took too long. Please try again, or ask for fewer slides."
        : `Request failed (${res.status}).`);
    const err = new Error(msg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export function applyBrand(b?: Brand | null) {
  if (!b || typeof document === "undefined") return;
  document.documentElement.style.setProperty("--brand", b.brand_color);
  document.title = b.app_name;
}

/** Loads the signed-in user. Redirects to /login when required and signed out. */
export function useMe(required = true) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const reload = useCallback(async () => {
    const m = await api<Me>("/api/me");
    if (!m.user && required) {
      router.replace("/login");
      return;
    }
    applyBrand(m.brand);
    setMe(m);
  }, [required, router]);
  useEffect(() => {
    reload().catch(() => setMe({ user: null }));
  }, [reload]);
  return { me, reload };
}

/** Branding for signed-out pages (login, join, student), based on the web address. */
export function useHostBrand() {
  const [brand, setBrand] = useState<Brand | null>(null);
  useEffect(() => {
    api<Brand>("/api/brand")
      .then((b) => {
        applyBrand(b);
        setBrand(b);
      })
      .catch(() => {});
  }, []);
  return brand;
}

export function BrandMark({ brand }: { brand?: Brand | null }) {
  const name = brand?.app_name ?? "ClassPilot";
  return (
    <Link href="/" className="brandmark" aria-label={`${name} home`}>
      {brand?.logo_url ? <img src={brand.logo_url} alt="" /> : <LogoMark size={30} className="logo" />}
      <span>{name}</span>
    </Link>
  );
}

export function Shell({ me, children }: { me: Me | null; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const role = me?.user?.role;
  const isAdmin = role === "saan_admin" || role === "partner_admin" || role === "school_admin";
  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }
  return (
    <>
      <header className="topbar noprint">
        <BrandMark brand={me?.brand} />
        <nav>
          <Link href="/app" className={path === "/app" ? "active" : ""}><Icon name="plus" size={16} />Create</Link>
          <Link href="/app/library" className={path?.startsWith("/app/library") || path?.startsWith("/app/item") ? "active" : ""}><Icon name="library" size={16} />Library</Link>
          <Link href="/app/progress" className={path?.startsWith("/app/progress") || path?.startsWith("/app/report") ? "active" : ""}><Icon name="progress" size={16} />Progress</Link>
          {isAdmin && (
            <Link href="/admin" className={path?.startsWith("/admin") ? "active" : ""}>
              <Icon name={role === "school_admin" ? "school" : "settings"} size={16} />
              {role === "school_admin" ? "My school" : "Admin"}
            </Link>
          )}
        </nav>
        <div className="spacer" />
        {me?.user && (
          <div className="account">
            <Link href="/account" className="account-link" title="My account">
              <span className="avatar">{initials(me.user.name)}</span>
              <span className="account-text">
                <span className="account-name">{me.user.name}</span>
                {me.school && <span className="account-school">{me.school.name}</span>}
              </span>
            </Link>
            <button className="icon-btn" onClick={logout} title="Sign out" aria-label="Sign out"><Icon name="logout" size={18} /></button>
          </div>
        )}
      </header>
      {me?.ai && !me.ai.configured && (
        <div className="banner info">
          <Icon name="info" size={16} />
          <span>Test mode: no AI key is set, so generated content is placeholder text. Add <code>ANTHROPIC_API_KEY</code> to switch on real AI.</span>
        </div>
      )}
      {me?.school?.blocked && (
        <div className="banner bad"><Icon name="alert" size={16} /><span>{me.school.blocked}</span></div>
      )}
      {children}
    </>
  );
}

export function Loading() {
  return (
    <div className="page-loading" aria-label="Loading">
      <LogoMark size={36} className="logo pulse" />
    </div>
  );
}

export function initials(name: string) {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

/** Signed-out pages: the form on one side, a live slide on the other. */
export function AuthFrame({ brand, children, aside }: { brand?: Brand | null; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="auth">
      <div className="auth-main">
        <header className="auth-top"><BrandMark brand={brand} /></header>
        <div className="auth-form">{children}</div>
        <footer className="auth-foot small muted">{brand?.partner_name ? `Provided by ${brand.partner_name}` : "Made in India for Indian classrooms"} · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></footer>
      </div>
      {aside && <aside className="auth-aside">{aside}</aside>}
    </div>
  );
}

export const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function fmtDate(s: string | null | undefined) {
  if (!s) return "";
  return new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
export function fmtDateTime(s: string | null | undefined) {
  if (!s) return "";
  return new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}
