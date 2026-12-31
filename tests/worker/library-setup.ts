// Preparação comum de library.test.ts e game-page.test.ts, separados para rodar ao mesmo tempo.
import { createHash } from "node:crypto";

import { afterAll, beforeEach, expect } from "vitest";

import { ANA, type Api, BIA, startApi } from "./server";

export const AT = 1_790_000_000;
type Row = { appId: number } & Record<string, unknown>;
type D1Like = {
  prepare(sql: string): {
    run(): Promise<unknown>;
    all(): Promise<{ results: Record<string, unknown>[] }>;
  };
};

export const opened: Api[] = [];
export let api: Api;
export let ana: string | undefined;
export let bia: string | undefined;

// Um banco novo por teste: a sincronização tem espera mínima e fila próprias.
beforeEach(async () => {
  api = await startApi();
  opened.push(api);
  ana = (await api.login(ANA)).session;
  bia = (await api.login(BIA)).session;
}, 60_000);
afterAll(async () => {
  for (const item of opened) await item.close();
});

export const sql = async (text: string) =>
  ((await api.worker.getEnv()) as { DB: D1Like }).DB.prepare(text).all();
/** Como a página: lê a biblioteca e, em outro pedido, as conquistas. */
export const sync = async (session = ana) => {
  const response = await api.site(session, "/api/library/sync", "POST");
  if (response.ok) await api.site(session, "/api/library/achievements", "POST");
  return response;
};
export const read = async (session = ana) => (await api.site(session, "/api/local")).json();
export const game = async (appId: number, session = ana): Promise<Row | undefined> =>
  (await read(session)).games.find((item: Row) => item.appId === appId);
export const allowAgain = () => sql("UPDATE steam_sync SET attempted_at = 0");
export const settled = (check: () => Promise<unknown>) =>
  expect.poll(check, { timeout: 5_000, interval: 50 });
export const asked = (method: string) =>
  api.steam.state.calls.filter((call) => call.startsWith(method));

export const played = { appid: 100, name: "Jogado", playtime_forever: 90, rtime_last_played: AT };
export const never = {
  appid: 101,
  name: "Nunca aberto",
  playtime_forever: 0,
  rtime_last_played: 0,
};

export async function collector(session: string | undefined, steamId = ANA) {
  const challenge = createHash("sha256").update("segredo").digest("base64url");
  const body = { challenge, deviceName: "PC" };
  const { code } = await (await api.site(session, "/api/pairing", "POST", body)).json();
  const paired = await api.post("/api/pairing/token", { code, verifier: "segredo" });
  const { token } = await paired.json();
  return (part: string, items: unknown[]) =>
    api.post(
      "/api/sync/local",
      { steamId, computer: "a".repeat(32), part, appId: null, items },
      token,
    );
}
