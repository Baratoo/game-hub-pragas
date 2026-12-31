import { expect, type Page, test } from "@playwright/test";

const at = new Date(2026, 4, 3, 20, 14).getTime() / 1000;
const game = (appId: number, change = {}) => ({
  appId,
  name: `Jogo fictício ${appId}`,
  imageUrl: null,
  steamLocal: { minutes: 600, lastPlayedAt: at, observedAt: at },
  collector: { sessions: 2, seconds: 5400, lastPlayedAt: at },
  family: null,
  installed: [],
  workshop: null,
  favorite: false,
  status: null,
  ...change,
});
const place = { computer: "PC da sala", sizeBytes: 5 * 1024 ** 3, license: "own" };

const me = {
  name: "Ana",
  steamId: "1",
  summary: { sessions: 0, games: 0, seconds: 0 },
  devices: [],
};
async function signedIn(page: Page) {
  await page.route("**/api/discover", (route) =>
    route.fulfill({ json: { banners: [], notGames: [], recommended: [], popular: [] } }),
  );
  await page.route("**/api/me", (route) => route.fulfill({ json: me }));
  await page.route("**/api/sessions*", (route) =>
    route.fulfill({ json: { items: [], next: null } }),
  );
}
const reply = (page: Page, json: unknown) =>
  page.route("**/api/local", (route) => route.fulfill({ json }));

test("mostra os dados do computador com a origem de cada tempo", async ({ page }) => {
  await signedIn(page);
  await reply(page, {
    games: [
      game(1, { installed: [place], workshop: { items: 3, subscribed: 3 } }),
      game(2, {
        name: "Um nome de jogo muito comprido ".repeat(4),
        installed: [{ ...place, license: "family" }],
        family: { firstUsedAt: at, lastUsedAt: at },
      }),
      game(3, {
        steamLocal: { minutes: null, lastPlayedAt: null, observedAt: at },
        collector: null,
      }),
      ...Array.from({ length: 20 }, (_, i) => game(10 + i)),
    ],
    events: [{ appId: 1, name: "Jogo fictício 1", kind: "uninstalled", at }],
  });
  await page.goto("/coleta");

  const installed = page.getByRole("region", { name: "Instalados agora" });
  await expect(installed.getByText("3 itens da Oficina instalados")).toBeVisible();
  await expect(installed.getByText("Licença da família")).toBeVisible();
  const times = page.getByRole("region", { name: "Tempo de jogo" });
  await expect(times.getByText("10 h", { exact: true }).first()).toBeVisible();
  await expect(times.getByText("1 h 30 min").first()).toBeVisible();
  await expect(times.getByText("Não informado")).toBeVisible();
  await times.getByRole("button", { name: "Mostrar os 23 jogos" }).click();
  // 23 jogos e o cabeçalho.
  await expect(times.getByRole("row")).toHaveCount(24);
  await expect(page.getByText("Desinstalou Jogo fictício 1")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
});

test("busca e filtra todos os jogos pelo estado", async ({ page }) => {
  await signedIn(page);
  await reply(page, {
    games: [
      game(1, { name: "Pokémon fictício", status: "finished" }),
      ...Array.from({ length: 40 }, (_, i) => game(10 + i, { favorite: i === 0 })),
    ],
    events: [],
  });
  await page.goto("/coleta");
  const all = page.getByRole("region", { name: "Todos os jogos" });
  await expect(all.getByRole("listitem")).toHaveCount(24);
  await all.getByRole("button", { name: "Mostrar mais jogos" }).click();
  await expect(all.getByRole("listitem")).toHaveCount(41);

  await all.getByLabel("Buscar jogo pelo nome").fill("pokemon");
  await expect(all.getByRole("listitem")).toHaveCount(1);
  await all.getByRole("button", { name: "Favoritos" }).click();
  await expect(all.getByText("Nenhum jogo com esta busca e este filtro.")).toBeVisible();
  await all.getByLabel("Buscar jogo pelo nome").fill("");
  await expect(all.getByRole("listitem")).toHaveCount(1);
  await all.getByRole("button", { name: "Finalizado" }).click();
  await expect(all.getByRole("heading", { name: "Pokémon fictício" })).toBeVisible();
});

test("orienta quem não entrou, quem não tem dados e quem está sem conexão", async ({ page }) => {
  await page.goto("/coleta");
  // Resposta real do Worker local, sem cookie.
  await expect(page.getByRole("link", { name: "Entrar com a Steam" })).toBeVisible();

  await signedIn(page);
  await page.route("**/api/local", (route) => route.abort());
  await page.reload();
  await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
  await reply(page, { games: [], events: [] });
  await page.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(page.getByText("Nada recebido ainda")).toBeVisible();
});

test("vai da visão geral à biblioteca e ao histórico, sem erros", async ({ page, isMobile }) => {
  const missing: string[] = [];
  page.on("response", (response) => response.status() >= 400 && missing.push(response.url()));
  await signedIn(page);
  await reply(page, { games: [game(1, { installed: [place] })], events: [] });
  const open = async (name: string) => {
    if (isMobile) await page.getByRole("button", { name: "Abrir ou recolher o menu" }).click();
    await page.getByRole("link", { name, exact: true }).click();
  };
  await page.goto("/");
  await expect(page.getByText("Nenhuma sessão ainda")).toBeVisible();
  await open("Biblioteca");
  await expect(page.getByRole("heading", { level: 1, name: "Biblioteca" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Instalados agora" })).toBeVisible();
  await open("Histórico");
  await expect(page.getByRole("heading", { level: 1, name: "Histórico" })).toBeVisible();
  expect(missing).toEqual([]);
});
