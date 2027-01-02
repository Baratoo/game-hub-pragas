import { expect, type Locator, NO_WISHES, type Page, test } from "./test";

const now = Math.floor(Date.now() / 1000);
const DAY = 86_400;
const offer = (appId: number, name: string, percent = 0) => ({
  appId,
  name,
  imageUrl: "https://shared.akamai.steamstatic.com/x.jpg",
  bannerUrl: "https://shared.akamai.steamstatic.com/b.jpg",
  tags: [19],
  releasedAt: now - 900 * DAY,
  reviews: { positive: 95, count: 5000 },
  free: false,
  price: { now: 10_000 - percent * 100, before: 10_000, percent, endsAt: now + DAY },
});
type Item = ReturnType<typeof wish>;
const wish = (appId: number, name: string, percent = 0, change: object = {}) => ({
  appId,
  name,
  imageUrl: null,
  addedAt: now - appId * DAY,
  checkedAt: now - 60,
  game: offer(appId, name, percent),
  lowest: { price: 10_000 - percent * 100, at: now, since: now - 40 * DAY },
  dealSince: percent > 0 ? now - DAY : null,
  ownedSince: null,
  shared: false,
  ...change,
});
const alert = (appId: number, name: string, change: object = {}) => ({
  appId,
  name,
  imageUrl: null,
  at: now - appId,
  price: 3_000,
  fullPrice: 10_000,
  percent: 70,
  endsAt: now + DAY,
  seen: false,
  ...change,
});
const game = (appId: number, name: string, owned: boolean) => ({
  appId,
  name,
  imageUrl: null,
  capsuleUrl: null,
  owned,
  addedAt: null,
  program: false,
  tags: [19],
  achievements: null,
  steamApi: { minutes: 600, recentMinutes: null, lastPlayedAt: now - DAY },
  steamLocal: null,
  collector: null,
  family: null,
  installed: [],
  workshop: null,
  favorite: false,
  status: null,
});

/** Servidor de mentira que guarda a lista: recarregar a página mostra o que ficou salvo. */
async function serve(page: Page, items: Item[] = [], alerts: ReturnType<typeof alert>[] = []) {
  const state = {
    ...NO_WISHES,
    items,
    alerts,
    settings: { ...NO_WISHES.settings } as Record<string, unknown>,
    offline: false,
    sent: [] as string[],
  };
  await page.route("https://*.steamstatic.com/**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: "<svg xmlns='http://www.w3.org/2000/svg'/>",
    }),
  );
  await page.route("**/api/**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace("/api", "");
    const body = () => request.postDataJSON() as Record<string, never>;
    if (request.method() !== "GET") {
      state.sent.push(`${request.method()} ${path}`);
      if (state.offline) return route.fulfill({ status: 503, json: {} });
    }
    const id = Number(path.split("/")[2]);
    if (path === "/wishlist/remove") {
      const ids = body()["appIds"] as number[];
      state.items = state.items.filter(({ appId }) => !ids.includes(appId));
      return route.fulfill({ status: 204 });
    }
    if (path === "/wishlist/settings") {
      state.settings = body();
      return route.fulfill({ status: 204 });
    }
    if (path === "/wishlist/alerts") {
      const { appId } = body();
      state.alerts = state.alerts.map((item) =>
        appId === null || item.appId === appId ? { ...item, seen: true } : item,
      );
      return route.fulfill({ status: 204 });
    }
    if (path === "/wishlist/import") {
      state.items.push(wish(40, "Vindo da Steam"));
      return route.fulfill({ json: { found: 1, added: 1 } });
    }
    if (path.startsWith("/wishlist/") && request.method() === "PUT") {
      const saved = wish(id, `Jogo ${id}`, 50);
      state.items.push(saved);
      return route.fulfill({ json: saved });
    }
    if (path === "/wishlist") {
      const { items: list, alerts: notes, settings } = state;
      return route.fulfill({ json: { items: list, alerts: notes, settings, pending: 0 } });
    }
    const list = (games: object[]) => ({ games, checkedAt: now });
    const answers: Record<string, object> = {
      "/me": { name: "Ana", steamId: "1", summary: {}, devices: [] },
      "/sessions": { items: [], next: null },
      "/local": {
        games: [game(1, "Da conta", true), game(2, "Emprestado", false)],
        removed: [],
        events: [],
        sync: { configured: true, syncedAt: now, library: "ok", achievements: "ok" },
      },
      "/family": { family: null, games: [] },
      "/discover": {
        banners: [],
        notGames: [],
        recommended: [
          {
            because: { appId: 1, name: "Da conta", finished: true },
            games: [{ appId: 20, name: "Jogo 20", imageUrl: offer(20, "").imageUrl, positive: 95 }],
          },
        ],
      },
      "/shop/new": list([]),
      "/shop/deals": list([]),
      "/shop/top": list([offer(1, "Da conta"), offer(30, "Jogo 30", 50)]),
      "/shop/played": list([]),
      "/shop/find": list([offer(50, "Jogo 50", 50), offer(1, "Da conta")]),
      "/shop/game/50": offer(50, "Jogo 50", 50),
      "/store/50": { about: "Sinopse fictícia.", tags: [], reviews: null, trailer: [] },
    };
    return answers[path]
      ? route.fulfill({ json: answers[path] })
      : route.fulfill({ status: 404, json: { error: "not_found" } });
  });
  return state;
}
const cards = (page: Page) =>
  page.getByRole("list", { name: "Lista de desejos", exact: true }).getByRole("listitem");
const cardOf = (page: Page, name: string, area = "Mais vendidos") =>
  page
    .getByRole("list", { name: area, exact: true })
    .getByRole("listitem")
    .filter({ hasText: name });
const ADD = "Adicionar à lista de desejos";
const REMOVE = "Remover da lista de desejos";
/** Botão direito no computador; no celular, o botão de opções. */
async function openMenu(card: Locator, isMobile: boolean) {
  if (isMobile) {
    await card.getByRole("button", { name: /^Opções de/ }).click();
  } else {
    await card.locator("[data-game-link]").first().click({ button: "right" });
  }
  const menu = card.page().getByRole("menu");
  await expect(menu).toBeVisible();
  return menu;
}
async function choose(card: Locator, isMobile: boolean, name: string) {
  const menu = await openMenu(card, isMobile);
  await menu.getByRole("menuitem", { name }).click();
  await expect(menu).toHaveCount(0);
}

test("põe e tira pelo menu, mostra na hora e continua salvo ao recarregar", async ({
  page,
  isMobile,
}) => {
  const state = await serve(page);
  await page.goto("/loja");
  const card = cardOf(page, "Jogo 30");
  const mark = card.getByText("Na lista de desejos").first();
  await expect(card).toBeVisible();
  await expect(mark).toHaveCount(0);
  await expect(page.getByRole("main").locator(".lucide-heart")).toHaveCount(0);
  await choose(card, isMobile, ADD);
  await expect(mark).toBeVisible();
  await expect.poll(() => state.items.length).toBe(1);
  await expect(page.getByText("Jogo 30 foi para a sua lista de desejos")).toBeVisible();
  await expect(page.getByRole("link", { name: "Abrir Desejos" })).toHaveAttribute(
    "href",
    "/desejos",
  );
  await page.reload();
  await expect(mark).toBeVisible();
  // O mesmo jogo fica marcado em qualquer lugar da página.
  await choose(card, isMobile, REMOVE);
  await expect(mark).toHaveCount(0);
  await expect.poll(() => state.items.length).toBe(0);
  expect(state.sent).toEqual(["PUT /wishlist/30", "POST /wishlist/remove"]);
});

test("o menu fecha com Esc e ao clicar fora, cabe na tela e não muda o clique comum", async ({
  page,
  isMobile,
}) => {
  await serve(page);
  await page.goto("/loja");
  const card = cardOf(page, "Jogo 30");
  let menu = await openMenu(card, isMobile);
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  menu = await openMenu(card, isMobile);
  const box = (await menu.boundingBox())!;
  const { width, height } = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.y + box.height).toBeLessThanOrEqual(height);
  await expect(menu.getByRole("menuitem", { name: "Abrir página na Steam" })).toHaveAttribute(
    "href",
    "https://store.steampowered.com/app/30",
  );
  await expect(menu.getByText(/Definir preço/)).toHaveCount(0);
  // Na margem vazia: no pé da tela fica a barra do celular.
  await page.mouse.click(3, height / 2);
  await expect(menu).toHaveCount(0);
  await expect(card.locator("[data-game-link]")).toHaveAttribute(
    "href",
    "https://store.steampowered.com/app/30",
  );
  // Fora de um jogo, o menu do navegador continua valendo.
  const prevented = await page.evaluate(
    () =>
      !document
        .querySelector("h2")!
        .dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })),
  );
  expect(prevented).toBe(false);

  menu = await openMenu(card, isMobile);
  await menu.getByRole("menuitem", { name: "Ver detalhes do jogo" }).click();
  await expect(page).toHaveURL(/jogo\?id=30$/);
});

test("vale na pesquisa, nos parecidos e na página do jogo; comprado não entra", async ({
  page,
  isMobile,
}) => {
  const state = await serve(page);
  await page.goto("/loja");
  await choose(cardOf(page, "Jogo 20", "Parecidos com Da conta"), isMobile, ADD);
  await page.getByRole("searchbox", { name: "Pesquisar na loja da Steam" }).fill("jogo");
  await choose(cardOf(page, "Jogo 50", "Resultados da pesquisa"), isMobile, ADD);
  await expect.poll(() => state.items.map(({ appId }) => appId)).toEqual([20, 50]);
  const menu = await openMenu(cardOf(page, "Da conta"), isMobile);
  await expect(menu.getByText("Já está na sua conta Steam")).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: ADD })).toHaveCount(0);

  await page.goto("/jogo?id=50");
  await expect(page.getByRole("heading", { level: 1, name: "Jogo 50" })).toBeVisible();
  await expect(page.getByText("Sinopse fictícia.")).toBeVisible();
  await expect(page.getByText("Na lista de desejos")).toBeVisible();
  await page.getByRole("button", { name: "Opções de Jogo 50" }).click();
  await page.getByRole("menuitem", { name: REMOVE }).click();
  await expect.poll(() => state.items.length).toBe(1);

  await page.route("**/api/family", (route) =>
    route.fulfill({
      json: {
        family: { members: [], readAt: now },
        games: [{ appId: 2, name: "Emprestado", excluded: 0, owners: ["7"] }],
      },
    }),
  );
  await page.goto("/jogo?id=2");
  await page.getByRole("button", { name: "Opções de Emprestado" }).click();
  await expect(page.getByText("Sua família empresta este jogo")).toBeVisible();
  await page.getByRole("menuitem", { name: ADD }).click();
  await expect.poll(() => state.items.length).toBe(2);
  await page.goto("/jogo?id=77");
  await expect(page.getByRole("heading", { name: "Jogo não encontrado" })).toBeVisible();
});

test("a confirmação desfaz e some sozinha", async ({ page, isMobile }) => {
  const state = await serve(page);
  await page.goto("/loja");
  const card = cardOf(page, "Jogo 30");
  const notice = page.getByText("Jogo 30 foi para a sua lista de desejos");
  await choose(card, isMobile, ADD);
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(notice).toHaveCount(0);
  await expect.poll(() => state.items.length).toBe(0);
  await choose(card, isMobile, ADD);
  await expect(notice).toBeVisible();
  await expect(notice).toHaveCount(0, { timeout: 12_000 });
  await expect.poll(() => state.items.length).toBe(1);
});

test("falha ao salvar desfaz a marca e avisa", async ({ page, isMobile }) => {
  const state = await serve(page);
  state.offline = true;
  await page.goto("/loja");
  const card = cardOf(page, "Jogo 30");
  await choose(card, isMobile, ADD);
  await expect(page.getByText("Não foi possível salvar.")).toBeVisible();
  await expect(card.getByText("Na lista de desejos")).toHaveCount(0);
  await expect(page.getByText(/foi para a sua lista/)).toHaveCount(0);
  state.offline = false;
  await choose(card, isMobile, ADD);
  await expect(card.getByText("Na lista de desejos").first()).toBeVisible();
  await expect(page.getByText("Não foi possível salvar.")).toHaveCount(0);
});

const LIST = [
  wish(10, "Cheio"),
  wish(11, "Barato", 70),
  wish(12, "Médio", 20, { dealSince: now - 30 * DAY }),
  wish(13, "Comprado", 0, { ownedSince: now - DAY }),
  wish(14, "Sumido", 0, { game: null }),
];

test("mostra preço, filtra e ordena a lista", async ({ page }) => {
  await serve(page, LIST);
  await page.goto("/desejos");
  await expect(cards(page)).toHaveCount(5);
  const cheap = cards(page).filter({ hasText: "Barato" });
  for (const text of [
    "70%",
    /30,00/,
    "Nova promoção",
    "Menor preço visto pelo site desde",
    "Loja: Steam. Preço verificado",
  ]) {
    await expect(cheap.getByText(text).first()).toBeVisible();
  }
  await expect(cheap.getByRole("link", { name: /Ver na Steam/ })).toHaveAttribute(
    "href",
    "https://store.steampowered.com/app/11",
  );
  await expect(cards(page).filter({ hasText: "Comprado: na sua conta" })).toHaveCount(1);

  const filter = (name: RegExp) =>
    page.getByRole("group", { name: "Mostrar" }).getByRole("button", { name });
  await filter(/^Em promoção/).click();
  await expect(cards(page).getByRole("heading")).toHaveText(["Barato", "Médio"]);
  await page.getByRole("button", { name: /^Ordenar/ }).click();
  await page.getByRole("radio", { name: "Maior preço" }).click();
  await page.keyboard.press("Escape");
  await expect(cards(page).getByRole("heading")).toHaveText(["Médio", "Barato"]);
  await page.reload();
  await expect(cards(page).getByRole("heading")).toHaveText(["Médio", "Barato"]);
  for (const [name, title] of [
    [/^Sem promoção/, "Cheio"],
    [/^Comprados/, "Comprado"],
    [/^Indisponíveis/, "Sumido"],
  ] as const) {
    await filter(name).click();
    await expect(cards(page).getByRole("heading")).toHaveText([title]);
  }
});

test("tira vários de uma vez, com confirmação", async ({ page }) => {
  const state = await serve(page, LIST);
  await page.goto("/desejos");
  await page.getByRole("button", { name: "Selecionar vários" }).click();
  await page.getByRole("checkbox", { name: "Selecionar Cheio" }).click();
  await page.getByRole("checkbox", { name: "Selecionar Sumido" }).click();
  await page.getByRole("button", { name: "Tirar selecionados" }).click();
  await expect(page.getByText("Tirar 2 jogos da lista?")).toBeVisible();
  expect(state.items).toHaveLength(5);
  await page.getByRole("button", { name: "Tirar da lista", exact: true }).click();
  await expect(cards(page)).toHaveCount(3);
  await expect.poll(() => state.items.length).toBe(3);
});

test("avisa da promoção no canto e no menu, e marca um ou todos como lidos", async ({
  page,
  isMobile,
}) => {
  const state = await serve(page, LIST, [
    alert(11, "Barato"),
    alert(12, "Médio", { percent: 20, price: 8_000, endsAt: now - 60 }),
  ]);
  await page.goto("/biblioteca");
  const notice = page.getByText("2 jogos da sua lista entraram em promoção");
  await expect(notice).toBeVisible();
  await expect(
    page.getByText(/Barato: De R\$\s100,00 por R\$\s30,00, 70% de desconto/),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver Barato" })).toHaveAttribute(
    "href",
    "https://store.steampowered.com/app/11",
  );
  if (!isMobile) await expect(page.getByRole("link", { name: /Desejos 2 avisos/ })).toBeVisible();
  // Continua ali até a pessoa ver.
  await page.reload();
  await page.getByRole("link", { name: "Ver a lista" }).click();
  await expect(notice).toHaveCount(0);
  const alerts = page.getByRole("region", { name: "Entraram em promoção" }).getByRole("listitem");
  await expect(alerts).toHaveCount(2);
  await expect(alerts.nth(1)).toContainText("Esta promoção já terminou");
  await page.getByRole("button", { name: "Marcar como lido: Barato" }).click();
  await expect(alerts).toHaveCount(1);
  await expect.poll(() => state.alerts.filter(({ seen }) => seen).length).toBe(1);
  await page.goto("/biblioteca");
  await expect(page.getByText("Médio entrou em promoção")).toBeVisible();
  await page.goto("/desejos");
  await page.getByRole("button", { name: "Marcar todos como lidos" }).click();
  await page.getByRole("button", { name: "Ver avisos anteriores" }).click();
  await expect(alerts).toHaveCount(2);
  await page.goto("/biblioteca");
  await expect(page.getByRole("heading", { level: 1, name: "Biblioteca" })).toBeVisible();
  await expect(page.getByText(/em promoção/)).toHaveCount(0);
});

test("guarda as preferências e copia a lista da Steam", async ({ page }) => {
  const state = await serve(page);
  await page.goto("/desejos");
  await expect(page.getByText("Sua lista está vazia")).toBeVisible();
  await page.getByRole("button", { name: "Copiar da Steam" }).click();
  await expect(page.getByText("1 jogo copiado da Steam.")).toBeVisible();
  await expect(cards(page)).toHaveCount(1);
  await page.getByRole("radio", { name: "Tirar da lista sozinho" }).click();
  await page.getByRole("checkbox", { name: "Mostrar minha lista à família" }).click();
  await expect.poll(() => state.settings).toEqual({ keepOwned: false, shareFamily: true });
});

test("a página cabe na tela, do celular ao tablet", async ({ page }) => {
  await serve(page, LIST);
  for (const width of [360, 768, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/desejos");
    await expect(cards(page)).toHaveCount(5);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra, `${width}px`).toBe(0);
  }
});
