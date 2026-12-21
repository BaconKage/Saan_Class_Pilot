import "server-only";
import { HttpError, str } from "./http";

export function partnerFields(b: Record<string, unknown>) {
  const color = str(b.brand_color, "Brand colour", 7, false) || "#0f766e";
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) throw new HttpError(400, "Brand colour must look like #0f766e.");
  const logo = str(b.logo_url, "Logo URL", 500, false) || null;
  if (logo && !/^https:\/\//.test(logo)) throw new HttpError(400, "Logo URL must start with https://");
  const domain = (str(b.domain, "Domain", 120, false) || "").toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "") || null;
  return {
    name: str(b.name, "Partner name", 120),
    app_name: str(b.app_name, "App name", 60, false) || "ClassPilot",
    brand_color: color,
    logo_url: logo,
    domain,
  };
}
