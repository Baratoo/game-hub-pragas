// @vitest-environment node
import { createHash } from "node:crypto";

import { afterAll, beforeAll, expect, it } from "vitest";

import { ANA, type Api, BIA, startApi } from "./server";

let api: Api;
let ana: string | undefined;
let bia: string | undefined;
const NOW = Math.floor(Date.now() / 1000);

beforeAll(async () => {
  api = await startApi();
  ana = (await api.login(ANA)).session;
  bia = (await api.login(BIA)).session;
  const challenge = createHash("sha256").update("segredo").digest("base64url");
  const approved = await api.site(ana, "/api/pairing", "POST", { challenge, deviceName: "PC" });
  const { code } = await approved.json();
  const paired = await api.post("/api/pairing/token", { code, verifier: "segredo" });
  const { token } = await paired.json();
  const played = (appId: number, daysAgo: number, hours: number) => {
    const startedAt = NOW - daysAgo * 86_400 - hours * 3600;
    const endedAt = startedAt + hours * 3600;
    return { appId, name: null, startedAt, endedAt, source: "live", endApprox: false };
  };
  // 72 é um programa; 71 tem mais horas que 70, mas de muito tempo atrás.
  const sessions = [played(70, 1, 5), played(71, 2000, 8), played(72, 0, 10)];
  const sent = await api.post("/api/sync/sessions", { steamId: ANA, sessions }, token);
  expect(sent.status).toBe(200);
}, 60_000);
afterAll(() => api?.close());

const save = (session: string | undefined, appId: number | string, body: unknown) =>
  api.site(session, `/api/games/${appId}`, "PUT", body);
const game = async (appId: number) =>
  (await (await api.site(ana, "/api/local")).json()).games.find(
    (item: { appId: number }) => item.appId === appId,
  );

it("guarda favorito e estado só de quem escolheu, em jogo que é da pessoa", async () => {
  // O jogo só tem sessão: também faz parte da biblioteca.
  expect(await game(70)).toMatchObject({ favorite: false, status: null });
  expect((await save(ana, 70, { favorite: true, status: "playing" })).status).toBe(204);
  expect(await game(70)).toMatchObject({ favorite: true, status: "playing" });
  expect((await save(ana, 70, { favorite: true, status: null })).status).toBe(204);
  expect(await game(70)).toMatchObject({ favorite: true, status: null });

  expect((await save(bia, 70, { favorite: true, status: null })).status).toBe(404);
  expect((await (await api.site(bia, "/api/local")).json()).games).toEqual([]);
});

it("recusa quem não entrou, outro site e valores inválidos", async () => {
  const good = { favorite: true, status: null };
  expect((await save(undefined, 70, good)).status).toBe(401);
  const foreign = await api.call("/api/games/70", {
    method: "PUT",
    headers: { Cookie: ana ?? "", "Sec-Fetch-Site": "cross-site" },
  });
  expect(foreign.status).toBe(403);
  for (const bad of [{ favorite: 1, status: null }, { favorite: true }, { ...good, status: "x" }]) {
    expect((await save(ana, 70, bad)).status).toBe(400);
  }
  expect((await save(ana, "abc", good)).status).toBe(404);
  expect((await api.call("/api/discover")).status).toBe(401);
});

it("recomenda pelos gêneros do que se joga, sem repetir nem mostrar o que já é da pessoa", async () => {
  const data = await (await api.site(ana, "/api/discover")).json();
  // O jogo recente pesa mais que o antigo, e o programa não gera recomendação.
  expect(data.recommended.map((group: { because: object }) => group.because)).toEqual([
    { appId: 70, name: "Jogo 70", finished: false },
    { appId: 71, name: "Jogo 71", finished: false },
  ]);
  const ids = (games: { appId: number }[]) => games.map((item) => item.appId);
  expect(ids(data.recommended[0].games)).toEqual([7000, 7001]);
  expect(ids(data.recommended[1].games)).toEqual([7101]);
  expect(ids(data.popular)).toEqual([9001]);
  expect(data.popular[0]).toMatchObject({ name: "Sugestão 9001", positive: 90 });
  expect(data.notGames).toEqual([72]);
  expect(data.banners).toContainEqual({
    appId: 70,
    imageUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/70/b2/hero.jpg?t=1",
  });
});

it("o que a pessoa zerou vem antes do que ela mais joga", async () => {
  await save(ana, 71, { favorite: false, status: "finished" });
  const data = await (await api.site(ana, "/api/discover")).json();
  expect(data.recommended.map((group: { because: object }) => group.because)).toEqual([
    { appId: 71, name: "Jogo 71", finished: true },
    { appId: 70, name: "Jogo 70", finished: false },
  ]);
  await save(ana, 71, { favorite: false, status: null });
});

it("detalha um jogo da loja, só para quem entrou e sem trailer explícito", async () => {
  expect((await api.call("/api/store/70")).status).toBe(401);
  const details = await (await api.site(ana, "/api/store/70")).json();
  expect(details).toEqual({
    about: "Uma sinopse.",
    // O gênero sem nome conhecido fica de fora.
    tags: ["Ação", "Aventura"],
    developer: "Estúdio",
    releasedAt: 1506693600,
    reviews: { positive: 96, count: 2000 },
    // Endereço fora do formato esperado é descartado.
    trailer: [
      {
        type: "video/webm",
        url: "https://video.akamai.steamstatic.com/store_trailers/70/1/abc/2/microtrailer.webm",
      },
    ],
  });
  expect((await (await api.site(ana, "/api/store/73")).json()).trailer).toEqual([]);
  expect((await api.site(ana, "/api/store/999")).status).toBe(404);
  expect((await api.site(ana, "/api/store/abc")).status).toBe(404);
  api.steam.state.online = false;
  expect((await api.site(ana, "/api/store/70")).status).toBe(502);
  api.steam.state.online = true;
});

it("jogo abandonado não gera recomendação, e a loja fora do ar é avisada", async () => {
  await save(ana, 70, { favorite: false, status: "dropped" });
  const data = await (await api.site(ana, "/api/discover")).json();
  expect(data.recommended.map((g: { because: { appId: number } }) => g.because.appId)).toEqual([
    71,
  ]);

  // Quem não tem histórico ainda recebe os populares.
  const fresh = await (await api.site(bia, "/api/discover")).json();
  expect(fresh).toMatchObject({ banners: [], recommended: [] });
  expect(fresh.popular.length).toBeGreaterThan(0);

  api.steam.state.online = false;
  expect((await api.site(ana, "/api/discover")).status).toBe(502);
  api.steam.state.online = true;
});
