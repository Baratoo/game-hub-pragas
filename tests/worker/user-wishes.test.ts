// @vitest-environment node
// Lista de desejos da própria pessoa: guardar, acompanhar o preço, avisar e não misturar contas.
import { describe, expect, it } from "vitest";

import { ana, api, AT, bia, collector, played, sql, sync } from "./library-setup";
import { ANA, BIA } from "./server";

type Item = {
  appId: number;
  name: string | null;
  addedAt: number;
  checkedAt: number | null;
  game: { price: { now: number; percent: number } | null } | null;
  lowest: { price: number; at: number; since: number } | null;
  dealSince: number | null;
  ownedSince: number | null;
  shared: boolean;
};
type Alert = { appId: number; price: number; fullPrice: number; percent: number; seen: boolean };
type List = { items: Item[]; alerts: Alert[]; settings: Record<string, unknown>; pending: number };

const DAY = 86_400;
const now = () => Math.floor(Date.now() / 1000);
const list = async (session = ana): Promise<List> =>
  (await api.site(session, "/api/wishlist")).json();
const add = (appId: number, session = ana) => api.site(session, `/api/wishlist/${appId}`, "PUT");
const remove = (appIds: unknown, session = ana) =>
  api.site(session, "/api/wishlist/remove", "POST", { appIds });
const settings = (change: object, session = ana) =>
  api.site(session, "/api/wishlist/settings", "PUT", {
    keepOwned: true,
    shareFamily: false,
    ...change,
  });
const refresh = (session = ana) => api.site(session, "/api/wishlist/refresh", "POST");
/** O tempo passa: preços atrasados e tudo o que já foi anotado, mais antigo. */
const later = async (seconds = DAY) => {
  await sql("UPDATE wishlist_games SET checked_at = 0");
  await sql(`UPDATE price_changes SET at = at - ${seconds}`);
};
const price = async (appId: number, value: [number, number]) => {
  api.steam.state.prices[appId] = value;
  await later();
  await refresh();
};

describe("lista", () => {
  it("guarda o jogo com preço, não duplica, tira e deixa pôr de novo", async () => {
    api.steam.state.prices[1] = [10_000, 0];
    const added = await add(1);
    expect(added.status).toBe(200);
    expect(await added.json()).toMatchObject({ appId: 1, name: "Jogo 1" });
    expect((await add(1)).status).toBe(200);

    const { items, pending, settings: saved } = await list();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      game: { price: { now: 10_000, percent: 0 } },
      lowest: { price: 10_000 },
      dealSince: null,
      ownedSince: null,
      shared: false,
    });
    expect(items[0]!.addedAt).toBeGreaterThan(now() - 60);
    expect(pending).toBe(0);
    expect(saved).toEqual({ keepOwned: true, shareFamily: false });

    expect((await remove([1])).status).toBe(204);
    expect((await list()).items).toEqual([]);
    expect(await (await add(1)).json()).toMatchObject({ appId: 1 });
  });

  it("tira vários de uma vez e recusa pedidos malformados", async () => {
    for (const appId of [1, 2, 3]) await add(appId);
    await remove([1, 3]);
    expect((await list()).items.map(({ appId }) => appId)).toEqual([2]);
    for (const wrong of [[], "1", [0], [1.5], ["1"]]) {
      expect((await remove(wrong)).status).toBe(400);
    }
    expect((await settings({ keepOwned: 1 })).status).toBe(400);
    expect((await settings({ minPercent: 50 })).status).toBe(400);
    // O 73 tem conteúdo explícito e o 999 não tem página na loja.
    expect((await add(73)).status).toBe(404);
    expect((await add(999)).status).toBe(404);
  });

  it("separa as pessoas e exige a entrada no site", async () => {
    await add(1);
    await add(1, bia);
    await remove([1], bia);
    await add(2, bia);
    await settings({ keepOwned: false }, bia);
    expect((await list()).items).toMatchObject([{ appId: 1 }]);
    expect((await list()).settings).toMatchObject({ keepOwned: true });
    expect((await list(bia)).items.map(({ appId }) => appId)).toEqual([2]);
    for (const [method, path] of [
      ["GET", ""],
      ["PUT", "/1"],
      ["POST", "/refresh"],
      ["POST", "/import"],
    ] as const) {
      expect((await api.site(undefined, `/api/wishlist${path}`, method)).status).toBe(401);
    }
    const other = await api.call("/api/wishlist/3", {
      method: "PUT",
      headers: { Cookie: ana ?? "", "Sec-Fetch-Site": "cross-site" },
    });
    expect(other.status).toBe(403);
  });

  it("sem a Steam, guarda o jogo e busca o preço depois", async () => {
    api.steam.state.online = false;
    expect((await add(1)).status).toBe(200);
    expect(await list()).toMatchObject({ items: [{ appId: 1, game: null }], pending: 1 });
    expect((await refresh()).status).toBe(502);
    api.steam.state.online = true;
    api.steam.state.prices[1] = [3_000, 70];
    expect(await (await refresh()).json()).toEqual({ pending: 0 });
    // Uma falha depois disso mantém o último preço conhecido.
    await later();
    api.steam.state.online = false;
    expect((await refresh()).status).toBe(502);
    expect((await list()).items[0]!.game!.price).toMatchObject({ now: 3_000, percent: 70 });
  });

  it("copia o que falta da lista pública da Steam, sem mexer no resto", async () => {
    await add(1);
    api.steam.state.wishlists[ANA] = [
      { appid: 1, priority: 1, date_added: AT },
      { appid: 2, priority: 2, date_added: AT },
    ];
    const copy = async () =>
      (await api.site(ana, "/api/wishlist/import", "POST")).json() as Promise<object>;
    expect(await copy()).toEqual({ found: 2, added: 1 });
    expect(await copy()).toEqual({ found: 2, added: 0 });
    const { items, pending } = await list();
    expect(items.map(({ appId }) => appId)).toEqual([1, 2]);
    expect(items[1]!.addedAt).toBe(AT);
    expect(pending).toBe(1);
    // Lista vazia ou fechada não tira nada daqui.
    api.steam.state.wishlists = {};
    expect(await copy()).toEqual({ found: 0, added: 0 });
    expect((await list()).items).toHaveLength(2);
  });
});

describe("preços e avisos", () => {
  const see = (until: number, appId: number | null, session = ana) =>
    api.site(session, "/api/wishlist/alerts", "POST", { until, appId });

  it("avisa uma vez por promoção, com o preço de antes e o de agora", async () => {
    api.steam.state.prices[1] = [10_000, 0];
    await add(1);
    await add(1, bia);
    await remove([1], bia);
    expect((await list()).alerts).toEqual([]);

    await price(1, [8_000, 20]);
    await price(1, [8_000, 20]);
    // Mais desconto na mesma promoção não é promoção nova.
    await price(1, [3_000, 70]);
    const body = await list();
    expect(body.alerts).toMatchObject([
      { appId: 1, price: 8_000, fullPrice: 10_000, percent: 20, seen: false },
    ]);
    // A capa vem com o preço, mesmo que o cadastro do jogo ainda não a tenha.
    expect(body.alerts[0]).toMatchObject({ imageUrl: expect.stringContaining("header") });
    expect(body.items[0]!.dealSince).toBeGreaterThan(now() - 4 * DAY);
    expect(body.items[0]!.lowest).toMatchObject({ price: 3_000 });
    expect((await list(bia)).alerts).toEqual([]);
  });

  it("avisa de novo quando outra promoção começa depois que a anterior acabou", async () => {
    const end = now() + 7 * DAY;
    api.steam.state.prices[1] = [10_000, 0];
    await add(1);
    api.steam.state.dealEnd = end;
    await price(1, [5_000, 50]);
    await sql("UPDATE wish_alerts SET at = at - 200");
    await price(1, [10_000, 0]);
    api.steam.state.dealEnd = end + DAY;
    await price(1, [6_000, 40]);
    expect((await list()).alerts.map(({ percent }) => percent)).toEqual([40, 50]);

    // Sem nenhuma leitura entre as duas: o fim guardado já passou, e o novo é outro.
    await sql("UPDATE wish_alerts SET at = at - 200");
    await sql("UPDATE wishlist_games SET data = json_set(data, '$.price.endsAt', 1000)");
    api.steam.state.dealEnd = end + 2 * DAY;
    await price(1, [6_000, 40]);
    expect((await list()).alerts).toHaveLength(3);
  });

  it("o desconto que some por uma leitura não repete o aviso", async () => {
    api.steam.state.prices[1] = [10_000, 0];
    await add(1);
    api.steam.state.dealEnd = now() + 7 * DAY;
    await price(1, [5_000, 50]);
    await sql("UPDATE wish_alerts SET at = at - 100");
    await price(1, [10_000, 0]);
    await price(1, [5_000, 50]);
    expect((await list()).alerts).toHaveLength(1);
    // Tirar o jogo e pôr de novo também não.
    await remove([1]);
    await add(1);
    expect((await list()).alerts).toHaveLength(1);
  });

  it("jogo que já entrou na lista em promoção não gera aviso", async () => {
    api.steam.state.prices[1] = [5_000, 50];
    await add(1);
    await price(1, [5_000, 50]);
    expect((await list()).alerts).toEqual([]);
  });

  it("marca um aviso ou todos, só da própria pessoa, e guarda o histórico", async () => {
    for (const appId of [1, 2]) {
      api.steam.state.prices[appId] = [10_000, 0];
      await add(appId);
      await add(appId, bia);
    }
    api.steam.state.prices[1] = [5_000, 50];
    await price(2, [4_000, 60]);
    const unseen = async (session = ana) =>
      (await list(session)).alerts.filter(({ seen }) => !seen).map(({ appId }) => appId);
    expect(await unseen()).toEqual([1, 2]);
    expect((await see(now(), 1)).status).toBe(204);
    expect(await unseen()).toEqual([2]);
    expect(await unseen(bia)).toEqual([1, 2]);
    expect((await see(now(), null, bia)).status).toBe(204);
    expect(await unseen(bia)).toEqual([]);
    expect((await see(now(), "1" as never)).status).toBe(400);

    // Não visto não vence; tirar da lista cala o aviso sem apagá-lo.
    await sql("UPDATE wish_alerts SET at = at - 90 * 86400 WHERE seen = 0");
    await later();
    await refresh();
    expect(await unseen()).toEqual([2]);
    await remove([2]);
    expect(await unseen()).toEqual([]);
    expect((await list()).alerts.map(({ appId }) => appId)).toContain(2);
  });

  it("a tarefa periódica lê só o que está atrasado, sem ninguém com o site aberto", async () => {
    api.steam.state.prices[1] = [10_000, 0];
    await add(1);
    await later();
    api.steam.state.prices[1] = [5_000, 50];
    const pass = (turn: number) =>
      api.worker.scheduled({
        cron: "*/10 * * * *",
        scheduledTime: new Date(turn * 600_000),
      });
    await pass(1);
    expect((await list()).alerts).toMatchObject([{ percent: 50, fullPrice: 10_000 }]);
    const before = api.steam.state.storeCalls;
    await sql("UPDATE games SET checked_at = unixepoch()");
    await sql(
      "INSERT INTO game_details (app_id, kind, modes, checked_at) VALUES (1, 0, '[]', unixepoch()) ON CONFLICT DO NOTHING",
    );
    await pass(3);
    expect(api.steam.state.storeCalls).toBe(before);
  });
});

describe("biblioteca e família", () => {
  const buy = async (appid: number) => {
    api.steam.state.accounts[ANA] = { games: [{ ...played, appid }] };
    await sync();
  };
  const family = async (excluded = 0) => {
    const send = await collector(ana);
    await send("steamFamily", [
      {
        id: "18446744073709551615",
        name: "Pragas",
        observedAt: AT,
        members: [ANA, BIA].map((steamId) => ({ steamId, joinedAt: AT })),
      },
    ]);
    await send("steamFamilyApps", [
      { appId: 1, name: "Emprestado", capsule: null, owners: [BIA], excluded },
    ]);
  };

  it("reconhece a compra e mantém ou tira o jogo, como a pessoa escolheu", async () => {
    await add(1);
    await add(2);
    await buy(1);
    const bought = (await list()).items.find(({ appId }) => appId === 1)!;
    expect(bought.ownedSince).toBeGreaterThan(now() - 60);
    expect((await add(1)).status).toBe(200);
    await settings({ keepOwned: false });
    expect((await list()).items.map(({ appId }) => appId)).toEqual([2]);
    const { results } = await sql("SELECT app_id FROM user_wishes");
    expect(results).toEqual([{ app_id: 2 }]);
    expect((await add(1)).status).toBe(409);
  });

  it("jogo da família não conta como comprado", async () => {
    await add(1);
    await family();
    expect((await list()).items).toMatchObject([{ appId: 1, ownedSince: null, shared: true }]);
  });

  it("a família só vê a lista do site de quem aceitou", async () => {
    await family();
    await add(2, bia);
    await add(2);
    const shared = async (session = ana) => {
      const response = await api.site(session, "/api/family/wishlist");
      const { games } = (await response.json()) as { games: { wantedBy: string[] }[] };
      return games.map(({ wantedBy }) => [...wantedBy].sort());
    };
    expect(await shared()).toEqual([[ANA]]);
    expect(await shared(bia)).toEqual([[BIA]]);
    await settings({ shareFamily: true }, bia);
    expect(await shared()).toEqual([[ANA, BIA]]);
    expect(await shared(bia)).toEqual([[BIA]]);
  });
});

describe("pesquisa da Loja", () => {
  it("procura pelo nome e mostra só jogos", async () => {
    const find = async (q: string) => {
      const response = await api.site(ana, `/api/shop/find?q=${encodeURIComponent(q)}`);
      return [response.status, await response.json()] as const;
    };
    expect(await find(" Achado ")).toMatchObject([200, { games: [{ appId: 8301 }] }]);
    expect(api.steam.state.searched).toEqual(["Achado"]);
    expect(await find("nada")).toMatchObject([200, { games: [] }]);
    expect((await find("a"))[0]).toBe(400);
    expect((await api.site(ana, "/api/shop/game/5")).status).toBe(200);
    expect((await api.site(ana, "/api/shop/game/999")).status).toBe(404);
    api.steam.state.online = false;
    expect((await find("Achado"))[0]).toBe(502);
  });
});
