import { expect, type Page, test } from "./test";

// O que deixa o site mais confortável: rapidez, voltar ao mesmo lugar, toque e avisos.

const now = Math.floor(Date.now() / 1000);
const HOUR = 3600;
const game = (appId: number, change = {}) => ({
  appId,
  name: `Jogo fictício ${appId}`,
  imageUrl: null,
  capsuleUrl: null,
  owned: true,
  addedAt: null,
  program: false,
  tags: [],
  achievements: null,
  steamApi: { minutes: 600, recentMinutes: null, lastPlayedAt: now - 40 * HOUR },
  steamLocal: null,
  collector: null,
  family: null,
  installed: [],
  workshop: null,
  favorite: false,
  status: null,
  ...change,
});
const session = (id: number, appId: number, hoursAgo: number) => ({
  id,
  appId,
  name: `Jogo fictício ${appId}`,
  imageUrl: null,
  startedAt: now - hoursAgo * HOUR,
  endedAt: now - hoursAgo * HOUR + 1800,
  source: "live",
  endApprox: false,
});
const sync = {
  configured: false,
  attemptedAt: null,
  syncedAt: null,
  library: null,
  achievements: null,
  pendingAchievements: 0,
  pendingEndings: 0,
};
const offer = (appId: number) => ({
  appId,
  name: `Novidade ${appId}`,
  imageUrl: "https://shared.akamai.steamstatic.com/x.jpg",
  bannerUrl: "https://shared.akamai.steamstatic.com/b.jpg",
  tags: [],
  releasedAt: now - 86_400,
  reviews: { positive: 95, count: 5000 },
  free: false,
  price: { now: 5000, before: 10_000, percent: 50, endsAt: null },
});

/** Simula a API. Cada teste muda só o que precisa. */
async function signedIn(page: Page, answers: Record<string, () => unknown> = {}) {
  const asked: string[] = [];
  const all: Record<string, () => unknown> = {
    "/me": () => ({ name: "Ana", steamId: "1", summary: {}, devices: [] }),
    "/sessions": () => ({ items: [], next: null }),
    "/local": () => ({ games: [game(1)], events: [], removed: [], sync }),
    "/family": () => ({ family: null, games: [] }),
    "/family/group": () => ({ people: [], games: [] }),
    "/discover": () => ({ recommended: [] }),
    "/wishlist": () => ({
      items: [],
      alerts: [],
      settings: { keepOwned: true, shareFamily: false },
      pending: 0,
    }),
    "/news": () => ({ items: [], pending: 0 }),
    "/shop/new": () => ({ games: [800, 801, 802, 803, 804, 805, 806].map(offer), checkedAt: now }),
    ...answers,
  };
  await page.route("https://*.steamstatic.com/**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: "<svg xmlns='http://www.w3.org/2000/svg'/>",
    }),
  );
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname.replace("/api", "");
    asked.push(path);
    if (path.startsWith("/store/")) {
      const json = {
        about: "Sinopse fictícia.",
        tags: ["Ação"],
        developer: "Estúdio fictício",
        releasedAt: now,
        reviews: { positive: 95, count: 5000 },
        trailer: [],
        bannerUrl: null,
      };
      return route.fulfill({ json });
    }
    if (route.request().method() === "PUT" && path.startsWith("/wishlist/")) {
      const wish = { ...offer(Number(path.split("/")[2])), addedAt: now, checkedAt: null };
      return route.fulfill({
        json: {
          ...wish,
          game: null,
          lowest: null,
          dealSince: null,
          ownedSince: null,
          shared: false,
        },
      });
    }
    const json = all[path]?.();
    if (json === 401) return route.fulfill({ status: 401, json: { error: "login_required" } });
    return route.fulfill({ json: json ?? { games: [], checkedAt: now } });
  });
  return asked;
}
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("a Biblioteca abre sem esperar as sessões, e o Início sem esperar as sugestões", async ({
  page,
}) => {
  const asked = await signedIn(page);
  await page.goto("/biblioteca");
  await expect(page.getByRole("link", { name: "Jogo fictício 1", exact: true })).toBeVisible();
  expect(asked).not.toContain("/sessions");
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Continuar jogando" })).toBeVisible();
  expect(asked).not.toContain("/discover");
});

test("voltar do jogo mantém os filtros, as capas abertas e a altura da página", async ({
  page,
}) => {
  await signedIn(page, {
    "/local": () => ({
      games: Array.from({ length: 150 }, (_, index) => game(index + 1)),
      events: [],
      removed: [],
      sync,
    }),
  });
  await page.goto("/biblioteca?ordem=nome");
  const covers = page.getByRole("list", { name: "Jogos", exact: true }).getByRole("listitem");
  await page.getByRole("button", { name: "Mostrar mais jogos" }).click();
  await expect(covers).toHaveCount(120);
  const chosen = covers.nth(110).getByRole("link").first();

  for (const back of ["button", "browser"]) {
    await chosen.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(500);
    await chosen.click();
    await expect(page).toHaveURL(/\/jogo\?id=/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Jogo fictício");
    if (back === "browser") await page.goBack();
    else
      await page.getByRole("main").getByRole("link", { name: "Biblioteca", exact: true }).click();
    await expect(page).toHaveURL(/\/biblioteca\?ordem=nome$/);
    await expect(covers).toHaveCount(120);
    await expect
      .poll(async () => Math.abs((await page.evaluate(() => window.scrollY)) - before))
      .toBeLessThan(5);
  }
});

test("ao voltar para a aba, a sessão nova aparece sem recarregar", async ({ page }) => {
  let items = [session(1, 1, 30)];
  await page.clock.install();
  await signedIn(page, { "/sessions": () => ({ items, next: null }) });
  await page.goto("/historico");
  const list = page.getByRole("region", { name: "Sessões" });
  await expect(list.getByText("Jogo fictício 1").first()).toBeVisible();

  items = [session(2, 2, 1), ...items];
  await page.clock.fastForward(2 * 60_000);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(list.getByText("Jogo fictício 2").first()).toBeVisible();
  await expect(list.getByText("Carregando sessões…")).toHaveCount(0);
});

test("avisa que o coletor pode estar parado, e fechar vale para aquele silêncio", async ({
  page,
}) => {
  let lastSeenAt = now - 30 * HOUR;
  const device = () => ({ id: 7, name: "PC", createdAt: 1, lastSeenAt, version: "9.9.9" });
  await signedIn(page, {
    "/me": () => ({ name: "Ana", steamId: "1", summary: {}, devices: [device()] }),
    "/local": () => ({
      games: [
        game(1, { steamApi: { minutes: 60, recentMinutes: 60, lastPlayedAt: now - 8 * HOUR } }),
      ],
      events: [],
      removed: [],
      sync,
    }),
  });
  const notice = page.getByText("O coletor pode estar parado", { exact: true });
  await page.goto("/");
  await expect(notice).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver computadores" })).toHaveAttribute(
    "href",
    "/computadores",
  );
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: /^Fechar aviso: o coletor/ }).click();
  await expect(notice).toHaveCount(0);
  await page.goto("/historico");
  await expect(page.getByRole("heading", { level: 1, name: "Histórico" })).toBeVisible();
  await expect(notice).toHaveCount(0);

  // Ele voltou e parou de novo: é outro silêncio.
  lastSeenAt = now - 20 * HOUR;
  await page.reload();
  await expect(notice).toBeVisible();
  // Em dia, não há aviso.
  lastSeenAt = now - HOUR;
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Histórico" })).toBeVisible();
  await expect(notice).toHaveCount(0);
});

test("com a entrada vencida, o Histórico convida a entrar de novo", async ({ page }) => {
  await signedIn(page, { "/sessions": () => 401 });
  await page.goto("/historico");
  await expect(page.getByText("Sua entrada venceu", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "Entrar com a Steam" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Tentar de novo" })).toHaveCount(0);
});

test("no celular, as seis páginas ficam na barra de baixo", async ({ page, isMobile }) => {
  await signedIn(page);
  await page.goto("/biblioteca");
  const bar = page.getByRole("navigation", { name: "Principal" });
  const current = bar.getByRole("link", { name: "Biblioteca", exact: true });
  await expect(current).toHaveAttribute("aria-current", "page");
  const { y, height } = (await bar.boundingBox())!;
  const screen = page.viewportSize()!.height;
  if (!isMobile) return expect(y).toBeLessThan(70);
  expect(Math.round(y + height)).toBe(screen);
  await expect(bar.getByRole("link")).toHaveCount(6);
  // O fim da página não fica escondido atrás da barra.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const footer = (await page.getByRole("contentinfo").boundingBox())!;
  expect(footer.y + footer.height).toBeLessThanOrEqual(y + 1);
  await page.getByRole("button", { name: "Abrir o menu" }).click();
  await expect(page.getByRole("dialog").getByRole("link")).toHaveText(["Computadores"]);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("no toque, a capa da Loja mostra a prévia antes de ir para a Steam", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Só com toque");
  await signedIn(page);
  await page.goto("/");
  const list = page.getByRole("list", { name: "Mais lançamentos" });
  const name = (await list.locator("[title]").first().textContent())!;
  await list.getByRole("link").first().tap();
  const panel = page.getByRole("dialog", { name });
  await expect(panel).toContainText("Sinopse fictícia.");
  await expect(panel).toContainText(/R\$\s50,00/);
  await expect(panel.getByRole("link", { name: /^Ver na Steam/ })).toHaveAttribute(
    "href",
    /store\.steampowered\.com\/app\/80\d/,
  );
  await expect(panel.getByRole("link", { name: /^Ver na Steam/ })).toBeInViewport();
  // O menu do jogo abre por cima do painel, uma vez só.
  await panel.getByRole("button", { name: `Opções de ${name}` }).tap();
  const menu = page.getByRole("menu");
  await expect(menu).toHaveCount(1);
  await menu.getByRole("menuitem", { name: "Adicionar à lista de desejos" }).tap();
  await expect(menu).toHaveCount(0);
  await expect(panel.getByText("Na lista de desejos")).toBeVisible();
  expect(page.context().pages()).toHaveLength(1);
  await panel.getByRole("button", { name: "Fechar a prévia" }).tap();
  await expect(panel).toHaveCount(0);
});

test("endereço errado e página quebrada explicam o que fazer, em português", async ({ page }) => {
  const reports: unknown[] = [];
  await signedIn(page, { "/local": () => ({ games: 1, events: [], removed: [], sync }) });
  await page.route("**/api/errors", (route) => {
    reports.push(route.request().postDataJSON());
    return route.fulfill({ status: 204 });
  });
  expect((await page.goto("/nao-existe"))?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Página não encontrada");
  await expect(page.getByRole("link", { name: "Ir para o Início" })).toBeVisible();

  await page.goto("/biblioteca?busca=segredo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Esta página falhou");
  await expect(page.getByRole("button", { name: "Recarregar a página" })).toBeVisible();
  // O menu continua, para sair dali.
  await expect(page.getByRole("navigation", { name: "Principal" })).toBeVisible();
  await expect.poll(() => reports.length).toBe(1);
  expect(reports[0]).toMatchObject({ page: "/biblioteca" });
  expect(JSON.stringify(reports)).not.toContain("segredo");
});
