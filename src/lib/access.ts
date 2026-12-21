import type { SessionUser } from "@/lib/auth";

/** Owner, a school colleague when shared, or SAAN admin. */
export function canSee(u: SessionUser, item: { user_id: number | null; school_id: number | null; shared: boolean }) {
  if (u.role === "saan_admin") return true;
  if (item.user_id === u.id) return true;
  return Boolean(item.shared && item.school_id && item.school_id === u.school_id);
}

export function canEdit(u: SessionUser, item: { user_id: number | null; school_id: number | null }) {
  if (u.role === "saan_admin") return true;
  if (item.user_id === u.id) return true;
  return u.role === "school_admin" && item.school_id === u.school_id;
}
