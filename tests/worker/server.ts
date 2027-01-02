import { mkdirSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

import { createTestHarness } from "wrangler";

// Contas fictícias: nenhum dado real entra nos testes.
export const ANA = "76561190000000001";
export const BIA = "76561190000000002";
export const INTRUSO = "76561190000000009";
/** Número válido, mas sem perfil na Steam. */
export const FANTASMA = "76561190000000008";

type FakeGame = {
  appid: number;
  name?: string;
  playtime_forever?: number;
  playtime_2weeks?: number;
  rtime_last_played?: number;
};
/** Conta fictícia na API com chave. "private" imita quem fecha os detalhes do jogo. */
export type FakeAccount = {
  private?: boolean;
  /** Jogos que a Steam recusa mostrar, mesmo com o perfil aberto. */
  refused?: number[];
  games: FakeGame[];
  recent?: FakeGame[];
  /** Conquistas desbloqueadas: jogo → nome interno → data. */
  unlocked?: Record<number, Record<string, number>>;
};
export const KEY = "chave-ficticia";

/** Imita os endereços da Steam usados pela API. */
export async function startFakeSteam() {
  const state = {
    valid: true,
    online: true,
    checks: 0,
    storeCalls: 0,
    accounts: {} as Record<string, FakeAccount>,
    /** Chamadas com chave, na ordem: "Interface/Método jogo". */
    calls: [] as string[],
    /** Endereços recebidos: a chave nunca pode estar neles. */
    urls: [] as string[],
    keyValid: true,
    /** Buscas feitas na loja. */
    queries: [] as Record<string, unknown>[],
    /** Jogos em que a consulta de conquistas falha. */
    broken: [] as number[],
    /** Jogos em que a conquista A diz que a campanha terminou. */
    campaigns: [] as number[],
    /** Quantas conquistas, além de A, B e C, o jogo tem: E0, E1... */
    extra: {} as Record<number, number>,
    /** Listas de desejos públicas. Sem entrada, a Steam responde vazio, como na lista fechada. */
    wishlists: {} as Record<string, { appid: number; priority: number; date_added: number }[]>,
    /** Preço e desconto por jogo, em centavos. Sem entrada, a loja não informa o preço. */
    prices: {} as Record<number, [now: number, percent: number]>,
    /** Fim das promoções. null: a loja não informa. */
    dealEnd: null as number | null,
    /** Nomes pesquisados na loja. */
    searched: [] as string[],
    /** Anúncios por jogo. */
    news: {} as Record<number, object[]>,
  };
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://steam");
    if (!state.online) return void response.writeHead(503).end();
    state.urls.push(request.url ?? "");
    const send = (body: unknown, status = 200) =>
      void response.writeHead(status).end(JSON.stringify(body));
    const appid = Number(url.searchParams.get("appid"));
    if (url.pathname === "/api/IPlayerService/GetGameAchievements/v1/") {
      const english = url.searchParams.get("language") === "english";
      const ends = english && state.campaigns.includes(appid);
      const item = (internal_name: string, percent: string, hidden = false) => ({
        internal_name,
        localized_name: `Conquista ${internal_name}`,
        localized_desc:
          ends && internal_name === "A" ? "Complete the game." : hidden ? "" : "Descrição",
        icon: `${"a".repeat(40)}.jpg`,
        icon_gray: "../fora.jpg",
        hidden,
        player_percent_unlocked: percent,
      });
      return send({
        response: { achievements: [item("A", "80.5"), item("B", "2.1", true), item("C", "0.0")] },
      });
    }
    if (url.pathname === "/api/IWishlistService/GetWishlist/v1/") {
      return send({ response: { items: state.wishlists[url.searchParams.get("steamid") ?? ""] } });
    }
    if (url.pathname === "/api/ISteamNews/GetNewsForApp/v2/") {
      if (state.broken.includes(appid)) return send({}, 403);
      return send({ appnews: { appid, newsitems: state.news[appid] ?? [] } });
    }
    if (url.pathname === "/api/IStoreService/GetTagList/v1/") {
      return send({ response: { tags: [{ tagid: 5, name: "Aventura" }] } });
    }
    if (url.pathname === "/api/IStoreBrowseService/GetStoreCategories/v1/") {
      const categories = [
        { categoryid: 9, display_name: "Cooperativo" },
        { categoryid: 80, display_name: "#category_x" },
      ];
      return send({ response: { categories } });
    }
    if (url.pathname === "/app") {
      const id = url.searchParams.get("appids") ?? "";
      // Como a loja de verdade: a lista só vem dentro de "basic".
      const data = url.searchParams.get("filters") === "basic" ? { dlc: [801, 999] } : {};
      return send({ [id]: { success: true, data } });
    }
    if (url.pathname === "/api/IStoreQueryService/SearchSuggestions/v1/") {
      const input = JSON.parse(url.searchParams.get("input_json") ?? "{}") as {
        search_term: string;
      };
      state.searched.push(input.search_term);
      if (input.search_term === "nada") return send({ response: {} });
      const item = (appid: number, type = 0) => ({
        appid,
        type,
        name: `Achado ${appid}`,
        assets: { asset_url_format: `steam/apps/${appid}/${"$"}{FILENAME}`, header: "header.jpg" },
      });
      return send({ response: { store_items: [item(8301), item(8302, 4)] } });
    }
    if (url.pathname.startsWith("/api/")) {
      const method = url.pathname.split("/")[3];
      state.calls.push(appid ? `${method} ${appid}` : (method ?? ""));
      if (!state.keyValid || request.headers["x-webapi-key"] !== KEY) {
        return void response
          .writeHead(method === "GetPlayerAchievements" ? 403 : 401)
          .end("<html>");
      }
      if (method === "GetPlayerSummaries") {
        const players = (url.searchParams.get("steamids") ?? "").split(",").map((steamid) => ({
          steamid,
          personaname: `Perfil ${steamid.slice(-2)}`,
          avatarmedium: `https://avatars.steamstatic.com/${steamid}_medium.jpg`,
        }));
        return send({ response: { players } });
      }
      const account = state.accounts[url.searchParams.get("steamid") ?? ""];
      if (method === "GetSchemaForGame") {
        const stats = [
          { name: "kills", displayName: "Inimigos derrotados" },
          { name: "x_1", displayName: "" },
        ];
        return send({ game: { availableGameStats: { stats } } });
      }
      if (!account || account.private || account.refused?.includes(appid)) {
        return method?.startsWith("GetPlayer")
          ? send({ playerstats: { error: "Profile is not public", success: false } }, 403)
          : send({ response: {} });
      }
      if (method === "GetOwnedGames") {
        return send({ response: { game_count: account.games.length, games: account.games } });
      }
      if (method === "GetRecentlyPlayedGames") return send({ response: { games: account.recent } });
      if (method === "GetUserStatsForGame") {
        const stats = [
          { name: "kills", value: 12 },
          { name: "x_1", value: 3 },
        ];
        return send({ playerstats: { stats } });
      }
      if (state.broken.includes(appid)) return void response.writeHead(500).end();
      const unlocked = account.unlocked?.[appid];
      if (!unlocked) {
        return send({ playerstats: { error: "Requested app has no stats", success: false } }, 400);
      }
      const achievements = [
        "A",
        "B",
        "C",
        ...Array.from({ length: state.extra[appid] ?? 0 }, (_, index) => `E${index}`),
      ].map((apiname) => ({
        apiname,
        achieved: apiname in unlocked ? 1 : 0,
        unlocktime: unlocked[apiname] ?? 0,
      }));
      return send({ playerstats: { success: true, achievements } });
    }
    if (url.pathname === "/openid/login") {
      state.checks += 1;
      return void response.end(`ns:x\nis_valid:${state.valid}\n`);
    }
    if (url.pathname.startsWith("/profiles/")) {
      const id = url.pathname.split("/")[2] ?? "";
      return void response.end(
        id === FANTASMA
          ? "<response><error><![CDATA[The specified profile could not be found.]]></error></response>"
          : `<profile><steamID64>${id}</steamID64><steamID><![CDATA[Jogadora <b>]]></steamID></profile>`,
      );
    }
    if (url.pathname === "/id/convidada") {
      return void response.end(
        `<profile><steamID64>${INTRUSO}</steamID64><steamID><![CDATA[Convidada]]></steamID></profile>`,
      );
    }
    if (url.pathname.startsWith("/id/")) {
      return void response.end("<response><error>x</error></response>");
    }
    const {
      ids = [],
      query,
      data_request,
    } = JSON.parse(url.searchParams.get("input_json") ?? "{}") as {
      ids?: { appid: number }[];
      data_request?: { include_release?: boolean };
      query?: {
        sort: number;
        start: number;
        filters: {
          tagids_must_match?: { tagids: number[] }[];
          price_filters?: { min_discount_percent: number };
        };
      };
    };
    // Aba Loja: o primeiro é bom e está em promoção; cada um dos outros tem um defeito.
    const shopItem = (appid: number, changes: object = {}) => ({
      appid,
      type: 0,
      name: `Loja ${appid}`,
      tagids: [19, 21],
      assets: {
        asset_url_format: `steam/apps/${appid}/${"$"}{FILENAME}`,
        header: "header.jpg",
        library_hero: "hero.jpg",
      },
      reviews: { summary_filtered: { percent_positive: 90, review_count: 1000 } },
      release: { steam_release_date: Math.floor(Date.now() / 1000) - 86_400 },
      best_purchase_option: {
        final_price_in_cents: "7497",
        original_price_in_cents: "29990",
        discount_pct: 75,
        active_discounts: [{ discount_end_date: 2_000_000_000 }],
      },
      ...changes,
    });
    if (url.pathname === "/top") {
      const ranks = [
        { rank: 1, item: shopItem(8001, { is_free: true, best_purchase_option: undefined }) },
        { rank: 2, item: shopItem(8002, { type: 6 }) },
        { rank: 3, item: shopItem(8003) },
        { rank: 4 },
      ];
      return send({ response: { ranks } });
    }
    if (url.pathname === "/played") {
      const ranks = [
        { rank: 1, item: shopItem(8201, { is_free: true }) },
        { rank: 2, item: shopItem(8202, { type: 1 }) },
        { rank: 3, item: shopItem(8203) },
      ];
      return send({ response: { ranks } });
    }
    if (url.pathname === "/tags") {
      const tags = [{ tagid: 5, name: "Ação" }, { tagid: 6, name: "Aventura" }]; // prettier-ignore
      return void response.end(JSON.stringify({ response: { tags } }));
    }
    if (url.pathname === "/query") {
      state.queries.push({ sort: query?.sort ?? 0, start: query?.start ?? 0, ...query?.filters });
      // Sem gênero, a lista geral; com gênero, números que contam qual gênero foi pedido.
      const tag = query?.filters.tagids_must_match?.[0]?.tagids[0] ?? 900;
      const result = (appid: number, positive = 90, review_count = 1000, warnings?: number[]) => ({
        appid,
        name: `Sugestão ${appid}`,
        assets: { asset_url_format: `steam/apps/${appid}/${"$"}{FILENAME}`, header: "header.jpg" },
        reviews: { summary_filtered: { percent_positive: positive, review_count } },
        content_descriptorids: warnings,
      });
      const store_items = [
        result(70), // A Ana já tem.
        result(7000),
        result(tag * 10 + 1),
        result(tag * 10 + 2, 40),
        result(tag * 10 + 3, 100, 3),
        result(tag * 10 + 4, 90, 1000, [1, 3]),
      ];
      const first = 8100 + (query?.start ?? 0);
      const shop_items = [
        shopItem(first, { categories: { feature_categoryids: [22, 62] } }),
        shopItem(first + 1, { content_descriptorids: [3] }),
        shopItem(first + 2, { release: { steam_release_date: 1_506_693_600 } }),
        shopItem(first + 3, {
          reviews: { summary_filtered: { percent_positive: 40, review_count: 5000 } },
        }),
        shopItem(first + 4, { best_purchase_option: { final_price_in_cents: "5000" } }),
      ];
      // Só a aba Loja pede a data de lançamento na busca.
      const items = data_request?.include_release ? shop_items : store_items;
      return send({ response: { store_items: items } });
    }
    state.storeCalls += 1;
    // O jogo 999 não tem página na loja: a Steam simplesmente não o devolve.
    const found = ids.filter(({ appid }) => appid !== 999);
    const store_items = found.map(({ appid }) => ({
      appid,
      best_purchase_option: state.prices[appid] && {
        final_price_in_cents: String(state.prices[appid][0]),
        original_price_in_cents: "10000",
        discount_pct: state.prices[appid][1],
        active_discounts: state.dealEnd ? [{ discount_end_date: state.dealEnd }] : [],
      },
      success: 1,
      type: appid === 72 ? 6 : 0,
      tagids: [appid * 10, 5, 6],
      name: `Jogo ${appid}`,
      basic_info: { short_description: " Uma sinopse. ", developers: [{ name: "Estúdio" }] },
      release: { steam_release_date: 1506693600 },
      reviews: {
        summary_filtered: { percent_positive: 96, review_count: 2000, review_score_label: "Boas" },
      },
      content_descriptorids: appid === 73 ? [3] : [],
      trailers: {
        highlights: [
          {
            microtrailer: [
              { filename: `${appid}/1/abc/2/microtrailer.webm`, type: "video/webm" },
              { filename: "../fora.exe?x=.mp4", type: "video/mp4" },
            ],
          },
        ],
      },
      assets: {
        asset_url_format: `steam/apps/${appid}/\${FILENAME}?t=1`,
        header: "a1/header.jpg",
        library_hero: "b2/hero.jpg",
        library_capsule: "c3/capsule.jpg",
      },
      categories: { supported_player_categoryids: [9], feature_categoryids: [22, 80] },
      screenshots: { all_ages_screenshots: [{ filename: `steam/apps/${appid}/ss.jpg` }] },
    }));
    response.end(JSON.stringify({ response: { store_items } }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { state, base, close: () => server.close() };
}

/** "key" falso imita o servidor antes de alguém cadastrar a chave da Steam. */
export async function startApi({ key = true } = {}) {
  // O Worker exige a pasta do site, que só existe depois do build.
  mkdirSync("out", { recursive: true });
  const steam = await startFakeSteam();
  const server = createTestHarness({
    workers: [
      {
        configPath: "./wrangler.jsonc",
        vars: {
          STEAM_OPENID_URL: `${steam.base}/openid/login`,
          STEAM_PROFILE_URL: `${steam.base}/profiles/`,
          STEAM_STORE_URL: `${steam.base}/items`,
          STEAM_QUERY_URL: `${steam.base}/query`,
          STEAM_API_URL: `${steam.base}/api/`,
          STEAM_APP_URL: `${steam.base}/app`,
          STEAM_TOP_URL: `${steam.base}/top`,
          STEAM_PLAYED_URL: `${steam.base}/played`,
          STEAM_TAGS_URL: `${steam.base}/tags`,
        },
        secrets: { ALLOWED_STEAM_IDS: `${ANA}, ${BIA}`, ...(key && { STEAM_API_KEY: KEY }) },
      },
    ],
  });
  await server.listen();
  const worker = server.getWorker();
  await worker.applyD1Migrations("DB");
  const { url } = await server.listen();
  const origin = url.origin;

  const call = (path: string, init: RequestInit = {}) =>
    fetch(origin + path, { redirect: "manual", ...init });
  const cookieOf = (response: Response, name: string) =>
    response.headers
      .getSetCookie()
      .find((value) => value.startsWith(`${name}=`))
      ?.split(";")[0];

  /** Percorre a entrada e devolve a resposta final; "change" adultera a volta da Steam. */
  async function login(steamId: string, change: (params: URLSearchParams) => void = () => {}) {
    const start = await call("/api/auth/steam");
    const sent = new URL(start.headers.get("Location") ?? "").searchParams;
    const returnTo = sent.get("openid.return_to") ?? "";
    const back = new URL(returnTo);
    const id = `https://steamcommunity.com/openid/id/${steamId}`;
    const nonce = `${new Date().toISOString().slice(0, 19)}Z${Math.random()}`;
    for (const [key, value] of Object.entries({
      ns: "http://specs.openid.net/auth/2.0",
      mode: "id_res",
      op_endpoint: `${steam.base}/openid/login`,
      claimed_id: id,
      identity: id,
      return_to: returnTo,
      response_nonce: nonce,
      assoc_handle: "1",
      signed: "signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle",
      sig: "x",
    })) {
      back.searchParams.set(`openid.${key}`, value);
    }
    change(back.searchParams);
    const path = back.pathname + back.search;
    const loginCookie = cookieOf(start, "__Host-ghp_login") ?? "";
    const response = await call(path, { headers: { Cookie: loginCookie } });
    return { response, path, loginCookie, session: cookieOf(response, "__Host-ghp_session") };
  }

  /** Chamada feita pelo site, já autenticada. */
  const site = (session: string | undefined, path: string, method = "GET", body?: unknown) =>
    call(path, {
      method,
      headers: {
        Cookie: session ?? "",
        "Sec-Fetch-Site": "same-origin",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  const post = (path: string, body: unknown, token?: string) =>
    call(path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });

  const close = async () => {
    await server.close();
    steam.close();
  };
  return { steam, worker, call, login, site, post, close };
}

export type Api = Awaited<ReturnType<typeof startApi>>;
