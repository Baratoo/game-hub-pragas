import { expect, type Page, test } from "@playwright/test";

const at = new Date(2026, 4, 3, 20, 14).getTime() / 1000;
const game = (appId: number, change = {}) => ({
  appId,
  name: `Jogo fictício ${appId}`,
  imageUrl: null,
  capsuleUrl: null,
  owned: null,
  program: false,
  tags: [],
  achievements: null,
  steamApi: null,
  steamLocal: { minutes: 600, lastPlayedAt: at, observedAt: at },
  collector: { sessions: 2, seconds: 5400, lastPlayedAt: at },
  family: null,
  installed: [],
  workshop: null,
  favorite: false,
  status: null,
  ...change,
});
const offline = {
  configured: false,
  attemptedAt: null,
  syncedAt: null,
  library: null,
  achievements: null,
  pendingAchievements: 0,
};
const place = { computer: "PC da sala", sizeBytes: 5 * 1024 ** 3, license: "own" };

const me = {
  name: "Ana",
  steamId: "1",
  summary: { sessions: 0, games: 0, seconds: 0 },
  devices: [],
};
const session = (id: number, appId: number, change = {}) => ({
  id,
  appId,
  name: `Jogo fictício ${appId}`,
  imageUrl: null,
  startedAt: at - id * 86_400,
  endedAt: at - id * 86_400 + 5_400,
  source: "live",
  endApprox: false,
  ...change,
});
async function signedIn(page: Page, items: unknown[] = []) {
  await page.route("**/api/discover", (route) =>
    route.fulfill({ json: { banners: [], notGames: [], recommended: [], popular: [] } }),
  );
  await page.route("**/api/family", (route) =>
    route.fulfill({ json: { family: null, games: [] } }),
  );
  await page.route("**/api/me", (route) => route.fulfill({ json: me }));
  await page.route("**/api/sessions*", (route) => route.fulfill({ json: { items, next: null } }));
  await page.route("https://*.steamstatic.com/**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: "<svg xmlns='http://www.w3.org/2000/svg'/>",
    }),
  );
  // Só leitura: salvar favorito e estado continua com cada teste.
  await page.route(/\/api\/games\/\d+(\/achievements)?$/, (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    const empty = { list: [], player: null, playerCheckedAt: null, stats: null, problem: null };
    const isList = route.request().url().endsWith("achievements");
    return route.fulfill({ json: isList ? empty : { page: null, checkedAt: at, stale: false } });
  });
}
const reply = (page: Page, json: object) =>
  page.route("**/api/local", (route) => route.fulfill({ json: { sync: offline, ...json } }));
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const library = {
  games: [
    game(1, { name: "Pão de Açúcar", installed: [place], workshop: { items: 3, subscribed: 3 } }),
    game(2, {
      name: "Um nome de jogo muito comprido ".repeat(4),
      installed: [{ ...place, license: "family" }],
      family: { firstUsedAt: at, lastUsedAt: at },
    }),
    game(3, { steamLocal: { minutes: null, lastPlayedAt: null, observedAt: at }, collector: null }),
  ],
  events: [
    { appId: 1, name: "Pão de Açúcar", imageUrl: null, kind: "installed", at },
    { appId: 5, name: "Só instalado", imageUrl: null, kind: "uninstalled", at },
  ],
};

/** Marca uma opção no painel de filtros e o fecha. */
async function mark(page: Page, option: string) {
  await page.getByRole("button", { name: /^Filtros/ }).click();
  await page.getByRole("checkbox", { name: option, exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Filtros" })).toBeHidden();
}

test("lista os jogos, busca, filtra e mantém a escolha ao voltar", async ({ page }) => {
  await signedIn(page, [session(0, 1), session(1, 4)]);
  await reply(page, library);
  await page.goto("/coleta");
  await expect(page).toHaveURL(/\/biblioteca$/);

  const list = page.getByRole("list", { name: "Jogos" });
  // Três do computador, um que só tem sessão e um que só foi instalado.
  await expect(list.getByRole("listitem")).toHaveCount(5);
  await expect(list.getByText("10 h jogadas").first()).toBeVisible();
  await expect(list.getByText("2 h jogadas")).toBeVisible();
  await expect(list.getByText("Sem tempo registrado")).toHaveCount(2);
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await mark(page, "Instalados");
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await page.getByLabel("Buscar jogo").fill("acucar");
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await list.getByRole("link", { name: "Pão de Açúcar", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Pão de Açúcar" })).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel("Buscar jogo")).toHaveValue("acucar");
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await page.getByLabel("Buscar jogo").fill("nada disso");
  await expect(page.getByText("Nenhum jogo encontrado")).toBeVisible();
});

test("filtra pelo estado e guarda as escolhas também na página do jogo", async ({ page }) => {
  await signedIn(page);
  await reply(page, {
    games: [
      game(1, { name: "Pokémon fictício", status: "finished" }),
      ...Array.from({ length: 70 }, (_, i) => game(10 + i, { favorite: i === 0 })),
    ],
    events: [],
  });
  const saved: unknown[] = [];
  await page.route("**/api/games/1", (route) => {
    if (route.request().method() === "GET") return route.fallback();
    saved.push(route.request().postDataJSON());
    return route.fulfill({ status: 204 });
  });
  await page.goto("/biblioteca");
  const list = page.getByRole("list", { name: "Jogos" });
  await expect(list.getByRole("listitem")).toHaveCount(60);
  await page.getByRole("button", { name: "Mostrar mais jogos" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(71);
  await mark(page, "Favoritos");
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await mark(page, "Finalizado");
  await expect(list.getByRole("listitem")).toHaveCount(1);

  await list.getByRole("link", { name: "Pokémon fictício", exact: true }).click();
  // A lista também tem jogar e estrela: espera a página do jogo antes de usá-los.
  await expect(page.getByRole("heading", { level: 1, name: "Pokémon fictício" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Jogar/ })).toHaveAttribute("href", "steam://run/1");
  await page.getByRole("button", { name: "Favoritar Pokémon fictício" }).click();
  await page.goBack();
  // A escolha vale em todas as telas, e o filtro continua.
  await expect(
    page.getByRole("button", { name: "Tirar o filtro Estado do jogo: Finalizado" }),
  ).toBeVisible();
  await expect(list.getByRole("button", { name: "Favoritar Pokémon fictício" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(saved).toEqual([{ favorite: true, status: "finished" }]);
});

test("a página do jogo traz só o que é dele", async ({ page }) => {
  await signedIn(page, [session(0, 1), session(1, 4), session(2, 1, { endedAt: at - 160_000 })]);
  await reply(page, library);
  await page.goto("/jogo?id=1");

  await expect(page).toHaveTitle("Pão de Açúcar | Game Hub Pragas");
  await expect(page.getByText("10 h", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Sessões" }).click();
  const activity = page.getByRole("region", { name: "Atividade" });
  await expect(activity.getByText("sessões", { exact: true })).toBeVisible();
  await expect(activity.getByRole("listitem").nth(1)).toContainText("2");
  await expect(
    page.getByRole("region", { name: "Sessões" }).getByText(/Registrada pelo coletor/),
  ).toHaveCount(2);
  await page.getByRole("tab", { name: "Resumo" }).click();
  const computer = page.getByRole("region", { name: "No computador" });
  await expect(computer.getByText("Instalado em PC da sala, 5 GB")).toBeVisible();
  await expect(computer.getByText("3 itens da Oficina instalados")).toBeVisible();
  await expect(page.getByText("Só instalado")).toHaveCount(0);
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.goto("/jogo?id=3");
  await expect(page.getByText("Não informado")).toBeVisible();
  await page.getByRole("tab", { name: "Sessões" }).click();
  await expect(page.getByText(/Nenhuma sessão com data e hora/)).toBeVisible();
  for (const id of ["999", "abc", ""]) {
    await page.goto(`/jogo?id=${id}`);
    await expect(page.getByRole("heading", { name: "Jogo não encontrado" })).toBeVisible();
  }
});

test("abre o jogo a partir da visão geral e do histórico", async ({ page }) => {
  await signedIn(page, [session(0, 1)]);
  await reply(page, library);
  for (const [path, region] of [
    ["/", "Continuar jogando"],
    ["/historico", "Mais jogados"],
    ["/historico", "Jogados recentemente"],
    ["/historico", "maio de 2026"],
  ] as const) {
    await page.goto(path);
    // Clica na capa, no canto do bloco: a área toda leva ao jogo.
    const link = page
      .getByRole("region", { name: region })
      .getByRole("link", { name: "Jogo fictício 1", exact: true });
    await expect(link).toHaveAttribute("href", "/jogo?id=1");
    await link.click();
    await expect(page.getByRole("heading", { level: 1, name: "Pão de Açúcar" })).toBeVisible();
  }
});

test("orienta quem não entrou, quem não tem dados e quem está sem conexão", async ({ page }) => {
  await page.goto("/biblioteca");
  // Resposta real do Worker local, sem cookie.
  await expect(page.getByRole("link", { name: "Entrar com a Steam" })).toBeVisible();

  await signedIn(page);
  await page.route("**/api/local", (route) => route.abort());
  await page.reload();
  await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
  await reply(page, { games: [], events: [] });
  await page.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(page.getByText("Nenhuma sessão ainda")).toBeVisible();
});

test("vai da visão geral à biblioteca e ao histórico, sem erros", async ({ page, isMobile }) => {
  const missing: string[] = [];
  page.on("response", (response) => response.status() >= 400 && missing.push(response.url()));
  await signedIn(page);
  await reply(page, { games: [game(1, { installed: [place] })], events: [] });
  const open = async (name: string) => {
    if (isMobile) await page.getByRole("button", { name: "Abrir o menu" }).click();
    await page.getByRole("link", { name, exact: true }).click();
  };
  await page.goto("/");
  await expect(page.getByText("Nenhuma sessão ainda")).toBeVisible();
  await open("Biblioteca");
  await expect(page.getByRole("heading", { level: 1, name: "Biblioteca" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Jogo fictício 1", exact: true })).toBeVisible();
  await open("Histórico");
  await expect(page.getByRole("heading", { level: 1, name: "Histórico" })).toBeVisible();
  expect(missing).toEqual([]);
});
