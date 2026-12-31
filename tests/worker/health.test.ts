// @vitest-environment node
import { mkdirSync } from "node:fs";

import { afterAll, beforeAll, expect, it } from "vitest";
import { createTestHarness } from "wrangler";

// O Worker exige a pasta do site, que só existe depois do build.
mkdirSync("out", { recursive: true });
const server = createTestHarness({ workers: [{ configPath: "./wrangler.jsonc" }] });
beforeAll(async () => void (await server.listen()), 60_000);
afterAll(() => server.close());

it("responde e recusa rota desconhecida", async () => {
  expect((await server.fetch("/api/health")).status).toBe(200);
  expect((await server.fetch("/api/nada")).status).toBe(404);
});
