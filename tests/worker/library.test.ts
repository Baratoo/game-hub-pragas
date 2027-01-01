// @vitest-environment node
import { expect, it } from "vitest";

import {
  AT,
  allowAgain,
  ana,
  api,
  asked,
  bia,
  collector,
  game,
  never,
  played,
  read,
  settled,
  sql,
  sync,
} from "./library-setup";
import { ANA } from "./server";

it("traz a conta inteira, separa cada origem e não soma as horas", async () => {
  const send = await collector(ana);
  await send("totals", [
    { appId: 100, minutes: 80, lastPlayedAt: AT - 50 },
    { appId: 300, minutes: 40, lastPlayedAt: AT },
  ]);
  expect(await game(300)).toMatchObject({ owned: null });
  api.steam.state.accounts[ANA] = {
    games: [{ ...played, playtime_2weeks: 30 }, never],
    recent: [{ appid: 400, name: "Da família", playtime_forever: 25, playtime_2weeks: 25 }],
  };
  const answer = await sync();
  expect(answer.status).toBe(200);
  expect(await answer.json()).toMatchObject({ configured: true, library: "ok" });

  expect(await game(100)).toMatchObject({
    owned: true,
    steamApi: { minutes: 90, recentMinutes: 30, lastPlayedAt: AT },
    steamLocal: { minutes: 80, lastPlayedAt: AT - 50 },
  });
  expect(await game(101)).toMatchObject({
    owned: true,
    steamApi: { minutes: 0, recentMinutes: null, lastPlayedAt: null },
  });
  // Só no computador ou jogado sem estar na conta: aparece, mas não como jogo próprio.
  expect(await game(300)).toMatchObject({ owned: false, steamApi: null });
  expect(await game(400)).toMatchObject({ owned: false, steamApi: { recentMinutes: 25 } });
  expect((await read()).games).toHaveLength(4);
  // Nada vaza para a outra pessoa.
  expect((await read(bia)).games).toEqual([]);
  // O jogo nunca aberto também aceita favorito e estado.
  const choice = { favorite: true, status: "want" };
  expect((await api.site(ana, "/api/games/101", "PUT", choice)).status).toBe(204);
  expect((await api.site(bia, "/api/games/101", "PUT", choice)).status).toBe(404);
});

it("completa capa, marcadores e conquistas, só de quem tem tempo novo", async () => {
  const account = { games: [played, never], unlocked: { 100: { A: AT, B: 0 } } };
  api.steam.state.accounts[ANA] = account;
  await sync();
  await settled(() => game(100)).toMatchObject({ achievements: { unlocked: 2, total: 3 } });
  // As capas vêm na tarefa periódica.
  expect(await game(100)).toMatchObject({ capsuleUrl: null });
  await api.worker.scheduled({ cron: "*/10 * * * *" });
  await settled(() => game(100)).toMatchObject({
    capsuleUrl: expect.stringContaining("/apps/100/c3/capsule.jpg"),
    tags: [1000, 5, 6],
    program: false,
  });
  expect(asked("GetPlayerAchievements")).toEqual(["GetPlayerAchievements 100"]);
  // Nunca jogado não é "zero conquistas".
  expect(await game(101)).toMatchObject({ achievements: null });

  await allowAgain();
  await sync();
  expect((await read()).sync.pendingAchievements).toBe(0);
  account.games = [{ ...played, playtime_forever: 95 }, never];
  await allowAgain();
  await sync();
  await settled(async () => asked("GetPlayerAchievements").length).toBe(2);
});

it("limita as atualizações e exige a pessoa, vinda do próprio site", async () => {
  api.steam.state.accounts[ANA] = { games: [played] };
  const both = await Promise.all([sync(), sync()]);
  expect(both.map((response) => response.status).sort()).toEqual([200, 429]);
  expect((await api.site(undefined, "/api/library/sync", "POST")).status).toBe(401);
  const foreign = await api.call("/api/library/sync", {
    method: "POST",
    headers: { Cookie: ana ?? "", "Sec-Fetch-Site": "cross-site" },
  });
  expect(foreign.status).toBe(403);
});

it("preserva tudo quando a Steam falha, fecha o perfil ou recusa a chave", async () => {
  const account = { games: [played, never], private: false };
  api.steam.state.accounts[ANA] = account;
  await sync();
  const { syncedAt } = (await read()).sync;
  const failing = async (state: string) => {
    await allowAgain();
    expect(await (await sync()).json()).toMatchObject({ library: state, syncedAt });
    expect(await game(100)).toMatchObject({ owned: true, steamApi: { minutes: 90 } });
    expect((await read()).games).toHaveLength(2);
  };
  api.steam.state.online = false;
  await failing("unavailable");
  api.steam.state.online = true;
  account.private = true;
  await failing("private");
  account.private = false;
  api.steam.state.keyValid = false;
  await failing("rejected");

  // Jogo que saiu da conta continua na lista, sem ser apresentado como próprio.
  api.steam.state.keyValid = true;
  account.games = [played];
  await allowAgain();
  await sync();
  expect(await game(101)).toMatchObject({ owned: false });
});

it("tempo escondido pela pessoa é desconhecido, nunca zero", async () => {
  api.steam.state.accounts[ANA] = {
    games: [{ ...played, playtime_forever: 0, rtime_last_played: 0 }, never],
  };
  await sync();
  expect(await game(100)).toMatchObject({ steamApi: { minutes: null } });
});

it("aplicativo interno da Steam tem nome e não conta como jogo", async () => {
  const send = await collector(ana);
  await send("totals", [{ appId: 480, minutes: 30, lastPlayedAt: AT }]);
  expect(await game(480)).toMatchObject({ name: "Spacewar", program: true });
  // O cliente do Remote Play vem da loja com outro tipo.
  await send("totals", [{ appId: 202355, minutes: 30, lastPlayedAt: AT }]);
  expect(await game(202355)).toMatchObject({ program: true });
});

it("jogo removido não volta pela sincronização, só se for jogado de novo ou voltar à conta", async () => {
  const send = await collector(ana);
  const old = [
    { appId: 300, minutes: 40, lastPlayedAt: AT },
    { appId: 301, minutes: 50, lastPlayedAt: AT },
  ];
  const resend = async () => {
    await send("totals", old);
    await send("installed", [
      { appId: 300, name: "Reembolsado", sizeBytes: 1, updatedAt: AT, license: null },
    ]);
    await send("family", [{ appId: 300, firstUsedAt: AT, lastUsedAt: AT }]);
    await send("events", [{ appId: 300, kind: "uninstalled", at: AT }]);
  };
  await resend();
  api.steam.state.accounts[ANA] = {
    games: [played],
    recent: [{ appid: 300, name: "Reembolsado", playtime_forever: 40, playtime_2weeks: 5 }],
  };
  await sync();
  expect((await read()).games).toHaveLength(3);

  for (const table of ["game_totals", "family_games", "install_events", "player_progress"]) {
    await sql(`DELETE FROM ${table} WHERE app_id IN (300, 301)`);
  }
  await sql("DELETE FROM installed_games WHERE app_id = 300");
  await sql(
    `INSERT INTO removed_games SELECT u.id, g.app_id, ${AT + 100} FROM users u, games g
     WHERE u.steam_id = '${ANA}' AND g.app_id IN (300, 301)`,
  );
  // O coletor e a Steam repetem tudo: nada reaparece, nem nas instalações.
  await resend();
  await allowAgain();
  await sync();
  const after = await read();
  expect(after.games.map((item: { appId: number }) => item.appId)).toEqual([100]);
  expect(after.events).toEqual([]);

  // Jogado de novo depois da remoção: volta. O outro continua fora.
  await send("totals", [{ appId: 300, minutes: 45, lastPlayedAt: AT + 200 }, old[1]]);
  expect(await game(300)).toMatchObject({ owned: false, steamLocal: { minutes: 45 } });
  expect(await game(301)).toBeUndefined();
  // Voltou para a conta: volta também.
  api.steam.state.accounts[ANA] = {
    games: [
      played,
      { appid: 301, name: "Recomprado", playtime_forever: 50, rtime_last_played: AT },
    ],
  };
  await allowAgain();
  await sync();
  expect(await game(301)).toMatchObject({ owned: true, addedAt: expect.any(Number) });
});

it("só avisa que a Steam não respondeu quando vários jogos novos falham juntos", async () => {
  const state = async () => (await read()).sync.achievements;
  const games = [100, 101].map((appid) => ({ ...played, appid }));
  const all = { 100: { A: AT }, 101: { A: AT } };
  api.steam.state.accounts[ANA] = { games, unlocked: all };
  api.steam.state.broken = [100, 101];
  await sync();
  await settled(state).toBe("unavailable");

  // No dia seguinte, um volta e o outro continua falhando: a falha é só dele.
  const tomorrow = () => sql("UPDATE player_progress SET checked_at = checked_at - 90000");
  api.steam.state.broken = [100];
  await tomorrow();
  await allowAgain();
  await sync();
  await settled(state).toBe("ok");
  await tomorrow();
  await allowAgain();
  await sync();
  await settled(async () => asked("GetPlayerAchievements 100").length).toBe(3);
  expect(await state()).toBe("ok");
});
