// @vitest-environment node
import { expect, it } from "vitest";

import { AT, ana, api, bia, played, read, settled, sql, sync } from "./library-setup";
import { ANA } from "./server";

const list = async (path: string) => (await api.site(ana, `/api/shop/${path}`)).json();
const ids = (data: { games: { appId: number }[] }) => data.games.map((game) => game.appId);
const pass = () => api.worker.scheduled({ cron: "*/10 * * * *" });

it("entrega ofertas com preço em centavos e descarta o que não serve", async () => {
  const data = await list("deals");
  // Fora: explícito (8101), mal avaliado (8103) e sem desconto (8104).
  expect(ids(data)).toEqual([8100, 8102]);
  expect(data.games[0]).toEqual({
    appId: 8100,
    name: "Loja 8100",
    imageUrl: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/8100/header.jpg",
    bannerUrl: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/8100/hero.jpg",
    tags: [19, 21],
    releasedAt: expect.any(Number),
    reviews: { positive: 90, count: 1000 },
    free: false,
    familySharing: true,
    price: { now: 7497, before: 29990, percent: 75, endsAt: 2_000_000_000 },
  });
  // Sem a marca da loja, o jogo não é dado como compartilhável.
  expect(data.games[1]).toMatchObject({ appId: 8102, familySharing: false });
  expect(api.steam.state.queries[0]).toMatchObject({ price_filters: { min_discount_percent: 20 } });
});

it("em alta traz só lançamentos recentes, e os mais vendidos seguem a ordem da Steam", async () => {
  // Fora: explícito e lançado em 2017. A avaliação não conta: a lista é da Steam.
  expect(ids(await list("new"))).toEqual([8100, 8103, 8104]);
  const top = await list("top");
  expect(ids(top)).toEqual([8001, 8003]);
  // Sem preço informado não é o mesmo que grátis.
  expect(top.games[0]).toMatchObject({ free: true, price: null });
});

it("mais jogados seguem a ordem da Steam, e jogos bestas pedem humor ou festa em grupo", async () => {
  // Fora: 8202, que é uma demonstração.
  expect(ids(await list("played"))).toEqual([8201, 8203]);
  expect(ids(await list("silly"))).toEqual([8100, 8102, 8104]);
  expect(api.steam.state.queries[0]).toMatchObject({
    tagids_must_match: [{ tagids: [4136] }, { tagids: [3843] }],
  });
});

it("usa a lista guardada, renova a velha e continua no ar sem a Steam", async () => {
  await list("deals");
  const asked = () => api.steam.state.queries.length;
  // O primeiro pedido lê um pedaço; os seguintes completam a lista e param.
  await settled(async () => ids(await list("deals")).length === 4).toBe(true);
  const before = asked();
  await list("deals");
  expect(asked()).toBe(before);

  await sql("UPDATE store_labels SET checked_at = 1000 WHERE kind = 'shop_deals_1'");
  api.steam.state.online = false;
  expect(await list("deals")).toMatchObject({ checkedAt: 1000 });
  expect((await api.site(ana, "/api/shop/new")).status).toBe(502);
  api.steam.state.online = true;
  await list("deals");
  await settled(async () => (await list("deals")).checkedAt > 1000).toBe(true);
});

it("a tarefa periódica renova um pedaço por vez, sem apagar os nomes dos gêneros", async () => {
  await sql(
    "INSERT INTO store_labels VALUES ('tags', '[[5,\"Ação\"]]', 1), ('categories', '[]', 1)",
  );
  // Sem a chave na fila de trabalho, sobra a loja.
  await sql("INSERT INTO steam_sync SELECT id, 9999999999, 9999999999, 'ok', 'ok' FROM users");
  const saved = async () =>
    (await sql("SELECT kind FROM store_labels WHERE kind GLOB 'shop_*'")).results.length;
  for (const total of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 11]) {
    await pass();
    expect(await saved()).toBe(total);
  }
  expect((await sql("SELECT items FROM store_labels WHERE kind = 'tags'")).results).toEqual([
    { items: '[[5,"Ação"]]' },
  ]);
});

it("busca por gêneros, valida o pedido e exige entrada", async () => {
  expect(ids(await list("search?tags=122,19"))).toEqual([8100, 8102, 8104]);
  expect(ids(await list("search?tags=122&deals=1"))).toEqual([8100, 8102, 8104]);
  expect(api.steam.state.queries).toMatchObject([
    { tagids_must_match: [{ tagids: [122] }, { tagids: [19] }] },
    { tagids_must_match: [{ tagids: [122] }], price_filters: { min_discount_percent: 20 } },
  ]);
  for (const bad of ["", "?tags=", "?tags=a", "?tags=1,2,3,4", "?tags=-1", "?tags=1%2C"]) {
    expect((await api.site(ana, `/api/shop/search${bad}`)).status).toBe(400);
  }
  expect((await api.site(ana, "/api/shop/outra")).status).toBe(404);
  for (const path of ["deals", "search?tags=1"]) {
    expect((await api.call(`/api/shop/${path}`)).status).toBe(401);
  }
  api.steam.state.online = false;
  expect((await api.site(ana, "/api/shop/search?tags=122")).status).toBe(502);
});

it("diz quais jogos a pessoa removeu, só para ela", async () => {
  api.steam.state.accounts[ANA] = { games: [played] };
  await sync();
  await sql(`INSERT INTO removed_games SELECT id, 100, ${AT} FROM users WHERE steam_id = '${ANA}'`);
  expect((await read()).removed).toEqual([100]);
  expect((await read(bia)).removed).toEqual([]);
});
