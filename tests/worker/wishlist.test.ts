// @vitest-environment node
// Lista de desejos da família e novidades dos jogos: quem vê, o que fica guardado e as falhas.
import { describe, expect, it } from "vitest";

import { ana, api, AT, bia, collector, played, sql, sync } from "./library-setup";
import { ANA, BIA } from "./server";

const LIA = "76561198000000077";
const join = async (members: string[]) => {
  const send = await collector(ana);
  await send("steamFamily", [
    {
      id: "18446744073709551615",
      name: "Pragas",
      observedAt: AT,
      members: members.map((steamId) => ({ steamId, joinedAt: AT })),
    },
  ]);
};
const wish = (appid: number, priority = 0, date_added = AT) => ({ appid, priority, date_added });
type Wishes = {
  people: { steamId: string; total: number | null }[];
  games: { game: { appId: number; name: string }; wantedBy: string[] }[];
  pending: number;
};
const wishes = async (session = ana): Promise<Wishes> =>
  (await api.site(session, "/api/family/wishlist")).json();
const more = async (path = "/api/family/wishlist") => api.site(ana, path, "POST");

describe("lista de desejos da família", () => {
  it("junta as listas públicas de quem usa o site, sem quem não usa", async () => {
    await join([ANA, BIA, LIA]);
    // O 72 é programa e o 999 não tem página na loja.
    api.steam.state.wishlists = {
      [ANA]: [wish(1), wish(72), wish(999)],
      [BIA]: [wish(1), wish(2)],
      [LIA]: [wish(3)],
    };
    expect(await wishes()).toMatchObject({ games: [], pending: 2 });

    expect(await (await more()).json()).toEqual({ pending: 4 });
    expect(await (await more()).json()).toEqual({ pending: 0 });
    const body = await wishes();
    expect(Object.fromEntries(body.people.map((item) => [item.steamId, item.total]))).toEqual({
      [ANA]: 3,
      [BIA]: 2,
    });
    const wanted = body.games.map(({ game, wantedBy }) => [game.name, [...wantedBy].sort()]);
    expect(wanted.sort()).toEqual([
      ["Jogo 1", [ANA, BIA]],
      ["Jogo 2", [BIA]],
    ]);
    // Em dia, abrir de novo não pergunta nada à Steam.
    const before = api.steam.state.urls.length;
    await more();
    expect(api.steam.state.urls.length).toBe(before);
  });

  it("não mostra nada a quem está fora da família", async () => {
    await join([ANA]);
    api.steam.state.wishlists = { [ANA]: [wish(1)] };
    await more();
    await more();
    expect((await wishes()).games).toHaveLength(1);
    expect(await wishes(bia)).toEqual({ people: [], games: [], pending: 0 });
    expect((await api.site(undefined, "/api/family/wishlist")).status).toBe(401);
  });

  it("guarda a ordem da pessoa, e lista fechada apaga o que se via", async () => {
    await join([ANA]);
    api.steam.state.wishlists = {
      [ANA]: [wish(1, 0, AT), wish(2, 0, AT + 9), wish(3, 2), wish(4, 1)],
    };
    await more();
    const items = async () => (await sql("SELECT items FROM wishlists")).results[0]?.items;
    expect(await items()).toBe("[4,3,2,1]");
    api.steam.state.wishlists = {};
    await sql("UPDATE wishlists SET attempted_at = 0");
    await more();
    expect(await items()).toBe("[]");
  });

  it("falha da Steam mantém o que já se sabia e tenta de novo depois", async () => {
    await join([ANA]);
    api.steam.state.wishlists = { [ANA]: [wish(1)] };
    await more();
    await more();
    await sql("UPDATE wishlists SET attempted_at = 0");
    await sql("UPDATE wishlist_games SET checked_at = 0");
    api.steam.state.online = false;
    expect(await (await more()).json()).toEqual({ pending: 1 });
    expect((await more()).status).toBe(502);
    expect((await wishes()).games).toHaveLength(1);
    const { results } = await sql("SELECT attempted_at > 0 AS waited FROM wishlists");
    expect(results).toEqual([{ waited: 1 }]);
  });
});

describe("novidades dos jogos", () => {
  const now = Math.floor(Date.now() / 1000);
  const post = (title: string, date: number, change = {}) => ({
    title,
    date,
    url: `https://steamstore-a.akamaihd.net/news/externalpost/x/${date}`,
    ...change,
  });
  const news = async (session = ana) => (await api.site(session, "/api/news")).json();

  it("mostra só os jogos ativos da pessoa, poucas de cada um e só endereços da Steam", async () => {
    const recent = (appid: number) => ({ ...played, appid, rtime_last_played: now - 100 });
    api.steam.state.accounts[ANA] = {
      games: [recent(1), recent(2), { ...played, appid: 3, rtime_last_played: now - 90 * 86_400 }],
    };
    api.steam.state.news = {
      1: [
        post("Correções", now - 10, { tags: ["patchnotes"] }),
        post("Vote em nós", now - 15, { tags: ["steam_award_vote_request"] }),
        post("Segunda", now - 20),
        post("Terceira", now - 30),
      ],
      2: [
        post("Fora", now - 5, { url: "https://exemplo.com/x" }),
        post("Antiga", now - 60 * 86_400),
        post("Perigosa", now - 6, { url: "javascript:alert(1)" }),
      ],
      3: [post("Parado", now - 1)],
    };
    await sync();
    expect((await news()).pending).toBe(2);
    expect(await (await more("/api/news")).json()).toEqual({ pending: 0 });
    const { items } = await news();
    expect(
      items.map((item: { title: string; patch: boolean }) => [item.title, item.patch]),
    ).toEqual([
      ["Correções", true],
      ["Segunda", false],
    ]);
    expect((await news(bia)).items).toEqual([]);

    // Abandonado sai da lista; pausado entra, mesmo parado há meses.
    await api.site(ana, "/api/games/1", "PUT", { favorite: false, status: "dropped" });
    await api.site(ana, "/api/games/3", "PUT", { favorite: false, status: "paused" });
    await more("/api/news");
    expect((await news()).items.map((item: { title: string }) => item.title)).toEqual(["Parado"]);
  });

  it("falha em um jogo não apaga as novidades dele nem trava a fila", async () => {
    api.steam.state.accounts[ANA] = { games: [{ ...played, appid: 1, rtime_last_played: now }] };
    api.steam.state.news = { 1: [post("Guardada", now - 10)] };
    await sync();
    await more("/api/news");
    await sql("UPDATE game_news SET checked_at = 0");
    api.steam.state.broken = [1];
    await more("/api/news");
    expect(await news()).toMatchObject({ items: [{ title: "Guardada" }], pending: 0 });
  });
});
