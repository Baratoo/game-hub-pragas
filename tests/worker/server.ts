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

/** Imita os três endereços da Steam usados pela API. */
export async function startFakeSteam() {
  const state = { valid: true, online: true, checks: 0, storeCalls: 0 };
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://steam");
    if (!state.online) return void response.writeHead(503).end();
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
    const { ids = [], query } = JSON.parse(url.searchParams.get("input_json") ?? "{}") as {
      ids?: { appid: number }[];
      query?: { filters: { tagids_must_match?: { tagids: number[] }[] } };
    };
    if (url.pathname === "/tags") {
      const tags = [{ tagid: 5, name: "Ação" }, { tagid: 6, name: "Aventura" }]; // prettier-ignore
      return void response.end(JSON.stringify({ response: { tags } }));
    }
    if (url.pathname === "/query") {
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
      return void response.end(JSON.stringify({ response: { store_items } }));
    }
    state.storeCalls += 1;
    // O jogo 999 não tem página na loja: a Steam simplesmente não o devolve.
    const found = ids.filter(({ appid }) => appid !== 999);
    const store_items = found.map(({ appid }) => ({
      appid,
      success: 1,
      type: appid === 72 ? 6 : 0,
      tagids: [appid * 10, 5, 6],
      name: `Jogo ${appid}`,
      basic_info: { short_description: " Uma sinopse. ", developers: [{ name: "Estúdio" }] },
      release: { steam_release_date: 1506693600 },
      reviews: { summary_filtered: { percent_positive: 96, review_count: 2000 } },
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
      },
    }));
    response.end(JSON.stringify({ response: { store_items } }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { state, base, close: () => server.close() };
}

export async function startApi() {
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
          STEAM_TAGS_URL: `${steam.base}/tags`,
        },
        secrets: { ALLOWED_STEAM_IDS: `${ANA}, ${BIA}` },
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
