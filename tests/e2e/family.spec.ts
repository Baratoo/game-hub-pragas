import { expect, type Page, test } from "@playwright/test";

const now = Math.floor(Date.now() / 1000);
const member = (steamId: string, name: string, me = false) => ({
  steamId,
  name,
  avatarUrl: `https://avatars.steamstatic.com/${steamId}.jpg`,
  joinedAt: now - 9000,
  me,
});
const game = (appId: number, name: string, owners: string[], change = {}) => ({
  appId,
  name,
  imageUrl: null,
  capsuleUrl: "https://shared.akamai.steamstatic.com/capa.jpg",
  tags: [],
  kind: 0,
  owners,
  excluded: 0,
  minutes: 0,
  lastPlayedAt: null,
  favorite: false,
  status: null,
  removed: false,
  ...change,
});
const FAMILY = {
  family: {
    name: "Família fictícia",
    observedAt: now - 3600,
    members: [member("1", "Ana", true), member("2", "Bia"), member("3", "Caio")],
  },
  games: [
    game(1, "Aventura emprestada", ["2"], { minutes: 120, lastPlayedAt: now - 86400 }),
    game(2, "Corrida de todos", ["1", "2", "3"]),
    game(3, "Desafio bloqueado", ["2"], { excluded: 1 }),
  ],
};

const pc = (version: string | null) => ({
  id: 1,
  name: "PC",
  createdAt: 1,
  lastSeenAt: now,
  version,
});

async function open(
  page: Page,
  path: string,
  family: object | null = FAMILY,
  status = 200,
  devices: object[] = [],
) {
  await page.route("https://*.steamstatic.com/**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: "<svg xmlns='http://www.w3.org/2000/svg'/>",
    }),
  );
  await page.route("**/api/me", (route) =>
    route.fulfill({ json: { name: "Ana", steamId: "1", summary: {}, devices } }),
  );
  await page.route("**/api/sessions*", (route) =>
    route.fulfill({ json: { items: [], next: null } }),
  );
  const sync = {
    configured: true,
    attemptedAt: now,
    syncedAt: now,
    library: "ok",
    achievements: "ok",
    pendingAchievements: 0,
  };
  await page.route("**/api/local", (route) =>
    route.fulfill({ json: { games: [], events: [], sync } }),
  );
  await page.route("**/api/games/**", (route) =>
    route.fulfill({ json: { page: null, checkedAt: now, stale: false } }),
  );
  await page.route("**/api/games/*/achievements", (route) =>
    route.fulfill({
      json: { list: [], player: null, playerCheckedAt: null, stats: null, problem: null },
    }),
  );
  await page.route("**/api/family", (route) =>
    route.fulfill({ status, json: family ?? { family: null, games: [] } }),
  );
  await page.goto(path);
}
const names = (page: Page, list = "Jogos da família") =>
  page.getByRole("list", { name: list }).getByRole("heading", { level: 3 });

test("mostra a família, filtra por dono e guarda no endereço", async ({ page }) => {
  await open(page, "/familia");
  await expect(page.getByRole("heading", { level: 1, name: "Família Steam" })).toBeVisible();
  await expect(names(page)).toHaveText(["Aventura emprestada", "Corrida de todos"]);
  await expect(page.getByText("3 cópias", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /Caio/ }).click();
  await expect(names(page)).toHaveText(["Corrida de todos"]);
  await expect(page).toHaveURL(/dono=3/);
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await page.getByLabel("Mostrar").selectOption("bloqueados");
  await expect(names(page)).toHaveText(["Desafio bloqueado"]);
  await expect(page.getByText("A distribuidora não permite compartilhar")).toBeVisible();

  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
});

test("os jogos da família entram na Biblioteca e têm página", async ({ page }) => {
  await open(page, "/biblioteca");
  await expect(names(page, "Jogos")).toHaveText(["Aventura emprestada", "Corrida de todos"]);
  await expect(page.getByText("Da família: Bia")).toBeVisible();
  await page.getByRole("link", { name: "Aventura emprestada", exact: true }).click();
  await expect(page.getByText("Compartilhado pela família, por Bia")).toBeVisible();
  await expect(page.getByText("Uma cópia: só uma pessoa joga por vez.")).toBeVisible();
  await expect(page.getByText("Lido da Família Steam")).toBeVisible();
});

test("sem família, ensina a conectar; com leitura parada, avisa", async ({ page }) => {
  await open(page, "/familia", null, 200, [pc("0.4.0")]);
  await expect(page.getByRole("heading", { name: "Falta conectar a família" })).toBeVisible();
  await expect(page.getByText(/precisa do coletor/)).toHaveCount(0);
  await page.unrouteAll({ behavior: "ignoreErrors" });
  const old = { ...FAMILY, family: { ...FAMILY.family, observedAt: now - 10 * 86400 } };
  await open(page, "/familia", old);
  await expect(page.getByText(/Abra o coletor no computador/)).toBeVisible();
});

test("diz qual versão do coletor a tela precisa", async ({ page }) => {
  await open(page, "/familia", null, 200, [pc(null)]);
  await expect(page.getByText("Seu coletor precisa ser atualizado")).toBeVisible();
  await expect(page.getByText(/precisa do coletor 0\.3\.0 ou mais novo/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Baixar o coletor para Windows" })).toBeVisible();
  await page.goto("/computadores");
  await expect(page.getByText(/Versão antiga do coletor/)).toBeVisible();

  await page.unrouteAll({ behavior: "ignoreErrors" });
  await open(page, "/familia", null, 200, []);
  await expect(page.getByText("Falta instalar o coletor")).toBeVisible();
});

test("falha da família não impede a Biblioteca", async ({ page }) => {
  await open(page, "/biblioteca", {}, 500);
  await expect(page.getByRole("heading", { level: 1, name: "Biblioteca" })).toBeVisible();
  await expect(page.getByText("Não foi possível carregar os jogos")).toHaveCount(0);
  await open(page, "/familia", {}, 500);
  await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
});
