import { expect, type Page, test } from "@playwright/test";

const start = new Date(2026, 4, 3, 20, 14).getTime() / 1000;
const item = (id: number, change = {}) => ({
  id,
  appId: 10 + id,
  name: `Jogo fictício ${id}`,
  imageUrl: null,
  startedAt: start - id * 90_000,
  endedAt: start - id * 90_000 + 5_400,
  source: "live",
  endApprox: false,
  ...change,
});

const game = (appId: number) => ({
  appId,
  name: `Jogo fictício ${appId}`,
  imageUrl: null,
  capsuleUrl: null,
  owned: null,
  program: false,
  tags: [],
  achievements: null,
  steamApi: null,
  steamLocal: { minutes: 90, lastPlayedAt: start - appId, observedAt: start },
  collector: null,
  family: null,
  installed: [],
  workshop: null,
  favorite: false,
  status: null,
});
const sync = {
  configured: false,
  attemptedAt: null,
  syncedAt: null,
  library: null,
  achievements: null,
  pendingAchievements: 0,
};
const store = (appId: number, name: string) => ({
  appId,
  name,
  imageUrl: "https://shared.akamai.steamstatic.com/x.jpg",
  positive: 95,
});

/** Simula a API: os testes do navegador nunca usam contas reais. */
async function signedIn(page: Page) {
  // As capas também não saem para a internet.
  await page.route("https://*.steamstatic.com/**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: "<svg xmlns='http://www.w3.org/2000/svg'/>",
    }),
  );
  await page.route("**/api/local", (route) =>
    route.fulfill({ json: { games: [game(10), game(11), game(12)], events: [], sync } }),
  );
  await page.route("**/api/store/*", (route) =>
    route.fulfill({
      json: {
        about: `Sinopse do jogo ${route.request().url().split("/").at(-1)}.`,
        tags: ["Ação", "Mundo Aberto"],
        developer: "Estúdio fictício",
        releasedAt: 1506693600,
        reviews: { positive: 96, count: 2000 },
        trailer: [],
      },
    }),
  );
  await page.route("**/api/discover", (route) =>
    route.fulfill({
      json: {
        banners: [{ appId: 11, imageUrl: "https://shared.akamai.steamstatic.com/b.jpg" }],
        notGames: [10],
        recommended: [
          { because: { appId: 12, name: "Jogo fictício 12" }, games: [store(500, "Parecido 500")] },
        ],
        popular: Array.from({ length: 12 }, (_, i) => store(600 + i, `Popular ${600 + i}`)),
      },
    }),
  );
  await page.route("**/api/family", (route) =>
    route.fulfill({ json: { family: null, games: [] } }),
  );
  await page.route("**/api/me", (route) =>
    route.fulfill({
      json: {
        name: "Ana",
        steamId: "1",
        summary: { sessions: 3, games: 3, seconds: 16_200 },
        devices: [
          { id: 7, name: "PC da sala", createdAt: start, lastSeenAt: start, version: null },
        ],
      },
    }),
  );
  await page.route("**/api/sessions*", (route) =>
    route.fulfill({
      json: route.request().url().includes("before=")
        ? { items: [item(2, { endApprox: true, source: "history" })], next: null }
        : {
            items: [item(0), item(1, { name: "Um nome de jogo muito comprido ".repeat(4) })],
            next: "1-1",
          },
    }),
  );
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("quem não entrou vê o convite, em português", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");

  await expect(page).toHaveTitle("Game Hub Pragas");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("heading", { level: 1, name: "Game Hub Pragas" })).toBeVisible();
  // Resposta real do Worker local: sem cookie, a API recusa e a tela oferece a entrada.
  await expect(page.getByRole("link", { name: "Entrar com a Steam" })).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("o site publicado leva as proteções do navegador", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
});

test("a visão geral mostra o que continuar, retomar e descobrir", async ({ page }) => {
  await signedIn(page);
  await page.goto("/");

  // O programa (10) foi o último aberto, mas o destaque é o último jogo.
  const last = page.getByRole("region", { name: "Continuar jogando" });
  await expect(last.getByText("Um nome de jogo muito comprido").first()).toBeVisible();
  await expect(last.getByRole("link", { name: /^Jogar/ })).toHaveAttribute(
    "href",
    "steam://run/11",
  );

  const resume = page.getByRole("region", { name: "Retomar" }).getByRole("listitem");
  await expect(resume).toHaveCount(1);
  await expect(resume.getByRole("link", { name: "Jogo fictício 12", exact: true })).toHaveAttribute(
    "href",
    "/jogo?id=12",
  );

  const similar = page.getByRole("list", { name: "Parecidos com Jogo fictício 12" });
  await expect(similar.getByRole("link")).toHaveAttribute(
    "href",
    "https://store.steampowered.com/app/500",
  );
  await expect(page.getByRole("region", { name: "Descobrir" })).toContainText("Popular 600");
  // Números de sessões ficam no Histórico.
  await expect(page.getByRole("region", { name: "Atividade" })).toHaveCount(0);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("as setas passam a fileira de jogos e param no fim", async ({ page }) => {
  await signedIn(page);
  await page.goto("/");
  const shelf = page.getByRole("region", { name: "Descobrir" });
  const next = shelf.getByRole("button", { name: "Avançar: Jogos para descobrir" });
  const back = shelf.getByRole("button", { name: "Voltar: Jogos para descobrir" });
  const last = shelf.getByRole("link", { name: /Popular 611/ });
  await expect(back).toHaveAttribute("aria-disabled", "true");
  await expect(last).not.toBeInViewport();

  const pages = Number((await shelf.getByText(/^Página 1 de/).textContent())?.split(" ").at(-1));
  expect(pages).toBeGreaterThan(1);
  for (let current = 2; current <= pages; current++) {
    await next.click();
    await expect(shelf.getByText(`Página ${current} de ${pages}`)).toBeAttached();
  }
  await expect(last).toBeInViewport({ ratio: 0.9 });
  await expect(next).toHaveAttribute("aria-disabled", "true");
  await back.focus();
  await page.keyboard.press("Enter");
  await expect(shelf.getByText(`Página ${pages - 1} de ${pages}`)).toBeAttached();
  await expect(next).toHaveAttribute("aria-disabled", "false");
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  // Uma fileira que cabe inteira não mostra setas.
  await expect(page.getByRole("button", { name: /Parecidos com/ })).toHaveCount(0);
});

test("a capa se expande com o mouse e mostra sinopse e gêneros", async ({ page, isMobile }) => {
  await signedIn(page);
  await page.goto("/");
  const hero = page.getByRole("region", { name: "Continuar jogando" });
  await expect(hero.getByText("Sinopse do jogo 11.")).toBeVisible();
  await expect(hero.getByRole("list", { name: "Gêneros" })).toContainText("Mundo Aberto");
  test.skip(isMobile, "No toque, a capa é só um link.");

  const showcase = page.locator('[data-slot="showcase"]');
  const resume = page.getByRole("region", { name: "Retomar" });
  await resume.getByRole("link", { name: "Jogo fictício 12", exact: true }).hover();
  await expect(showcase).toContainText("Sinopse do jogo 12.");
  await expect(showcase).toContainText("Estúdio fictício, lançado em 2017");
  await expect(showcase.getByRole("link", { name: "Jogar" })).toHaveAttribute(
    "href",
    "steam://run/12",
  );
  await expect(showcase).toBeInViewport({ ratio: 1 });
  await page.mouse.move(0, 0);
  await expect(showcase).toHaveCount(0);

  // Na sugestão da loja, a capa expandida leva ao mesmo lugar que o link.
  await page.getByRole("link", { name: /Parecido 500/ }).hover();
  await expect(showcase).toContainText("Sinopse do jogo 500.");
  await expect(showcase.getByRole("link", { name: "Ver na Steam" })).toHaveAttribute(
    "href",
    "https://store.steampowered.com/app/500",
  );
  await page.keyboard.press("Escape");
  await expect(showcase).toHaveCount(0);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("favorita e finaliza um jogo, e desfaz quando o servidor recusa", async ({ page }) => {
  await signedIn(page);
  const saved: unknown[] = [];
  let online = true;
  await page.route("**/api/games/12", (route) => {
    if (!online) return route.fulfill({ status: 500, json: { error: "internal" } });
    saved.push(route.request().postDataJSON());
    return route.fulfill({ status: 204 });
  });
  await page.goto("/");
  await expect(page.getByText("Nenhum favorito ainda")).toBeVisible();

  const resume = page.getByRole("region", { name: "Retomar" });
  await resume.getByRole("button", { name: "Favoritar Jogo fictício 12" }).click();
  const favorites = page.getByRole("region", { name: "Favoritos" });
  await expect(favorites.getByRole("heading", { name: "Jogo fictício 12" })).toBeVisible();

  online = false;
  await resume.getByLabel("Estado de Jogo fictício 12").selectOption("paused");
  await expect(resume.getByRole("alert")).toHaveText("Não foi salvo. Tente de novo.");
  await expect(resume.getByLabel("Estado de Jogo fictício 12")).toHaveValue("");

  online = true;
  await resume.getByLabel("Estado de Jogo fictício 12").selectOption("finished");
  await expect(resume).toHaveCount(0);
  await expect(favorites.getByLabel("Estado de Jogo fictício 12")).toHaveValue("finished");
  expect(saved).toEqual([
    { favorite: true, status: null },
    { favorite: true, status: "finished" },
  ]);
});

test("sem a loja da Steam, o resto da visão geral continua", async ({ page }) => {
  await signedIn(page);
  await page.route("**/api/discover", (route) =>
    route.fulfill({ status: 502, json: { error: "steam_unavailable" } }),
  );
  await page.goto("/");
  await expect(page.getByText("A loja da Steam não respondeu")).toBeVisible();
  await expect(page.getByRole("region", { name: "Continuar jogando" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Retomar" })).toBeVisible();
});

test("o histórico reúne indicadores, gráfico, mais jogados e recentes", async ({ page }) => {
  await signedIn(page);
  await page.goto("/historico");

  const summary = page.getByRole("region", { name: "Atividade" });
  await page.getByRole("button", { name: "Todo o período" }).click();
  await expect(summary.getByText("5 h", { exact: true })).toBeVisible();
  await expect(summary.getByText("jogos registrados")).toBeVisible();
  const chart = summary.getByRole("group", { name: /Horas jogadas por mês/ });
  await chart.focus();
  await page.keyboard.press("Home");
  await expect(chart).toContainText(/3 sessões/);
  for (const name of ["Mais jogados", "Jogados recentemente"]) {
    await expect(page.getByRole("region", { name }).getByRole("listitem")).toHaveCount(3);
  }
  await expect(page.getByRole("button", { name: "90 dias" })).toBeVisible();
  await expect(page.getByRole("button", { name: "12 meses" })).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("não mostra números parciais quando o histórico falha no meio", async ({ page }) => {
  await signedIn(page);
  let online = false;
  await page.route("**/api/sessions?before=*", (route) =>
    online ? route.fallback() : route.fulfill({ status: 500, json: { error: "internal" } }),
  );
  await page.goto("/historico");
  await expect(page.getByText("Não foi possível carregar todas as sessões")).toBeVisible();
  await expect(page.getByRole("region", { name: "Atividade" })).toHaveCount(0);
  online = true;
  await page.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(page.getByRole("region", { name: "Atividade" })).toBeVisible();
});

test("mostra o histórico e continua a lista", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  await signedIn(page);
  await page.route("**/api/sessions?before=*", (route) =>
    route.fulfill({
      json: {
        items: Array.from({ length: 40 }, (_, index) =>
          item(index + 2, index === 39 ? { endApprox: true, source: "history" } : {}),
        ),
        next: null,
      },
    }),
  );
  await page.goto("/historico");

  const sessions = page.getByRole("region", { name: "Sessões" });
  await expect(sessions.getByRole("heading", { name: "Jogo fictício 0" })).toBeVisible();
  await expect(page.getByText("20:14 até 21:44").first()).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  // A linha da sessão tem a altura do texto: nada caiu para baixo da capa.
  const row = sessions.getByRole("listitem").filter({ hasText: "Jogo fictício 0" });
  expect((await row.boundingBox())!.height).toBeLessThan(80);

  await expect(page.getByText(/histórico da Steam, com fim aproximado/)).toHaveCount(0);
  await page.getByRole("button", { name: "Mostrar sessões mais antigas" }).click();
  await expect(page.getByText(/histórico da Steam, com fim aproximado/)).toBeVisible();
  expect(problems).toEqual([]);
});

test("navega pelo menu e desconecta um computador", async ({ page, isMobile }) => {
  await signedIn(page);
  await page.goto("/");
  if (isMobile) await page.getByRole("button", { name: "Abrir o menu" }).click();
  await page.getByRole("link", { name: "Computadores" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Computadores" })).toBeVisible();

  await page.route("**/api/devices/7", (route) => route.fulfill({ status: 204 }));
  await page.getByRole("button", { name: "Desconectar PC da sala" }).click();
  await page.getByRole("button", { name: "Confirmar desconexão" }).click();
  await expect(page.getByText("Nenhum computador conectado")).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("conecta o coletor e devolve o código a este computador", async ({ page }) => {
  await signedIn(page);
  await page.route("**/api/pairing", (route) =>
    route.fulfill({ status: 201, json: { code: "codigo-teste" } }),
  );
  await page.route("http://127.0.0.1:5123/**", (route) => route.fulfill({ body: "recebido" }));
  const token = "a".repeat(43);

  await page.goto(`/conectar?porta=5123&desafio=${token}&estado=${token}`);
  await page.getByLabel("Nome deste computador").fill("PC da sala");
  await page.getByRole("button", { name: "Conectar este computador" }).click();

  await expect(page).toHaveURL(`http://127.0.0.1:5123/?codigo=codigo-teste&estado=${token}`);
});

test("a página acompanha monitores maiores que o Full HD", async ({ page, isMobile }) => {
  test.skip(isMobile, "Só vale para monitor.");
  await signedIn(page);
  await page.goto("/");
  const hero = page.getByRole("region", { name: "Continuar jogando" });
  for (const [width, height] of [
    [1920, 950],
    [2560, 1310],
    [3440, 1310],
    [3840, 2030],
  ] as const) {
    await page.setViewportSize({ width, height });
    // As margens continuam do mesmo tamanho: o espaço a mais vai para o conteúdo.
    const margin = async () => Math.round(((await hero.boundingBox())?.x ?? 0) / 10) * 10;
    await expect.poll(margin).toBe(170);
    await expect(hero.getByRole("link", { name: /Jogar/ })).toBeInViewport({ ratio: 1 });
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  }
});
