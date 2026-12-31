import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// O site publicado é estático (docs/ARCHITECTURE.md). Só no "pnpm dev" as
// chamadas a /api são repassadas ao Worker local, aberto com "pnpm dev:api".
export default function config(phase: string): NextConfig {
  const base: NextConfig = {
    turbopack: {
      rules: {
        "*.css": {
          loaders: ["@tailwindcss/turbopack"],
          as: "*.css",
        },
      },
    },
  };

  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      ...base,
      rewrites: async () => [
        { source: "/api/:path*", destination: "http://127.0.0.1:8787/api/:path*" },
      ],
    };
  }
  return { ...base, output: "export" };
}
