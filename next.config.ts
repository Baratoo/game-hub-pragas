import { execFileSync } from "node:child_process";

import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

import { version } from "./package.json";

/**
 * O último número é a quantidade de commits: sobe a cada integração na main, sem ninguém lembrar
 * de aumentar nem criar conflito. Os dois primeiros vêm do package.json.
 */
function siteVersion() {
  const [major, minor] = version.split(".");
  try {
    const commits = execFileSync("git", ["rev-list", "--count", "HEAD"], { encoding: "utf8" });
    return `${major}.${minor}.${commits.trim()}`;
  } catch {
    return version;
  }
}

// O site publicado é estático (docs/ARCHITECTURE.md). Só no "pnpm dev" as
// chamadas a /api são repassadas ao Worker local, aberto com "pnpm dev:api".
export default function config(phase: string): NextConfig {
  const base: NextConfig = {
    env: { NEXT_PUBLIC_SITE_VERSION: siteVersion() },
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
