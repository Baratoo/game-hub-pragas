// @vitest-environment node
import { expect, it } from "vitest";

import {
  allowAgain,
  AT,
  ana,
  api,
  asked,
  bia,
  game,
  never,
  opened,
  played,
  read,
  settled,
  sql,
  sync,
} from "./library-setup";
import { ANA, BIA, KEY, startApi } from "./server";

const DAY = 24 * 60 * 60;

it("a página do jogo traz loja, DLCs e conquistas, e usa o cache", async () => {
  api.steam.state.accounts[ANA] = { games: [played, never], unlocked: { 100: { A: AT, B: 0 } } };
  await sync();
  const get = async (path: string, session = ana) => api.site(session, `/api/games/${path}`);
  const { page, stale } = await (await get("100")).json();
  expect(stale).toBe(false);
  expect(page).toMatchObject({
    description: "Uma sinopse.",
    developers: ["Estúdio"],
    publishers: [],
    releasedAt: 1506693600,
    reviews: { positive: 96, total: 2000, label: "Boas" },
    tags: ["Aventura"],
    // A categoria sem tradução não aparece.
    modes: ["Cooperativo"],
    features: [],
    screenshots: [expect.stringMatching(/^https:\/\/shared\..*\/apps\/100\/ss\.jpg$/)],
    dlcs: { total: 2, items: [{ appId: 801, name: "Jogo 801" }] },
  });

  const achievements = await (await get("100/achievements")).json();
  expect(achievements).toMatchObject({
    player: {
      total: 3,
      unlocked: [
        ["A", AT],
        ["B", null],
      ],
    },
    stats: [["Inimigos derrotados", 12]],
    problem: null,
  });
  // Ícone fora do formato esperado é descartado.
  expect(achievements.list[1]).toEqual([
    "B",
    "Conquista B",
    null,
    `${"a".repeat(40)}.jpg`,
    null,
    1,
    2.1,
  ]);
  // Nunca jogado: só a lista, sem inventar progresso.
  expect(await (await get("101/achievements")).json()).toMatchObject({
    player: null,
    problem: null,
  });

  const calls = api.steam.state.storeCalls;
  api.steam.state.online = false;
  expect((await get("100")).status).toBe(200);
  expect((await get("100/achievements")).status).toBe(200);
  expect(api.steam.state.storeCalls).toBe(calls);
  // Cache vencido com a Steam fora do ar: mostra o antigo e avisa.
  await sql("UPDATE game_details SET page_checked_at = 1");
  expect(await (await get("100")).json()).toMatchObject({
    stale: true,
    page: { description: "Uma sinopse." },
  });
  expect((await get("101")).status).toBe(502);

  // Só jogo da própria pessoa: a API não serve de atalho para consultar a Steam.
  expect((await get("100", bia)).status).toBe(404);
  expect((await get("100/achievements", bia)).status).toBe(404);
  expect((await get("555")).status).toBe(404);
});

it("um jogo com falha não trava a fila, e perfil fechado não vira zero", async () => {
  const account = {
    private: false,
    games: [played, { ...played, appid: 102, playtime_forever: 5 }],
    unlocked: { 102: { A: AT } },
  };
  api.steam.state.accounts[ANA] = account;
  api.steam.state.broken = [100];
  await sync();
  await settled(() => game(102)).toMatchObject({ achievements: { unlocked: 1, total: 3 } });
  expect(await game(100)).toMatchObject({ achievements: null });
  expect((await read()).sync).toMatchObject({ pendingAchievements: 0, achievements: "ok" });

  account.private = true;
  await sql("UPDATE player_progress SET minutes_seen = 1");
  const response = await api.site(ana, "/api/games/102/achievements");
  expect(await response.json()).toMatchObject({
    problem: "private",
    player: { unlocked: [["A", AT]] },
  });
});

it("falha passageira não congela as conquistas: o jogo volta à fila no dia seguinte", async () => {
  const account = { games: [played], unlocked: { 100: { A: AT } as Record<string, number> } };
  api.steam.state.accounts[ANA] = account;
  await sync();
  expect(await game(100)).toMatchObject({ achievements: { unlocked: 1 } });

  // Jogou mais e desbloqueou outra, mas a Steam falhou justo nessa leitura.
  account.games = [{ ...played, playtime_forever: 120 }];
  account.unlocked[100] = { A: AT, B: AT + 60 };
  api.steam.state.broken = [100];
  await allowAgain();
  await sync();
  expect(await game(100)).toMatchObject({ achievements: { unlocked: 1 } });
  // Sem insistir em seguida.
  expect((await read()).sync.pendingAchievements).toBe(0);

  api.steam.state.broken = [];
  await sql(`UPDATE player_progress SET checked_at = checked_at - ${2 * DAY}`);
  expect((await read()).sync.pendingAchievements).toBe(1);
  await api.site(ana, "/api/library/achievements", "POST");
  expect(await game(100)).toMatchObject({ achievements: { unlocked: 2 } });
  expect((await read()).sync.pendingAchievements).toBe(0);
});

it("relê as conquistas uma vez por mês: o jogo pode ganhar novas sem a pessoa jogar", async () => {
  api.steam.state.accounts[ANA] = { games: [played], unlocked: { 100: { A: AT } } };
  await sync();
  // Como estava quando o jogo só tinha uma conquista.
  const before = (days: number) =>
    sql(`UPDATE player_progress SET total = 1, checked_at = unixepoch() - ${days * DAY}`);
  await before(20);
  expect((await read()).sync.pendingAchievements).toBe(0);
  await before(31);
  await api.site(ana, "/api/library/achievements", "POST");
  expect(await game(100)).toMatchObject({ achievements: { unlocked: 1, total: 3 } });
  expect((await read()).sync.pendingAchievements).toBe(0);
});

it("um jogo recusado não é perfil fechado: a fila continua", async () => {
  api.steam.state.accounts[ANA] = {
    games: [played, { ...played, appid: 102 }],
    recent: [{ appid: 103, name: "Emprestado", playtime_forever: 9 }],
    unlocked: { 100: { A: AT }, 102: { A: AT } },
    refused: [103],
  };
  await sync();
  await settled(async () => (await read()).sync.pendingAchievements).toBe(0);
  expect((await read()).sync.achievements).toBe("ok");
  expect(await game(103)).toMatchObject({ owned: false, achievements: null });
  const response = await api.site(ana, "/api/games/103/achievements");
  expect(await response.json()).toMatchObject({ problem: "not_owned", player: null });
});

it("a tarefa periódica cuida de todos os liberados, aos poucos", async () => {
  const many = Array.from({ length: 20 }, (_, i) => ({ ...played, appid: 200 + i }));
  const unlocked = Object.fromEntries(many.map(({ appid }) => [appid, { A: AT }]));
  api.steam.state.accounts[ANA] = { games: many, unlocked };
  api.steam.state.accounts[BIA] = { games: [never] };
  const run = () => api.worker.scheduled({ cron: "*/10 * * * *" });
  // Uma passagem, um trabalho: biblioteca da Ana, capas, biblioteca da Bia, conquistas.
  await run();
  await settled(async () => (await read()).sync.pendingAchievements).toBe(20);
  await run();
  await settled(async () => (await game(200))?.capsuleUrl).toContain("capsule.jpg");
  expect((await read(bia)).games).toHaveLength(0);
  await run();
  await settled(async () => (await read(bia)).games.length).toBe(1);
  expect(asked("GetPlayerAchievements")).toHaveLength(0);
  await run(); // A capa do jogo da Bia.
  for (const waiting of [12, 4, 0]) {
    await run();
    await settled(async () => (await read()).sync.pendingAchievements).toBe(waiting);
  }
  expect(asked("GetOwnedGames")).toHaveLength(2);
});

it("sem a chave, o site continua e avisa; a chave nunca vai no endereço", async () => {
  api.steam.state.accounts[ANA] = { games: [played] };
  await sync();
  expect(api.steam.state.urls.length).toBeGreaterThan(0);
  expect(api.steam.state.urls.some((url) => url.includes(KEY))).toBe(false);
  expect(JSON.stringify(await read())).not.toContain(KEY);

  const plain = await startApi({ key: false });
  opened.push(plain);
  const { session } = await plain.login(ANA);
  const local = await (await plain.site(session, "/api/local")).json();
  expect(local.sync).toMatchObject({ configured: false, syncedAt: null });
  const refused = await plain.site(session, "/api/library/sync", "POST");
  expect(refused.status).toBe(503);
  expect(await refused.json()).toEqual({ error: "not_configured" });
});
