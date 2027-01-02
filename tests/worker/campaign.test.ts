// @vitest-environment node
// Fim da campanha: descoberto pelas conquistas, sem nunca passar por cima da escolha da pessoa.
import { expect, it } from "vitest";

import { allowAgain, AT, ana, api, bia, game, played, settled, sql, sync } from "./library-setup";
import { ANA, BIA } from "./server";

const run = () => api.worker.scheduled({ cron: "*/10 * * * *" });
const games = [100, 101, 102].map((appid) => ({ ...played, appid }));
const choose = (appId: number, status: string | null) =>
  api.site(ana, `/api/games/${appId}`, "PUT", { favorite: false, status });

async function start() {
  // 100: terminou. 101: tem tudo, menos a do fim. 102: nenhuma conquista fala da campanha.
  api.steam.state.campaigns = [100, 101];
  api.steam.state.accounts[ANA] = {
    games,
    unlocked: { 100: { A: AT }, 101: { B: AT, C: AT }, 102: { A: AT, B: AT, C: AT } },
  };
  api.steam.state.accounts[BIA] = { games: [] };
  await sync();
  await settled(async () => (await game(102))?.achievements).toMatchObject({ unlocked: 3 });
  await sync(bia);
  await sql("UPDATE steam_sync SET attempted_at = 9999999999");
  // Capas primeiro; depois, as campanhas.
  await run();
  await run();
}

it("finaliza com a conquista da campanha, e não com 100% de um punhado de conquistas", async () => {
  await start();
  await settled(async () => (await game(100))?.campaignEnd).toEqual({ at: AT, counts: true });
  expect(await game(101)).toMatchObject({ campaignEnd: null, hasEnding: true });
  expect(await game(102)).toMatchObject({ campaignEnd: null, hasEnding: false });
  const read = await api.site(ana, "/api/games/100/achievements");
  expect((await read.json()).endings).toEqual(["A"]);

  // Cada jogo é lido uma vez; a pessoa que não jogou não ganha nada.
  const asked = () => api.steam.state.urls.filter((url) => url.includes("language=english")).length;
  const before = asked();
  await run();
  expect(asked()).toBe(before);
  api.steam.state.accounts[BIA] = { games: [{ ...played, appid: 100 }] };
  await allowAgain();
  await sync(bia);
  expect(await game(100, bia)).toMatchObject({ campaignEnd: null });
});

it("a própria página adianta os finais, sem esperar a tarefa do servidor", async () => {
  api.steam.state.campaigns = [100];
  api.steam.state.accounts[ANA] = {
    games: games.slice(0, 2),
    unlocked: { 100: { A: AT }, 101: { A: AT } },
  };
  await sync();
  const ask = async (session = ana) =>
    (await api.site(session, "/api/library/achievements", "POST")).json();
  // Primeiro as conquistas; os finais, no pedido seguinte.
  expect((await game(100))?.hasEnding).toBeNull();
  expect(await ask(bia)).toMatchObject({ pendingEndings: 0 });
  expect((await game(100))?.hasEnding).toBeNull();
  expect(await ask()).toMatchObject({ pendingAchievements: 0, pendingEndings: 0 });
  expect(await game(100)).toMatchObject({ campaignEnd: { at: AT, counts: true } });
  expect(await game(101)).toMatchObject({ campaignEnd: null, hasEnding: false });
});

it("a escolha da pessoa vale mais, a não ser que ela tenha terminado depois", async () => {
  await start();
  await choose(100, "paused");
  expect(await game(100)).toMatchObject({ status: "paused", campaignEnd: { counts: false } });
  // Marcou "Jogando" e terminou depois: a escolha antiga não esconde o fim.
  await sql(`UPDATE user_games SET updated_at = ${AT - 1} WHERE app_id = 100`);
  expect(await game(100)).toMatchObject({ status: "paused", campaignEnd: { counts: true } });
  await choose(100, "dropped");
  await sql(`UPDATE user_games SET updated_at = ${AT - 1} WHERE app_id = 100`);
  expect(await game(100)).toMatchObject({ campaignEnd: { counts: false } });
});

it("um jogo com falha não trava os outros e volta à fila", async () => {
  await start();
  await sql("UPDATE game_details SET endings = NULL, endings_checked_at = NULL");
  api.steam.state.online = false;
  await run();
  await settled(async () => sqlCount("endings_checked_at > 0")).toBe(3);
  expect(await sqlCount("endings IS NOT NULL")).toBe(0);
  api.steam.state.online = true;
  await run();
  expect(await sqlCount("endings IS NOT NULL")).toBe(0);
  await sql("UPDATE game_details SET endings_checked_at = endings_checked_at - 22000");
  await run();
  await settled(async () => sqlCount("endings IS NOT NULL")).toBe(3);
});

it("100% conta como zerado, e uma DLC com conquistas novas não desfaz", async () => {
  const names = ["A", "B", "C", ...Array.from({ length: 7 }, (_, index) => `E${index}`)];
  const all = Object.fromEntries(names.map((name, index) => [name, AT + index]));
  const account = { games: games.slice(0, 2), unlocked: { 100: all, 101: { A: AT } } };
  api.steam.state.extra = { 100: 7, 101: 7 };
  api.steam.state.accounts[ANA] = account;
  await sync();
  await settled(async () => (await game(100))?.campaignEnd).toEqual({ at: AT + 9, counts: true });
  // Sem ler as conquistas do jogo, ainda não dá para dizer se ele tem final.
  await settled(async () => (await game(101))?.achievements).toMatchObject({ unlocked: 1 });
  expect(await game(101)).toMatchObject({ campaignEnd: null, hasEnding: null });

  api.steam.state.extra = { 100: 12 };
  account.games = [{ ...played, playtime_forever: 200 }];
  await allowAgain();
  await sync();
  await settled(async () => (await game(100))?.achievements).toEqual({ unlocked: 10, total: 15 });
  expect(await game(100)).toMatchObject({ campaignEnd: { at: AT + 9, counts: true } });
});

const sqlCount = async (where: string) =>
  (await sql(`SELECT COUNT(*) AS n FROM game_details WHERE app_id IN (100, 101, 102) AND ${where}`))
    .results[0]?.n;
