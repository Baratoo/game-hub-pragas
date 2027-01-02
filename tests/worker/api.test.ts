// @vitest-environment node
import { createHash } from "node:crypto";

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ANA, type Api, BIA, INTRUSO, startApi } from "./server";

let api: Api;
beforeAll(async () => {
  api = await startApi();
}, 60_000);
afterAll(() => api?.close());
afterEach(() => {
  api.steam.state.valid = true;
  api.steam.state.online = true;
});

const START = 1_790_000_000;
const jogo = (change: Record<string, unknown> = {}) => ({
  appId: 10,
  name: "Jogo Teste",
  startedAt: START,
  endedAt: START + 3600,
  source: "history",
  endApprox: false,
  ...change,
});

async function pair(session: string | undefined, deviceName = "Meu PC") {
  const verifier = "segredo-do-coletor";
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const approved = await api.site(session, "/api/pairing", "POST", { challenge, deviceName });
  const { code } = await approved.json();
  return { code, verifier };
}
async function pairedToken(session: string | undefined) {
  const response = await api.post("/api/pairing/token", await pair(session));
  return (await response.json()) as { token: string; steamId: string };
}
const items = async (session: string | undefined) =>
  (await (await api.site(session, "/api/sessions")).json()).items;

describe("entrada com a Steam", () => {
  it("entra, mostra os próprios dados e sai de verdade", async () => {
    const { response, session } = await api.login(ANA);
    expect(response.headers.get("Location")).toBe("/");
    expect(response.headers.getSetCookie()[0]).toMatch(/HttpOnly; Secure; SameSite=Lax/);

    const me = await api.site(session, "/api/me");
    expect(me.headers.get("Cache-Control")).toBe("no-store");
    expect(await me.json()).toMatchObject({ steamId: ANA, name: "Jogadora <b>", devices: [] });

    expect((await api.site(session, "/api/auth/logout", "POST")).status).toBe(204);
    expect((await api.site(session, "/api/me")).status).toBe(401);
  });

  it("renova a entrada de quem usa o site, no máximo uma vez por dia", async () => {
    const { session } = await api.login(ANA);
    const { DB } = (await api.worker.getEnv()) as { DB: D1Like };
    const expiry = async () =>
      (await DB.prepare("SELECT MAX(expires_at) AS at FROM web_sessions").all()).results[0] as {
        at: number;
      };
    const day = 86_400;
    // Recém-entrou: nada a renovar.
    expect((await api.site(session, "/api/me")).headers.getSetCookie()).toEqual([]);

    await DB.prepare(`UPDATE web_sessions SET expires_at = expires_at - ${2 * day}`).run();
    const { at: before } = await expiry();
    const renewed = (await api.site(session, "/api/me")).headers.getSetCookie();
    expect(renewed).toHaveLength(1);
    // O mesmo cookie, com mais 30 dias e as mesmas proteções.
    expect(renewed[0]).toContain(`${session};`);
    expect(renewed[0]).toMatch(/HttpOnly; Secure; SameSite=Lax; Max-Age=2592000/);
    expect((await expiry()).at).toBeGreaterThanOrEqual(before + 2 * day - 5);
    expect((await api.site(session, "/api/me")).headers.getSetCookie()).toEqual([]);

    // Entrada vencida não volta a valer.
    await DB.prepare("UPDATE web_sessions SET expires_at = 1").run();
    const late = await api.site(session, "/api/me");
    expect(late.status).toBe(401);
    expect(late.headers.getSetCookie()).toEqual([]);
  });

  it("recusa quem está fora da lista", async () => {
    const { response, session } = await api.login(INTRUSO);
    expect(response.headers.get("Location")).toBe("/?erro=not_allowed");
    expect(session).toBeUndefined();
  });

  it("recusa uma resposta que a Steam não reconhece", async () => {
    api.steam.state.valid = false;
    const { response, session } = await api.login(ANA);
    expect(response.headers.get("Location")).toBe("/?erro=invalid_login");
    expect(session).toBeUndefined();
  });

  it("recusa repetir a mesma resposta e usar em outro navegador", async () => {
    const { path, loginCookie } = await api.login(ANA);
    const again = await api.call(path, { headers: { Cookie: loginCookie } });
    expect(again.headers.get("Location")).toBe("/?erro=invalid_login");
    const elsewhere = await api.call(path);
    expect(elsewhere.headers.get("Location")).toBe("/?erro=invalid_login");
  });

  it.each<[string, (params: URLSearchParams) => void]>([
    ["outro endereço de volta", (p) => p.set("openid.return_to", "https://site-falso.example/")],
    ["outro servidor", (p) => p.set("openid.op_endpoint", "https://site-falso.example/login")],
    ["identidade de outro site", (p) => p.set("openid.claimed_id", `https://x.example/${ANA}`)],
    ["identidades diferentes", (p) => p.set("openid.identity", p.get("openid.identity") + "0")],
    ["campo repetido", (p) => p.append("openid.claimed_id", p.get("openid.claimed_id") ?? "")],
    ["conta fora da assinatura", (p) => p.set("openid.signed", "op_endpoint,return_to")],
    ["resposta antiga", (p) => p.set("openid.response_nonce", "2020-01-01T00:00:00Zx")],
    ["entrada cancelada", (p) => p.set("openid.mode", "cancel")],
  ])("recusa sem consultar a Steam: %s", async (_caso, change) => {
    const before = api.steam.state.checks;
    const { response, session } = await api.login(ANA, change);
    expect(response.headers.get("Location")).toBe("/?erro=invalid_login");
    expect(session).toBeUndefined();
    expect(api.steam.state.checks).toBe(before);
  });

  it("avisa quando a Steam está fora do ar", async () => {
    api.steam.state.online = false;
    const { response } = await api.login(ANA);
    expect(response.headers.get("Location")).toBe("/?erro=steam_unavailable");
  });

  it("só volta para páginas conhecidas do site", async () => {
    const saved = async (next: string) =>
      (
        await api.call(`/api/auth/steam?next=${encodeURIComponent(next)}`)
      ).headers.getSetCookie()[0];
    expect(await saved("/conectar?porta=5000")).toContain("conectar");
    expect(await saved("//site-falso.example")).not.toContain("falso");
    expect(await saved("/conectar?x=\r\nSet-Cookie: a=b")).not.toContain("a=b");
  });
});

describe("proteção da API", () => {
  it("exige entrada em toda rota pessoal", async () => {
    for (const path of ["/api/me", "/api/sessions"]) {
      expect((await api.call(path)).status).toBe(401);
    }
    expect((await api.post("/api/sync/sessions", {})).status).toBe(401);
    expect((await api.post("/api/sync/sessions", {}, "a".repeat(43))).status).toBe(401);
  });

  it("recusa alterações vindas de outro site", async () => {
    const { session } = await api.login(ANA);
    const response = await api.call("/api/auth/logout", {
      method: "POST",
      headers: { Cookie: session ?? "", "Sec-Fetch-Site": "cross-site" },
    });
    expect(response.status).toBe(403);
    expect((await api.site(session, "/api/me")).status).toBe(200);
  });

  it("recebe a falha do navegador só de quem entrou, com os campos previstos", async () => {
    const { session } = await api.login(ANA);
    const good = { page: "/biblioteca", message: "x is not a function", stack: "" };
    const send = async (from: string | undefined, body: unknown) =>
      (await api.site(from, "/api/errors", "POST", body)).status;
    expect(await send(session, good)).toBe(204);
    expect(await send(undefined, good)).toBe(401);
    expect(await send(session, { ...good, extra: 1 })).toBe(400);
    expect(await send(session, { ...good, message: 1 })).toBe(400);
    expect(await send(session, { ...good, stack: "x".repeat(20_000) })).toBe(413);
  });

  it("recusa rota e cursor inválidos", async () => {
    const { session } = await api.login(ANA);
    expect((await api.site(session, "/api/nada")).status).toBe(404);
    expect((await api.site(session, "/api/sessions?before=x")).status).toBe(400);
  });
});

describe("pareamento do coletor", () => {
  it("usa o código uma única vez e só com o segredo original", async () => {
    const { session } = await api.login(ANA);
    const good = await pair(session);
    const first = await api.post("/api/pairing/token", good);
    expect(first.status).toBe(201);
    expect(await first.json()).toMatchObject({ steamId: ANA });
    expect((await api.post("/api/pairing/token", good)).status).toBe(400);

    const stolen = await pair(session);
    const wrong = await api.post("/api/pairing/token", { ...stolen, verifier: "outro" });
    expect(wrong.status).toBe(400);
    expect((await api.post("/api/pairing/token", stolen)).status).toBe(400);
  });

  it("recusa código vencido", async () => {
    const { session } = await api.login(ANA);
    const late = await pair(session);
    const { DB } = (await api.worker.getEnv()) as { DB: D1Like };
    await DB.prepare("UPDATE pairing_codes SET expires_at = 1").run();
    expect((await api.post("/api/pairing/token", late)).status).toBe(400);
  });

  it("guarda a versão que o coletor informa e ignora texto estranho", async () => {
    const { session } = await api.login(ANA);
    const { token } = await pairedToken(session);
    const contact = async (agent: string) => {
      const response = await api.call("/api/sync/sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "User-Agent": agent,
        },
        body: JSON.stringify({ steamId: ANA, sessions: [] }),
      });
      expect(response.status).toBe(200);
      return (await (await api.site(session, "/api/me")).json()).devices.at(-1).version;
    };
    expect(await contact("GameHubColetor/0.4.0")).toBe("0.4.0");
    expect(await contact("GameHubColetor/<b>1.0.0</b>")).toBeNull();
    expect(await contact("GameHubColetor")).toBeNull();
  });

  it("guarda só o resumo do token e permite revogar", async () => {
    const { session } = await api.login(ANA);
    const { token } = await pairedToken(session);
    const { DB } = (await api.worker.getEnv()) as { DB: D1Like };
    const rows = await DB.prepare("SELECT * FROM devices").all();
    expect(JSON.stringify(rows.results)).not.toContain(token);

    const { devices } = await (await api.site(session, "/api/me")).json();
    const id = devices.at(-1).id;
    const other = await api.login(BIA);
    expect((await api.site(other.session, `/api/devices/${id}`, "DELETE")).status).toBe(404);
    expect((await api.site(session, `/api/devices/${id}`, "DELETE")).status).toBe(204);
    const sync = await api.post("/api/sync/sessions", { steamId: ANA, sessions: [] }, token);
    expect(sync.status).toBe(401);
  });
});

describe("sincronização", () => {
  it("não duplica, atualiza o fim e isola cada pessoa", async () => {
    const ana = await api.login(ANA);
    const bia = await api.login(BIA);
    const pcAna = await pairedToken(ana.session);
    const pcBia = await pairedToken(bia.session);
    const send = (pc: { token: string; steamId: string }, ...sessions: unknown[]) =>
      api.post("/api/sync/sessions", { steamId: pc.steamId, sessions }, pc.token);

    expect(await (await send(pcAna, jogo())).json()).toEqual({ received: 1, changed: 1 });
    expect(await (await send(pcAna, jogo())).json()).toEqual({ received: 1, changed: 0 });
    // A mesma sessão vista pela coleta contínua, já maior.
    await send(pcAna, jogo({ endedAt: START + 7200, source: "live" }));
    // O mesmo jogo em horário sobreposto não é outra sessão.
    await send(pcAna, jogo({ startedAt: START + 60, endedAt: START + 5000 }));
    // Uma versão mais curta não encolhe o que já existe.
    await send(pcAna, jogo({ endedAt: START + 10 }));

    const mine = await items(ana.session);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ appId: 10, startedAt: START, endedAt: START + 7200 });

    expect(await items(bia.session)).toEqual([]);
    await send(pcBia, jogo({ appId: 20, name: null }));
    expect(await items(bia.session)).toHaveLength(1);
    expect(await items(ana.session)).toHaveLength(1);
  });

  it("recusa lote de outra conta, campo extra e valores impossíveis", async () => {
    const { session } = await api.login(ANA);
    const { token } = await pairedToken(session);
    const status = async (body: unknown) =>
      (await api.post("/api/sync/sessions", body, token)).status;

    expect(await status({ steamId: BIA, sessions: [jogo()] })).toBe(409);
    for (const bad of [
      jogo({ commandLine: "C:/x" }),
      jogo({ endedAt: START }),
      jogo({ endedAt: START + 90_000 }),
      jogo({ startedAt: 4_000_000_000, endedAt: 4_000_000_100 }),
      jogo({ appId: 0 }),
      jogo({ appId: "10" }),
      jogo({ source: "manual" }),
      jogo({ name: "x".repeat(201) }),
      null,
    ]) {
      expect(await status({ steamId: ANA, sessions: [bad] })).toBe(400);
    }
    expect(await status({ steamId: ANA, sessions: Array(101).fill(jogo()) })).toBe(400);
  });

  it("pagina sem repetir nem pular", async () => {
    const { session } = await api.login(BIA);
    const { token } = await pairedToken(session);
    // Mais que uma página, em envios do tamanho máximo.
    for (let part = 0; part < 6; part += 1) {
      const sessions = Array.from({ length: 100 }, (_, index) => {
        const i = part * 100 + index;
        const startedAt = START + 100_000 + 200 * (i >> 1);
        return jogo({ appId: 30 + (i % 2), startedAt, endedAt: startedAt + 100 });
      });
      const sent = await api.post("/api/sync/sessions", { steamId: BIA, sessions }, token);
      expect(sent.status).toBe(200);
    }

    const seen: number[] = [];
    let pages = 0;
    let next: string | null = null;
    do {
      const query: string = next ? `?before=${next}` : "";
      const page = await (await api.site(session, `/api/sessions${query}`)).json();
      seen.push(...page.items.map((item: { id: number }) => item.id));
      next = page.next;
      pages += 1;
    } while (next);
    expect(pages).toBe(2);
    expect(new Set(seen).size).toBe(seen.length);
    const me = await (await api.site(session, "/api/me")).json();
    expect(seen.length).toBe(me.summary.sessions);
  });

  it("busca de uma vez as capas de todos os jogos de um envio", async () => {
    const { session } = await api.login(ANA);
    const { token } = await pairedToken(session);
    const ids = [201, 202, 203, 204, 205, 206, 999];
    const sessions = ids.map((appId, i) => {
      const startedAt = START + 8e5 + i * 200;
      return jogo({ appId, name: null, startedAt, endedAt: startedAt + 90 });
    });
    const calls = api.steam.state.storeCalls;
    await api.post("/api/sync/sessions", { steamId: ANA, sessions }, token);

    const covers = async () => {
      const mine: { appId: number; imageUrl: string | null }[] = await items(session);
      return new Map(mine.map((item) => [item.appId, item.imageUrl]));
    };
    await vi.waitFor(async () => {
      const found = await covers();
      expect(ids.filter((id) => found.get(id))).toEqual([201, 202, 203, 204, 205, 206]);
    });
    expect((await covers()).get(999)).toBeNull();
    expect(api.steam.state.storeCalls).toBe(calls + 1);
  });

  it("a tarefa diária completa jogos e apaga acessos vencidos", async () => {
    const { session } = await api.login(ANA);
    const { token } = await pairedToken(session);
    const sessions = [
      jogo({ appId: 50, name: null, startedAt: START + 9e5, endedAt: START + 9e5 + 90 }),
    ];
    await api.post("/api/sync/sessions", { steamId: ANA, sessions }, token);
    const { DB } = (await api.worker.getEnv()) as { DB: D1Like };
    await DB.prepare("UPDATE login_nonces SET expires_at = 1").run();

    expect(await api.worker.scheduled({ cron: "17 9 * * *" })).toMatchObject({ outcome: "ok" });
    const [game] = (await items(session)).filter((item: { appId: number }) => item.appId === 50);
    expect(game).toMatchObject({ name: "Jogo 50" });
    expect(game.imageUrl).toBe(
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/50/a1/header.jpg?t=1",
    );
    expect((await DB.prepare("SELECT * FROM login_nonces").all()).results).toEqual([]);
  });
});

type D1Like = {
  prepare(sql: string): { run(): Promise<unknown>; all(): Promise<{ results: unknown[] }> };
};
