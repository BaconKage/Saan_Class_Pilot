import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite (local-only database) ships WebAssembly; keep it out of the bundle.
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
};

export default nextConfig;
