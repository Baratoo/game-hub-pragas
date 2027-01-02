import { expect, type Locator, type Page, test } from "./test";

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
  // O fim da sessão do mesmo jogo, como na Steam de verdade.
  steamLocal: { minutes: 90, lastPlayedAt: start - (appId - 10) * 90_000 + 5_400, observedAt: start }, // prettier-ignore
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

const launch = (appId: number) => ({
  appId,
  name: `Lançamento ${appId}`,
  imageUrl: "https://shared.akamai.steamstatic.com/x.jpg",
  bannerUrl: "https://shared.akamai.steamstatic.com/b.jpg",
  tags: [],
  releasedAt: Math.floor(Date.now() / 1000) - 10 * 86_400,
  reviews: { positive: 95, count: 5000 },
  free: false,
  price: { now: 10_000, before: 10_000, percent: 0, endsAt: null },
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
        popular: [],
      },
    }),
  );
  await page.route("**/api/shop/**", (route) =>
    route.fulfill({
      json: {
        checkedAt: start,
        games: route.request().url().endsWith("/new") ? [800, 801, 802].map(launch) : [],
      },
    }),
  );
  await page.route("**/api/news", (route) =>
    route.fulfill({
      json: {
        items: [
          {
            appId: 11,
            name: "Jogo fictício 1",
            imageUrl: null,
            title: "Um título de novidade muito comprido ".repeat(4),
            url: "https://store.steampowered.com/news/1",
            at: Math.floor(Date.now() / 1000) - 7_200,
            patch: true,
          },
        ],
        pending: 0,
      },
    }),
  );
  await page.route("**/api/family/group", (route) =>
    route.fulfill({ json: { people: [], games: [] } }),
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
        ? {
            items: [item(2, { endApprox: true, source: "history" })],
            next: null,
          }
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

test("o Início destaca o último jogo, mostra um pouco de cada aba e leva até ela", async ({
  page,
}) => {
  await signedIn(page);
  await page.route("**/api/sessions?before=*", (route) =>
    route.fulfill({
      // O mesmo jogo de novo: aqui, conta uma vez.
      json: { items: [item(2), item(3, { appId: 12, name: "Jogo fictício 2" })], next: null },
    }),
  );
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Início");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "Continuar jogando",
    "Novidades da Loja",
    "Na sua Família",
    "Novidades dos seus jogos",
    "No seu Histórico",
  ]);
  for (const [region, link, href] of [
    ["Novidades da Loja", "Abrir a Loja", "/loja"],
    ["Na sua Família", "Conectar a Família", "/familia"],
    ["Continuar jogando", "Abrir a Biblioteca", "/biblioteca"],
    ["No seu Histórico", "Abrir o Histórico", "/historico"],
  ] as const) {
    await expect(
      page.getByRole("region", { name: region }).getByRole("link", { name: link, exact: true }),
    ).toHaveAttribute("href", href);
  }
  const news = page.getByRole("region", { name: "Novidades da Loja" });
  await expect(news.getByRole("heading", { name: "Lançamento 800" })).toBeVisible();
  await expect(news.getByText(/^Lançado em/).first()).toBeVisible();
  const more = news.getByRole("list", { name: "Mais lançamentos" }).getByRole("listitem");
  await expect(more).toHaveCount(2);

  // O programa (10) foi o último aberto, mas o destaque é o último jogo.
  const last = page.getByRole("region", { name: "Continuar jogando" });
  await expect(last.getByText("Um nome de jogo muito comprido").first()).toBeVisible();
  await expect(last.getByRole("link", { name: /^Jogar .* pela Steam$/ })).toHaveAttribute(
    "href",
    "steam://run/11",
  );

  const resume = page.getByRole("region", { name: "Retomar" }).getByRole("listitem");
  await expect(resume).toHaveCount(1);
  await expect(resume.getByRole("link", { name: "Jogo fictício 12", exact: true })).toHaveAttribute(
    "href",
    "/jogo?id=12",
  );

  // Uma fileira que cabe inteira não mostra setas.
  await expect(page.getByRole("button", { name: /Jogos para retomar/ })).toHaveCount(0);

  const history = page.getByRole("region", { name: "No seu Histórico" });
  // O programa fica de fora.
  await expect(history.getByRole("listitem")).toHaveCount(2);
  await expect(history.getByText(/nos últimos 30 dias/)).toBeVisible();
  // Gráficos e listas completas ficam nas outras abas.
  await expect(page.getByRole("region", { name: "Atividade" })).toHaveCount(0);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("o último jogo e as novidades dividem a tela ao meio, com dois jogos embaixo", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "No celular, um fica embaixo do outro.");
  await signedIn(page);
  await page.route("**/api/local", (route) =>
    route.fulfill({
      json: { games: Array.from({ length: 8 }, (_, i) => game(11 + i)), events: [], sync },
    }),
  );
  await page.route("**/api/shop/new", (route) =>
    route.fulfill({
      json: { checkedAt: start, games: [800, 801, 802, 803, 804].map(launch) },
    }),
  );
  const box = async (name: string, level: "region" | "list" = "region") =>
    (await page.getByRole(level, { name, exact: true }).boundingBox())!;
  await page.goto("/");
  for (const width of [1100, 1440, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [region, list] of [
      ["Continuar jogando", "Jogos para retomar"],
      ["Novidades da Loja", "Mais lançamentos"],
    ] as const) {
      const shelf = page.getByRole("region", { name: region, exact: true });
      const items = shelf.getByRole("list", { name: list }).getByRole("listitem");
      await expect(items).toHaveCount(4);
      // Dois à vista, e as setas trazem os outros dois.
      await expect(shelf.getByText("Página 1 de 2")).toBeAttached();
      await shelf.getByRole("button", { name: `Avançar: ${list}` }).click();
      await expect(shelf.getByText("Página 2 de 2")).toBeAttached();
      await shelf.getByRole("button", { name: `Voltar: ${list}` }).click();
      await expect(shelf.getByText("Página 1 de 2")).toBeAttached();
    }
    const [left, right] = [await box("Continuar jogando"), await box("Novidades da Loja")];
    expect(Math.abs(left.width - right.width)).toBeLessThan(2);
    expect(Math.abs(left.y - right.y)).toBeLessThan(2);
    expect(right.x).toBeGreaterThan(left.x + left.width);
    const rows = [await box("Jogos para retomar", "list"), await box("Mais lançamentos", "list")];
    expect(Math.abs(rows[0]!.y - rows[1]!.y)).toBeLessThan(2);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  }
});

/** Marca o estado pelo menu do botão direito. */
async function mark(link: Locator, status: string) {
  await link.click({ button: "right" });
  await link.page().getByRole("menuitemradio", { name: status }).click();
}

test("com o último jogo zerado, o destaque indica parecidos e leva à Loja", async ({ page }) => {
  await signedIn(page);
  const searches: string[] = [];
  await page.route("**/api/shop/search*", (route) => {
    searches.push(new URL(route.request().url()).search);
    // O 12 já é da pessoa: não pode ser indicado.
    const games = [900, 901, 12].map((appId) => ({ ...launch(appId), name: `Parecido ${appId}` }));
    return route.fulfill({ json: { checkedAt: start, games } });
  });
  const ended = { at: start, counts: true };
  await page.route("**/api/local", (route) =>
    route.fulfill({
      json: {
        games: [game(11), game(12), { ...game(13), campaignEnd: ended }, game(14)].map((item) =>
          item.appId === 11 ? { ...item, tags: [4182, 122, 21], campaignEnd: ended } : item,
        ),
        events: [],
        sync,
      },
    }),
  );
  await page.route("**/api/discover", (route) =>
    route.fulfill({
      json: {
        banners: [],
        notGames: [10],
        recommended: [
          {
            because: { appId: 13, name: "Jogo fictício 13", finished: true },
            games: [store(500, "Parecido 500")],
          },
        ],
        popular: [],
      },
    }),
  );
  await page.goto("/");
  const last = page.getByRole("region", { name: "Você zerou" });
  await expect(page.getByRole("region", { name: "Continuar jogando" })).toHaveCount(0);
  await expect(last.getByRole("link", { name: "Ver mais na Loja" })).toHaveAttribute(
    "href",
    "/loja",
  );
  await expect(last.getByRole("link", { name: /^Jogar de novo/ })).toHaveAttribute(
    "href",
    "steam://run/11",
  );
  await expect(last).toContainText("Estado: Zerado");
  const similar = last.getByRole("list", { name: "Parecidos com Jogo fictício 11" });
  await expect(similar.getByRole("listitem")).toHaveCount(2);
  await expect(similar.getByRole("link", { name: /Parecido 900/ })).toHaveAttribute(
    "href",
    /store\.steampowered\.com\/app\/900/,
  );
  // Procura pelos gêneros do próprio jogo.
  expect(searches.every((search) => search.startsWith("?tags=21,122"))).toBe(true);
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  const resume = page.getByRole("region", { name: "Retomar" }).getByRole("listitem");
  await expect(resume).toHaveCount(2);
});

test("marcar o destaque como zerado troca para os parecidos na hora", async ({ page }) => {
  await signedIn(page);
  await page.route("**/api/games/11", (route) => route.fulfill({ status: 204 }));
  await page.route("**/api/shop/search*", (route) =>
    route.fulfill({ status: 502, json: { error: "steam_unavailable" } }),
  );
  await page.goto("/");
  const last = page.getByRole("region", { name: "Continuar jogando" });
  await expect(last).not.toContainText("Estado");
  await mark(last.getByRole("heading", { level: 3 }).getByRole("link").first(), "Finalizado");
  const ended = page.getByRole("region", { name: "Você zerou" });
  // Sem resposta da Steam, o caminho para a Loja continua.
  await expect(ended.getByText(/Nenhum jogo parecido apareceu agora/)).toBeVisible();
  await expect(ended.getByRole("link", { name: "Ver mais na Loja" })).toBeVisible();
});

test("jogo aberto sem o coletor também vale como o último", async ({ page }) => {
  await signedIn(page);
  await page.route("**/api/local", (route) =>
    route.fulfill({
      json: {
        games: [
          game(11),
          { ...game(15), steamApi: { minutes: 60, recentMinutes: 60, lastPlayedAt: start + 9000 } },
        ],
        events: [],
        sync,
      },
    }),
  );
  await page.goto("/");
  const last = page.getByRole("region", { name: "Continuar jogando" });
  await expect(last.getByRole("link", { name: /^Jogar .* pela Steam$/ })).toHaveAttribute(
    "href",
    "steam://run/15",
  );
  await expect(last).toContainText("Última vez em 3 de mai. de 2026");
});

test("o destaque não troca de jogo enquanto as sessões carregam", async ({ page }) => {
  await signedIn(page);
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/sessions*", async (route) => {
    await held;
    await route.fulfill({ json: { items: [item(1)], next: null } });
  });
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Mais lançamentos" })).toBeVisible();
  await expect(page.getByText("Carregando o último jogo…")).toBeAttached();
  await expect(page.getByRole("region", { name: "Continuar jogando" })).toHaveCount(0);
  release();
  await expect(page.getByRole("region", { name: "Continuar jogando" })).toContainText(
    "Última sessão em 2 de mai. de 2026",
  );
});

test("as setas passam a fileira de jogos e param no fim", async ({ page }) => {
  await signedIn(page);
  await page.route("**/api/local", (route) =>
    route.fulfill({
      json: { games: Array.from({ length: 13 }, (_, i) => game(11 + i)), events: [], sync },
    }),
  );
  await page.goto("/");
  const shelf = page.getByRole("region", { name: "Retomar" });
  const next = shelf.getByRole("button", { name: "Avançar: Jogos para retomar" });
  const back = shelf.getByRole("button", { name: "Voltar: Jogos para retomar" });
  const last = shelf.getByRole("link", { name: "Jogo fictício 15", exact: true });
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
});

test("a capa se expande com o mouse e mostra sinopse e gêneros", async ({ page, isMobile }) => {
  await signedIn(page);
  await page.goto("/");
  const hero = page.getByRole("region", { name: "Continuar jogando" });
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

  await resume.getByRole("link", { name: "Jogo fictício 12", exact: true }).hover();
  await expect(showcase).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(showcase).toHaveCount(0);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("o menu do botão direito fecha a prévia e não fica embaixo dela", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "A prévia só abre com o mouse");
  await signedIn(page);
  await page.goto("/");
  const resume = page.getByRole("region", { name: "Retomar" });
  const link = resume.getByRole("link", { name: "Jogo fictício 12", exact: true });
  const showcase = page.locator('[data-slot="showcase"]');
  const menu = page.getByRole("menu");
  await link.hover();
  await expect(showcase).toHaveCount(1);
  // Com a prévia aberta, o clique cai nela.
  await showcase.click({ button: "right", position: { x: 60, y: 60 } });
  await expect(menu).toContainText("Jogo fictício 12");
  await expect(showcase).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);

  // Antes de a prévia abrir: com o menu aberto, ela não aparece.
  await page.mouse.move(0, 0);
  await link.click({ button: "right" });
  await expect(menu).toBeVisible();
  await page.waitForTimeout(700);
  await expect(showcase).toHaveCount(0);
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
  const resume = page.getByRole("region", { name: "Retomar" });
  await resume.getByRole("button", { name: "Favoritar Jogo fictício 12" }).click();
  await expect(
    resume.getByRole("button", { name: /Jogo fictício 12/, pressed: true }),
  ).toBeVisible();

  online = false;
  const link = resume.getByRole("link", { name: "Jogo fictício 12", exact: true });
  await mark(link, "Pausado");
  await expect(resume.getByRole("alert")).toHaveText("Não foi salvo. Tente de novo.");
  await expect(resume).not.toContainText("Estado");

  online = true;
  await mark(link, "Finalizado");
  await expect(resume.getByRole("listitem")).toHaveCount(0);
  await expect(resume.getByText(/Nenhum outro jogo começado/)).toBeVisible();
  expect(saved).toEqual([
    { favorite: true, status: null },
    { favorite: true, status: "finished" },
  ]);
});

test("favoritar um jogo não troca as novidades que já estão à vista", async ({ page }) => {
  await signedIn(page);
  // Dois gêneros quase empatados: a estrela vira o gosto de um para o outro.
  const [role, race] = [
    [122, 1684],
    [699, 1644],
  ];
  const played = (appId: number, tags: number[] | undefined, hours: number, favorite = false) => ({
    ...game(appId),
    tags,
    favorite,
    steamLocal: { minutes: hours * 60, lastPlayedAt: start - appId, observedAt: start },
  });
  let favorite = false;
  await page.route("**/api/local", (route) =>
    route.fulfill({
      json: {
        games: [
          played(11, role, 60),
          played(13, role, 40),
          played(12, race, 60, favorite),
          played(14, race, 10),
        ],
        events: [],
        sync,
      },
    }),
  );
  await page.route("**/api/shop/new", (route) =>
    route.fulfill({
      json: {
        checkedAt: start,
        games: [
          ...[800, 801, 802, 803, 804, 805].map((id) => ({ ...launch(id), tags: role })),
          ...[900, 901, 902, 903, 904, 905].map((id) => ({ ...launch(id), tags: race })),
        ],
      },
    }),
  );
  await page.route("**/api/games/12", (route) => {
    favorite = true;
    return route.fulfill({ status: 204 });
  });
  await page.goto("/");

  const news = page.getByRole("region", { name: "Novidades da Loja" });
  await expect(news.getByRole("heading", { name: /Lançamento 80\d/ }).first()).toBeVisible();
  await page.getByRole("button", { name: "Favoritar Jogo fictício 12" }).click();
  await expect(page.getByRole("button", { name: /Jogo fictício 12/, pressed: true })).toBeVisible();
  await expect(news.getByRole("heading", { name: /Lançamento 80\d/ }).first()).toBeVisible();

  // Na visita seguinte, o gosto novo já vale.
  await page.reload();
  await expect(news.getByRole("heading", { name: /Lançamento 90\d/ }).first()).toBeVisible();
});

test("sem a loja da Steam, o resto do Início continua", async ({ page }) => {
  await signedIn(page);
  for (const path of ["**/api/discover", "**/api/shop/**"]) {
    await page.route(path, (route) =>
      route.fulfill({ status: 502, json: { error: "steam_unavailable" } }),
    );
  }
  await page.goto("/");
  await expect(page.getByText("A loja da Steam não respondeu")).toBeVisible();
  await expect(page.getByRole("region", { name: "Continuar jogando" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Retomar" })).toBeVisible();
});

test("o histórico reúne indicadores, gráfico e mais jogados", async ({ page }) => {
  await signedIn(page);
  await page.goto("/historico");

  const summary = page.getByRole("region", { name: "Atividade" });
  await page.getByRole("button", { name: "Todo o período" }).click();
  await expect(summary.getByText("5 h", { exact: true })).toBeVisible();
  await expect(summary.getByText("jogos", { exact: true })).toBeVisible();
  const chart = summary.getByRole("group", { name: /Horas jogadas por mês/ });
  await chart.focus();
  await page.keyboard.press("Home");
  await expect(chart).toContainText(/3 sessões/);
  await expect(
    page.getByRole("region", { name: "Mais jogados" }).getByRole("listitem"),
  ).toHaveCount(3);
  // A lista de sessões já mostra os recentes: uma vez só na página.
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "Atividade",
    "Mais jogados",
    "Sessões",
  ]);
  await expect(page.getByRole("button", { name: "90 dias" })).toBeVisible();
  await expect(page.getByRole("button", { name: "12 meses" })).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("programas ficam fora do histórico, das contas e das instalações", async ({ page }) => {
  await signedIn(page);
  const event = { imageUrl: null, kind: "installed", at: start };
  await page.route("**/api/local", async (route) => {
    // As sessões chegam antes: o programa não pode aparecer enquanto isso.
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.fulfill({
      json: {
        games: [{ ...game(10), program: true }, game(11), game(12)],
        events: [
          { ...event, appId: 10, name: "Jogo fictício 0" },
          { ...event, appId: 12, name: "Jogo fictício 2" },
        ],
        sync,
      },
    });
  });
  await page.goto("/historico");
  await expect(page.getByText("Carregando sessões…")).toBeVisible();
  await expect(page.getByText("Jogo fictício 0")).toHaveCount(0);
  await page.getByRole("button", { name: "Todo o período" }).click();
  const summary = page.getByRole("region", { name: "Atividade" });
  // Três sessões de 1 h 30 min, menos a do programa. O mesmo total se repete na tabela do gráfico.
  await expect(summary.getByText("3 h", { exact: true }).first()).toBeVisible();
  const top = page.getByRole("region", { name: "Mais jogados" });
  await expect(top.getByRole("listitem")).toHaveCount(2);
  await expect(page.getByText("Jogo fictício 0")).toHaveCount(0);

  await page.goto("/biblioteca");
  const installs = page.getByRole("region", { name: "Instalações recentes" });
  await expect(installs.getByRole("listitem")).toHaveCount(1);
  await expect(installs).toContainText("Jogo fictício 2");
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

test("o histórico abre só o mês mais recente, e cada jogo ocupa uma linha por dia", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  await signedIn(page);
  await page.route("**/api/sessions?before=*", (route) =>
    route.fulfill({
      json: {
        items: [
          // O mesmo jogo, duas vezes no mesmo dia.
          item(2),
          item(50, { appId: 12, name: "Jogo fictício 2", startedAt: start - 187_200, endedAt: start - 185_400 }), // prettier-ignore
          ...Array.from({ length: 39 }, (_, index) =>
            item(index + 3, index === 38 ? { endApprox: true, source: "history" } : {}),
          ),
        ],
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

  const twice = sessions.getByRole("listitem").filter({ hasText: "Jogo fictício 2" });
  await expect(twice).toHaveCount(1);
  await expect(twice).toContainText("2 sessões");
  await expect(twice).toContainText("2 h");

  // Os meses anteriores ficam fechados, só com o total.
  await expect(sessions.getByRole("listitem")).toHaveCount(3);
  const march = sessions.getByRole("region", { name: "março de 2026" });
  const toggle = march.getByRole("button", { name: /março de 2026/ });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toContainText(/\d+ h/);
  await toggle.click();
  await expect(march.getByRole("listitem")).toHaveCount(7);
  await expect(march.getByText(/até cerca de/)).toHaveCount(0);
  await march.getByRole("button", { name: /Mostrar mais \d+ dias/ }).click();
  await expect(march.getByText(/até cerca de/)).toBeVisible();
  await toggle.click();
  await expect(march.getByRole("listitem")).toHaveCount(0);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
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
    await expect(hero.getByRole("link", { name: /^Jogar .* pela Steam$/ })).toBeInViewport({
      ratio: 1,
    });
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  }
});

test("as novidades dos jogos abrem na Steam, e uma falha não derruba o Início", async ({
  page,
}) => {
  await signedIn(page);
  await page.goto("/");
  const news = page.getByRole("region", { name: "Novidades dos seus jogos" });
  await expect(news.getByRole("link")).toHaveAttribute(
    "href",
    "https://store.steampowered.com/news/1",
  );
  await expect(news.getByText("Atualização, há 2 horas")).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.route("**/api/news", (route) => route.fulfill({ status: 500, json: {} }));
  await page.reload();
  await expect(news.getByText("As novidades dos jogos não carregaram")).toBeVisible();
  await expect(page.getByRole("region", { name: "Continuar jogando" })).toBeVisible();
});
