import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  globalIgnores([
    ".next/**",
    "next-env.d.ts",
    "out/**",
    ".wrangler/**",
    "worker/worker-configuration.d.ts",
    "collector/**",
    "playwright-report/**",
    "test-results/**",
    // Exemplos que acompanham as skills de terceiros.
    ".claude/skills/**",
  ]),
]);
