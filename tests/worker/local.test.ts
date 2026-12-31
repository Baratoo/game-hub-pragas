// @vitest-environment node
import { createHash } from "node:crypto";

import { afterAll, beforeAll, expect, it } from "vitest";

import { ANA, type Api, BIA, startApi } from "./server";

let api: Api;
beforeAll(async () => {
  api = await startApi();
}, 60_000);
afterAll(() => api?.close());

const AT = 1_790_000_000;
const PC = "a".repeat(32);

async function connect(steamId: string, name = "Meu PC") {
  const { session } = await api.login(steamId);
  const challenge = createHash("sha256").update("segredo").digest("base64url");
  const approved = await api.site(session, "/api/pairing", "POST", { challenge, deviceName: name });
  const { code } = await approved.json();
  const paired = await api.post("/api/pairing/token", { code, verifier: "segredo" });
  const { token } = await paired.json();
  const send = (part: string, items: unknown[], change: Record<string, unknown> = {}) =>
    api.post(
      "/api/sync/local",
      { steamId, computer: PC, part, appId: null, items, ...change },
      token,
    );
  const read = async () => (await api.site(session, "/api/local")).json();
  const game = async (appId: number) =>
    (await read()).games.find((item: { appId: number }) => item.appId === appId);
  return { session, token, send, read, game };
}

const installed = (appId: number, change = {}) => ({
  appId,
  name: `Jogo ${appId}`,
  sizeBytes: 5_000_000_000,
  updatedAt: AT,
  license: "own",
  ...change,
});
const mod = (itemId: string, subscribed = true) => ({ itemId, updatedAt: AT, subscribed });

it("exige o computador conectado e a pessoa autenticada", async () => {
  expect((await api.post("/api/sync/local", {})).status).toBe(401);
  expect((await api.call("/api/local")).status).toBe(401);
});

it("separa cada origem, sem somar, e isola cada pessoa", async () => {
  const ana = await connect(ANA);
  const bia = await connect(BIA);
  await ana.send("installed", [installed(10), installed(11, { license: "family" })]);
  await ana.send("totals", [{ appId: 10, minutes: 600, lastPlayedAt: AT }]);
  await ana.send("family", [{ appId: 11, firstUsedAt: AT - 90, lastUsedAt: AT }]);
  await ana.send("workshop", [mod("5"), mod("6", false)], { appId: 10 });
  const sessions = [
    { appId: 10, name: null, startedAt: AT, endedAt: AT + 3600, source: "live", endApprox: false },
  ];
  await api.post("/api/sync/sessions", { steamId: ANA, sessions }, ana.token);

  expect(await ana.game(10)).toMatchObject({
    name: "Jogo 10",
    steamLocal: { minutes: 600, lastPlayedAt: AT },
    collector: { sessions: 1, seconds: 3600, lastPlayedAt: AT + 3600 },
    family: null,
    installed: [{ computer: "Meu PC", sizeBytes: 5_000_000_000, license: "own" }],
    workshop: { items: 2, subscribed: 1 },
  });
  expect(await ana.game(11)).toMatchObject({
    steamLocal: null,
    collector: null,
    family: { firstUsedAt: AT - 90, lastUsedAt: AT },
  });
  expect(await bia.read()).toMatchObject({ games: [], events: [] });
});

it("retira o que foi desinstalado, só neste computador", async () => {
  const ana = await connect(ANA, "PC 1");
  const other = await connect(ANA, "PC 2");
  await ana.send("installed", [installed(20), installed(21)]);
  await other.send("installed", [installed(20)], { computer: "b".repeat(32) });
  await ana.send("workshop", [mod("7"), mod("8")], { appId: 20 });
  await ana.send("installed", [installed(21)]);
  await ana.send("workshop", [mod("8")], { appId: 20 });

  const game = await ana.game(20);
  expect(game.installed.map((place: { computer: string }) => place.computer)).toEqual(["PC 2"]);
  expect(game.workshop).toEqual({ items: 1, subscribed: 1 });
  await ana.send("workshop", [], { appId: 20 });
  expect((await ana.game(20)).workshop).toBeNull();
});

it("reconectar o mesmo computador não o repete", async () => {
  const before = await connect(ANA, "Antigo");
  await before.send("installed", [installed(30)], { computer: "c".repeat(32) });
  const after = await connect(ANA, "Novo");
  await after.send("installed", [installed(30)], { computer: "c".repeat(32) });
  expect((await after.game(30)).installed).toMatchObject([{ computer: "Novo" }]);
  // O acesso antigo deixou de existir e não consegue retomar o lugar.
  expect((await before.send("installed", [])).status).toBe(401);
  // Outra pessoa com o mesmo número não interfere.
  const bia = await connect(BIA, "PC da Bia");
  await bia.send("installed", [], { computer: "c".repeat(32) });
  expect((await after.game(30)).installed).toHaveLength(1);
});

it("um computador desatualizado não reduz o tempo nem mexe na origem da API", async () => {
  const ana = await connect(ANA);
  const { DB } = (await api.worker.getEnv()) as { DB: D1Like };
  await ana.send("totals", [{ appId: 40, minutes: 100, lastPlayedAt: AT }]);
  await DB.prepare(
    `INSERT INTO game_totals
       (user_id, app_id, source, minutes, last_played_at, observed_at) SELECT user_id, app_id, 'steam_api', 999, NULL, observed_at
     FROM game_totals WHERE app_id = 40`,
  ).run();
  await ana.send("totals", [{ appId: 40, minutes: 50, lastPlayedAt: AT - 5 }]);
  await ana.send("totals", [{ appId: 40, minutes: null, lastPlayedAt: null }]);
  expect((await ana.game(40)).steamLocal).toMatchObject({ minutes: 100, lastPlayedAt: AT });
  await ana.send("totals", [{ appId: 40, minutes: 130, lastPlayedAt: AT + 60 }]);
  expect((await ana.game(40)).steamLocal).toMatchObject({ minutes: 130, lastPlayedAt: AT + 60 });
  const rows = await DB.prepare(
    "SELECT minutes FROM game_totals WHERE app_id = 40 AND source = 'steam_api'",
  ).all();
  expect(rows.results).toEqual([{ minutes: 999 }]);
});

it("guarda o tempo desconhecido como desconhecido, nunca como zero", async () => {
  const ana = await connect(ANA);
  await ana.send("totals", [{ appId: 41, minutes: null, lastPlayedAt: AT }]);
  expect((await ana.game(41)).steamLocal.minutes).toBeNull();
});

it("instalações repetidas não duplicam", async () => {
  const bia = await connect(BIA);
  const events = [
    { appId: 50, kind: "installed", at: AT },
    { appId: 50, kind: "uninstalled", at: AT + 60 },
  ];
  await bia.send("events", events);
  await bia.send("events", events);
  expect((await bia.read()).events.map((e: { kind: string }) => e.kind)).toEqual([
    "uninstalled",
    "installed",
  ]);
});

it("recusa outra conta, campo extra e valores impossíveis", async () => {
  const ana = await connect(ANA);
  expect((await ana.send("installed", [], { steamId: BIA })).status).toBe(409);
  for (const [part, item, change] of [
    ["installed", installed(1, { path: "C:/jogos" }), {}],
    ["installed", installed(1, { license: "outra" }), {}],
    ["installed", installed(0), {}],
    ["totals", { appId: 1, minutes: -1, lastPlayedAt: null }, {}],
    ["totals", { appId: 1, minutes: 1, lastPlayedAt: 4_000_000_000 }, {}],
    ["family", { appId: 1, firstUsedAt: AT, lastUsedAt: AT - 1 }, {}],
    ["family", { appId: 1, firstUsedAt: AT, lastUsedAt: AT, owner: 1 }, {}],
    ["events", { appId: 1, kind: "moved", at: AT }, {}],
    ["workshop", mod("1 OR 1"), { appId: 1 }],
    ["workshop", mod("1"), {}],
    ["installed", installed(1), { appId: 1 }],
    ["installed", installed(1), { computer: "Meu PC" }],
    ["senhas", {}, {}],
  ] as const) {
    expect((await ana.send(part, [item], change)).status, `${part}`).toBe(400);
  }
  expect((await ana.send("workshop", Array(5001).fill(mod("1")), { appId: 1 })).status).toBe(400);
});

type D1Like = {
  prepare(sql: string): { run(): Promise<unknown>; all(): Promise<{ results: unknown[] }> };
};
