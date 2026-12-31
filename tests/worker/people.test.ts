// @vitest-environment node
import { createHash } from "node:crypto";

import { afterAll, afterEach, beforeAll, expect, it } from "vitest";

import { ANA, type Api, BIA, FANTASMA, INTRUSO, startApi } from "./server";

let api: Api;
beforeAll(async () => {
  api = await startApi();
}, 60_000);
afterAll(() => api?.close());
afterEach(() => {
  api.steam.state.online = true;
});

const add = (session: string | undefined, profile: unknown) =>
  api.site(session, "/api/people", "POST", { profile });
const remove = (session: string | undefined, steamId: string) =>
  api.site(session, `/api/people/${steamId}`, "DELETE");

it("libera, deixa entrar e corta na hora o site e o coletor", async () => {
  const ana = await api.login(ANA);
  expect((await api.login(INTRUSO)).session).toBeUndefined();

  const added = await add(ana.session, `  ${INTRUSO} `);
  expect(added.status).toBe(201);
  expect(await added.json()).toEqual({ steamId: INTRUSO, name: "Jogadora <b>" });
  expect(await (await api.site(ana.session, "/api/people")).json()).toEqual({
    people: [{ steamId: INTRUSO, name: "Jogadora <b>", joined: false }],
  });

  const guest = await api.login(INTRUSO);
  expect(await (await api.site(guest.session, "/api/me")).json()).toMatchObject({ admin: false });
  expect(await (await api.site(ana.session, "/api/me")).json()).toMatchObject({ admin: true });
  const challenge = createHash("sha256").update("s").digest("base64url");
  const body = { challenge, deviceName: "PC" };
  const { code } = await (await api.site(guest.session, "/api/pairing", "POST", body)).json();
  const paired = await api.post("/api/pairing/token", { code, verifier: "s" });
  const { token } = await paired.json();
  const sync = () => api.post("/api/sync/sessions", { steamId: INTRUSO, sessions: [] }, token);
  expect((await sync()).status).toBe(200);

  expect((await remove(ana.session, INTRUSO)).status).toBe(204);
  expect((await api.site(guest.session, "/api/me")).status).toBe(401);
  expect((await sync()).status).toBe(401);
  expect((await api.login(INTRUSO)).session).toBeUndefined();
  expect((await remove(ana.session, INTRUSO)).status).toBe(404);
});

it("quem foi liberado não libera, não lista e não remove ninguém", async () => {
  const ana = await api.login(ANA);
  await add(ana.session, INTRUSO);
  const guest = await api.login(INTRUSO);
  expect((await api.site(guest.session, "/api/people")).status).toBe(403);
  expect((await add(guest.session, "76561190000000007")).status).toBe(403);
  expect((await remove(guest.session, INTRUSO)).status).toBe(403);
  expect((await api.call("/api/people")).status).toBe(401);
  const crossSite = await api.call("/api/people", {
    method: "POST",
    headers: {
      Cookie: ana.session ?? "",
      "Sec-Fetch-Site": "cross-site",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ profile: "76561190000000007" }),
  });
  expect(crossSite.status).toBe(403);
  await remove(ana.session, INTRUSO);
});

it("aceita os links de perfil e não repete a mesma pessoa", async () => {
  const { session } = await api.login(BIA);
  for (const profile of [
    `https://steamcommunity.com/profiles/${INTRUSO}/`,
    "https://steamcommunity.com/id/convidada",
    "steamcommunity.com/id/convidada/?l=brazilian",
  ]) {
    expect((await add(session, profile)).status, profile).toBe(201);
  }
  const { people } = await (await api.site(session, "/api/people")).json();
  expect(people).toHaveLength(1);
  await remove(session, INTRUSO);
});

it("recusa o que não é perfil, perfil inexistente e os próprios responsáveis", async () => {
  const { session } = await api.login(ANA);
  const code = async (profile: unknown) => {
    const response = await add(session, profile);
    return `${response.status} ${(await response.json()).error}`;
  };
  for (const bad of [
    "",
    "123",
    "Magni",
    "https://site-falso.example/profiles/76561190000000007",
    "https://steamcommunity.com.site-falso.example/id/convidada",
    "https://steamcommunity.com/id/../../openid",
    "https://steamcommunity.com/profiles/123",
  ]) {
    expect(await code(bad), bad).toBe("400 invalid_profile");
  }
  expect(await code(7)).toBe("400 invalid_fields");
  expect(await code(FANTASMA)).toBe("404 profile_not_found");
  expect(await code("https://steamcommunity.com/id/ninguem")).toBe("404 profile_not_found");
  expect(await code(BIA)).toBe("409 already_admin");
  api.steam.state.online = false;
  expect(await code(INTRUSO)).toBe("502 steam_unavailable");
});

it("limita a lista a 20 pessoas", async () => {
  const { session } = await api.login(ANA);
  const ids = Array.from({ length: 21 }, (_, i) => `765611900000001${String(i).padStart(2, "0")}`);
  const statuses = [];
  for (const id of ids) statuses.push((await add(session, id)).status);
  expect(statuses).toEqual([...Array(20).fill(201), 409]);
});
