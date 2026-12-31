// @vitest-environment node
// Família Steam: quem enxerga, o que se mistura e o que nunca se perde.
import { describe, expect, it } from "vitest";

import { ana, api, AT, bia, collector, game, settled, sql } from "./library-setup";
import { ANA, BIA } from "./server";

const LIA = "76561198000000077";
const GROUP = {
  id: "18446744073709551615",
  name: "Pragas",
  observedAt: AT,
  members: [ANA, LIA].map((steamId) => ({ steamId, joinedAt: AT - 1000 })),
};
const app = (appId: number, owners: string[], excluded = 0) => ({
  appId,
  name: `Jogo ${appId}`,
  capsule: "library_600x900.jpg",
  owners,
  excluded,
});
const family = async (session = ana) => (await api.site(session, "/api/family")).json();
type Shared = { appId: number; owners: string[]; excluded: number; minutes: number | null };

describe("família Steam", () => {
  it("mostra família, donos, cópias e tempo pessoal, com o número inteiro intacto", async () => {
    const send = await collector(ana);
    // Sem a loja, vale a capa que a própria família informou.
    api.steam.state.online = false;
    expect((await send("steamFamily", [GROUP])).status).toBe(200);
    expect((await send("steamFamilyApps", [app(1, [LIA]), app(2, [ANA, LIA])])).status).toBe(200);
    await send("steamFamilyPlaytime", [
      { appId: 1, minutes: 30, lastPlayedAt: AT },
      { appId: 2, minutes: 0, lastPlayedAt: null },
    ]);

    const body = await family();
    expect(body.family).toMatchObject({ name: "Pragas", observedAt: AT });
    expect(body.family.members.map((item: { me: boolean }) => item.me).sort()).toEqual([
      false,
      true,
    ]);
    expect(body.games).toHaveLength(2);
    expect(body.games[0]).toMatchObject({
      appId: 1,
      name: "Jogo 1",
      owners: [LIA],
      excluded: 0,
      minutes: 30,
      lastPlayedAt: AT,
      removed: false,
    });
    expect(body.games[0].capsuleUrl).toContain("/apps/1/library_600x900.jpg");
    expect((await sql("SELECT id FROM families")).results).toEqual([{ id: GROUP.id }]);
    // Emprestado não vira jogo da conta nem se mistura com os totais dela.
    expect(await game(1)).toBeUndefined();
  });

  it("busca nomes e avatares pela API oficial", async () => {
    await (
      await collector(ana)
    )("steamFamily", [GROUP]);
    await settled(async () => (await family()).family.members[1]?.name).toMatch(/^Perfil/);
    expect((await family()).family.members[1].avatarUrl).toMatch(/^https:\/\/avatars\.steamstatic/);
    expect(api.steam.state.calls.filter((call) => call === "GetPlayerSummaries")).toHaveLength(1);
  });

  it("quem não é membro não vê nem grava", async () => {
    const send = await collector(ana);
    await send("steamFamily", [GROUP]);
    await send("steamFamilyApps", [app(1, [LIA])]);
    expect(await family(bia)).toEqual({ family: null, games: [] });
    expect((await api.site(bia, "/api/games/1")).status).toBe(404);

    const other = await collector(bia, BIA);
    expect((await other("steamFamilyApps", [app(3, [BIA])])).status).toBe(400);
    expect((await other("steamFamily", [GROUP])).status).toBe(400);
    // Dizer que é membro apaga a biblioteca antiga em vez de mostrá-la.
    const forged = { ...GROUP, members: [...GROUP.members, { steamId: BIA, joinedAt: null }] };
    expect((await other("steamFamily", [forged])).status).toBe(200);
    expect((await family(bia)).games).toEqual([]);
  });

  it("reenviar não duplica, retira o que saiu e guarda o tempo conhecido", async () => {
    const send = await collector(ana);
    await send("steamFamily", [GROUP]);
    for (let i = 0; i < 2; i++) await send("steamFamilyApps", [app(1, [LIA]), app(2, [LIA])]);
    await send("steamFamilyPlaytime", [{ appId: 1, minutes: 30, lastPlayedAt: AT }]);
    await send("steamFamilyPlaytime", [{ appId: 1, minutes: null, lastPlayedAt: null }]);
    await send("steamFamilyApps", [app(1, [LIA])]);
    const { games } = await family();
    expect(games).toHaveLength(1);
    expect(games[0]).toMatchObject({ appId: 1, minutes: 30, lastPlayedAt: AT });
  });

  it("jogo bloqueado visto por um membro não some quando outro sincroniza", async () => {
    const both = { ...GROUP, members: [ANA, BIA].map((steamId) => ({ steamId, joinedAt: null })) };
    const fromAna = await collector(ana);
    const fromBia = await collector(bia, BIA);
    await fromAna("steamFamily", [both]);
    await fromAna("steamFamilyApps", [app(1, [ANA]), app(5, [ANA], 1), app(6, [ANA], 1)]);
    await fromBia("steamFamilyApps", [app(1, [ANA]), app(6, [BIA], 1)]);
    const blocked = ((await family()).games as Shared[]).filter((item) => item.excluded);
    expect(blocked.map((item) => [item.appId, item.owners.length])).toEqual([
      [5, 1],
      [6, 2],
    ]);
  });

  it("abre a página e guarda as escolhas de um jogo da família", async () => {
    const send = await collector(ana);
    await send("steamFamily", [GROUP]);
    await send("steamFamilyApps", [app(1, [LIA])]);
    expect((await api.site(ana, "/api/games/1")).status).toBe(200);
    const choice = { favorite: true, status: "want" };
    expect((await api.site(ana, "/api/games/1", "PUT", choice)).status).toBeLessThan(300);
    expect((await family()).games[0]).toMatchObject(choice);
    expect((await api.site(ana, "/api/games/9", "PUT", choice)).status).toBe(404);
  });

  it("sair da família tira o acesso e mantém as horas", async () => {
    const send = await collector(ana);
    await send("steamFamily", [GROUP]);
    await send("steamFamilyApps", [app(1, [LIA])]);
    await send("steamFamilyPlaytime", [{ appId: 1, minutes: 30, lastPlayedAt: AT }]);
    expect((await send("steamFamily", [])).status).toBe(200);
    expect(await family()).toEqual({ family: null, games: [] });
    expect((await sql("SELECT minutes FROM family_playtime")).results).toEqual([{ minutes: 30 }]);
  });

  it("recusa campos a mais, contas e arquivos inválidos", async () => {
    const send = await collector(ana);
    await send("steamFamily", [GROUP]);
    for (const [part, item] of [
      ["steamFamily", { ...GROUP, token: "x" }],
      ["steamFamily", { ...GROUP, id: 123 }],
      ["steamFamilyApps", { ...app(1, [LIA]), capsule: "../../x.jpg" }],
      ["steamFamilyApps", app(1, ["1"])],
      ["steamFamilyApps", app(1, [])],
      ["steamFamilyPlaytime", { appId: 1, minutes: -1, lastPlayedAt: null }],
    ] as const) {
      expect((await send(part, [item])).status).toBe(400);
    }
  });
});
