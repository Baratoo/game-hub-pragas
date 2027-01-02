import { expect, NO_WISHES, type Page, test } from "./test";

const now = Math.floor(Date.now() / 1000);
const [RPG, FANTASY, RACING, CARS] = [122, 1684, 699, 1644];
const sync = {
  configured: true,
  attemptedAt: now,
  syncedAt: now,
  library: "ok",
  achievements: "ok",
  pendingAchievements: 0,
};
const mine = (appId: number, name: string, minutes: number, recentMinutes: number | null) => ({
  appId,
  name,
  imageUrl: null,
  capsuleUrl: null,
  owned: true,
  addedAt: null,
  program: false,
  tags: [RPG, FANTASY],
  achievements: null,
  steamApi: { minutes, recentMinutes, lastPlayedAt: now - 86_400 },
  steamLocal: null,
  collector: null,
  family: null,
  installed: [],
  workshop: null,
  favorite: false,
  status: null,
});
const LIBRARY = [
  mine(1, "Reino fictício", 6000, 600),
  mine(2, "Dragão fictício", 9000, null),
  mine(3, "Masmorra fictícia", 3000, null),
];
const offer = (appId: number, name: string, tags = [RPG, FANTASY], percent = 0) => ({
  appId,
  name,
  imageUrl: "https://shared.akamai.steamstatic.com/x.jpg",
  bannerUrl: "https://shared.akamai.steamstatic.com/b.jpg",
  tags,
  releasedAt: now - 900 * 86_400,
  reviews: { positive: 95, count: 5000 },
  free: false,
  price: { now: 10_000 - percent * 100, before: 10_000, percent, endsAt: now + 86_400 },
});
const many = (from: number, name: string, total: number, tags?: number[], percent?: number) =>
  Array.from({ length: total }, (_, i) => offer(from + i, `${name} ${i + 1}`, tags, percent));

const TOP = [
  offer(1, "Reino fictício"),
  offer(700, "Um nome de jogo muito comprido ".repeat(4), [RACING, CARS], 60),
  ...many(701, "Vendido", 8, [RACING, CARS]),
];

type Options = { games?: object[]; broken?: string[] };

async function open(page: Page, { games = LIBRARY, broken = [] }: Options = {}) {
  const searches: string[] = [];
  const previews: string[] = [];
  await page.route("https://video.akamai.steamstatic.com/**", (route) => route.abort());
  await page.route("https://*.steamstatic.com/**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: "<svg xmlns='http://www.w3.org/2000/svg'/>",
    }),
  );
  await page.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/api", "");
    if (broken.includes(path)) return route.fulfill({ status: 502, json: {} });
    const list = (items: object[]) => ({ games: items, checkedAt: now - 600 });
    if (path === "/shop/search") {
      searches.push(url.search);
      const cheap = url.searchParams.get("deals") === "1";
      return route.fulfill({
        json: list(
          cheap ? many(300, "Oferta parecida", 14, undefined, 50) : many(400, "Parecido", 20),
        ),
      });
    }
    if (path.startsWith("/store/")) {
      previews.push(path);
      const video = "https://video.akamai.steamstatic.com/store_trailers/x.webm";
      return route.fulfill({
        json: {
          about: `Sinopse do jogo ${path.split("/").at(-1)}.`,
          tags: ["RPG"],
          developer: "Estúdio fictício",
          releasedAt: now,
          reviews: { positive: 95, count: 5000 },
          trailer: [{ type: "video/webm", url: video }],
          bannerUrl: null,
        },
      });
    }
    const answers: Record<string, object> = {
      "/me": { name: "Ana", steamId: "1", summary: {}, devices: [] },
      "/sessions": { items: [], next: null },
      "/local": { games, removed: [], events: [], sync },
      "/wishlist": NO_WISHES,
      "/family": { family: null, games: [] },
      "/discover": {
        recommended: [
          {
            because: { appId: 2, name: "Dragão fictício", finished: true },
            games: [
              {
                appId: 950,
                name: "Gruta fictícia",
                imageUrl: "https://shared.akamai.steamstatic.com/x.jpg",
                positive: 95,
              },
            ],
          },
        ],
      },
      "/shop/new": list(many(500, "Novidade", 6, [RACING, CARS])),
      "/shop/deals": list(many(600, "Promoção", 6, [RACING, CARS], 75)),
      "/shop/top": list(TOP),
      "/shop/played": list([offer(1, "Reino fictício"), ...many(750, "Jogado", 9, [RACING])]),
    };
    return route.fulfill({ json: answers[path] ?? {} });
  });
  await page.goto("/loja");
  return { searches, previews };
}
const shelf = (page: Page, name: string) =>
  page.getByRole("list", { name, exact: true }).getByRole("listitem");
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("mostra sugestões pessoais com motivo, preço e desconto", async ({ page }) => {
  const { searches } = await open(page);
  await expect(page.getByRole("heading", { name: "Recomendados para você" })).toBeVisible();
  await expect(shelf(page, "Recomendados para você")).toHaveCount(12);
  await expect(
    shelf(page, "Recomendados para você")
      .first()
      .getByText(/Parecido com .+ fictíci/),
  ).toBeVisible();

  const deal = shelf(page, "Ofertas que combinam com você").first();
  await expect(deal).toContainText("50%");
  await expect(deal).toContainText(/R\$\s100,00/);
  await expect(deal).toContainText(/R\$\s50,00/);

  // Só os números dos gêneros saem do navegador.
  expect(searches.length).toBeGreaterThan(0);
  for (const search of searches) expect(search).toMatch(/^\?tags=\d+,\d+(&deals=1)?$/);

  // O jogo que a pessoa já tem aparece só na lista geral, com aviso.
  const top = page.getByRole("region", { name: "Mais vendidos" }).getByRole("listitem");
  await expect(top).toHaveCount(10);
  await expect(top.first()).toContainText("Na sua biblioteca");
  await expect(
    page.getByText("Este site não tem vínculo com a Valve", { exact: false }),
  ).toBeVisible();
  expect(await overflow(page)).toBe(0);
});

test("sugere parecidos com o que a pessoa zerou", async ({ page, isMobile }) => {
  await open(page);
  const similar = page.getByRole("region", { name: "Parecidos com os seus jogos" });
  await expect(similar.getByText("Porque você zerou Dragão fictício")).toBeVisible();
  const game = similar.getByRole("link", { name: /Gruta fictícia/ });
  await expect(game).toHaveAttribute("href", "https://store.steampowered.com/app/950");
  test.skip(isMobile, "No toque, a prévia é outra.");
  await game.hover();
  const showcase = page.locator('[data-slot="showcase"]');
  await expect(showcase).toContainText("Sinopse do jogo 950.");
  await expect(showcase.getByRole("link", { name: "Ver na Steam" })).toHaveAttribute(
    "href",
    "https://store.steampowered.com/app/950",
  );
  await page.keyboard.press("Escape");
  await expect(showcase).toHaveCount(0);
});

test("rankings numeram em alta, mais jogados e mais vendidos", async ({ page }) => {
  await open(page);
  for (const [name, total] of [
    ["Em alta na Steam", 6],
    ["Mais jogados", 10],
    ["Mais vendidos", 10],
  ] as const) {
    const items = shelf(page, name);
    await expect(items).toHaveCount(total);
    await expect(items.first()).toContainText("1º lugar");
    await expect(items.nth(1)).toContainText("2º lugar");
  }
  await expect(shelf(page, "Mais jogados").first()).toContainText("Na sua biblioteca");
});

test("o destaque escolhido nunca deixa o banner vazio e continua ao voltar para a Loja", async ({
  page,
  isMobile,
}) => {
  await open(page);
  const area = page.getByRole("region", { name: "Destaques para você" });
  const covers = area
    .getByRole("group", { name: "Escolher o destaque" })
    .locator("button[aria-pressed]");
  await expect(covers).toHaveCount(5);
  // A medição começa com a primeira arte já à vista: o que importa é a troca.
  await expect(area.locator('[data-slot="highlight-art"]')).toHaveCSS("opacity", "1");
  // Conta, quadro a quadro, se em algum momento nenhuma arte está inteira à vista.
  await page.evaluate(() => {
    const state = window as unknown as { empty: number; frames: number };
    state.empty = state.frames = 0;
    const look = () => {
      const arts = [...document.querySelectorAll('[data-slot="highlight-art"]')];
      state.frames += 1;
      if (!arts.some((art) => getComputedStyle(art).opacity === "1")) state.empty += 1;
      requestAnimationFrame(look);
    };
    look();
  });
  for (const index of [2, 4, 1, 3]) {
    await covers.nth(index).click();
    await expect(covers.nth(index)).toHaveAttribute("aria-pressed", "true");
  }
  await expect(area.locator('[data-slot="highlight-art"]')).toHaveCount(1);
  const seen = await page.evaluate(() => {
    const { empty, frames } = window as unknown as { empty: number; frames: number };
    return { empty, frames };
  });
  expect(seen.frames).toBeGreaterThan(10);
  expect(seen.empty).toBe(0);

  const chosen = await area.getByRole("heading", { level: 3 }).textContent();
  const visit = async (name: string) => {
    if (isMobile && name === "Computadores")
      await page.getByRole("button", { name: "Abrir o menu" }).click();
    await page.getByRole("link", { name, exact: true }).click();
  };
  await visit("Computadores");
  await expect(page.getByRole("heading", { level: 1, name: "Computadores" })).toBeVisible();
  await visit("Loja");
  await expect(area.getByRole("heading", { level: 3 })).toHaveText(chosen!);
});

test("ao abrir uma prévia, o texto das vizinhas não sai do lugar na vertical", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "No toque, a prévia é outra.");
  await open(page);
  // Só as capas: a prévia aberta também tem uma lista, a de gêneros.
  const items = page
    .getByRole("list", { name: "Ofertas que combinam com você", exact: true })
    .locator("> li");
  await items.first().scrollIntoViewIfNeeded();
  const textTop = () =>
    items.nth(1).evaluate((item) => {
      const text = item.querySelector("[title]")!.getBoundingClientRect();
      return Math.round(text.top - item.getBoundingClientRect().top);
    });
  const before = await textTop();
  await items.first().hover();
  await expect(items.first().locator('[data-slot="shop-preview"]')).toBeVisible();
  for (let frame = 0; frame < 6; frame++) {
    expect(await textTop()).toBe(before);
    await page.waitForTimeout(50);
  }
  // Aberta, a capa não mantém o contorno de quando era só capa.
  await expect(items.first()).not.toHaveClass(/group\/game/);
});

test("os destaques trocam só pela pessoa, também com o teclado", async ({ page }) => {
  await open(page);
  const picker = page.getByRole("group", { name: "Escolher o destaque" });
  const covers = picker.locator("button[aria-pressed]");
  await expect(covers).toHaveCount(5);
  await expect(covers.first()).toHaveAttribute("aria-pressed", "true");
  const title = page.getByRole("region", { name: "Destaques para você" }).getByRole("heading", {
    level: 3,
  });
  const before = await title.textContent();

  await covers.nth(2).focus();
  await page.keyboard.press("Enter");
  await expect(covers.nth(2)).toHaveAttribute("aria-pressed", "true");
  await expect(title).toHaveCount(1);
  expect(await title.textContent()).not.toBe(before);
  await expect(page.getByText("Descoberta, fora do que você costuma jogar")).toHaveCount(1);
});

test("o destaque toca o trailer no banner, um por vez e só com o mouse ou o foco ali", async ({
  page,
  isMobile,
}) => {
  const { previews } = await open(page);
  const area = page.getByRole("region", { name: "Destaques para você" });
  const covers = area
    .getByRole("group", { name: "Escolher o destaque" })
    .locator("button[aria-pressed]");
  await expect(covers).toHaveCount(5);
  // A descrição do destaque à vista carrega logo; o vídeo, só quando a pessoa pede.
  await expect(area.getByText(/Sinopse do jogo/)).toBeVisible();
  expect(previews).toHaveLength(1);
  await expect(page.locator("video")).toHaveCount(0);
  test.skip(isMobile, "No toque, o destaque mostra só a imagem.");

  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  await area.getByRole("heading", { level: 3 }).hover();
  await expect(area.locator("video")).toHaveCount(1);
  await expect(area.locator("video")).toHaveJSProperty("muted", true);
  expect(previews).toHaveLength(1);
  await covers.nth(3).click();
  await expect.poll(() => previews.length).toBe(2);
  await expect(page.locator("video")).toHaveCount(1);
  expect(await height()).toBe(before);

  // Depois do clique, sair dali não para o trailer: só chegar às fileiras de baixo.
  await page.mouse.move(0, 0);
  await page.waitForTimeout(600);
  await expect(area.locator("video")).toHaveCount(1);
  const recommended = page.getByRole("region", { name: "Recomendados para você" });
  await recommended.getByRole("heading", { level: 2 }).hover();
  await expect(page.locator("video")).toHaveCount(0);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(600);
  await expect(page.locator("video")).toHaveCount(0);

  // Sem clique, continua só com o mouse em cima.
  await area.getByRole("heading", { level: 3 }).hover();
  await expect(area.locator("video")).toHaveCount(1);
  await page.mouse.move(0, 0);
  await expect(page.locator("video")).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(area.locator("video")).toHaveCount(1);
});

test("nos destaques, o desconto chama mais que o preço, e só as capas trocam o jogo", async ({
  page,
  isMobile,
}) => {
  await open(page);
  const area = page.getByRole("region", { name: "Destaques para você" });
  const picker = area.getByRole("group", { name: "Escolher o destaque" });
  const covers = picker.getByRole("button");
  // Cinco capas e nada mais: sem setas. No toque, também o botão de opções do destaque.
  await expect(covers).toHaveCount(5);
  await expect(area.getByRole("button")).toHaveCount(isMobile ? 6 : 5);

  // Todas dão para alcançar, também no celular, onde a fileira rola e a página não.
  const last = covers.last();
  await last.click();
  await expect(last).toHaveAttribute("aria-pressed", "true");
  await expect(last).toBeInViewport({ ratio: 0.95 });
  expect(await overflow(page)).toBe(0);

  let deals = 0;
  for (let index = 0; index < 5; index += 1) {
    await covers.nth(index).click();
    const size = (text: RegExp) =>
      area
        .getByText(text)
        .filter({ visible: true })
        .last()
        .evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    if (
      (await area
        .getByText(/^Desconto de/)
        .filter({ visible: true })
        .count()) === 0
    )
      continue;
    deals += 1;
    expect(await size(/^Desconto de/)).toBeGreaterThan(await size(/^\s*por R\$/));
  }
  expect(deals).toBeGreaterThan(0);
  const link = area.getByRole("link", { name: /Ver na Steam/ });
  await link.hover();
  await expect(link).toHaveCSS("box-shadow", "none");
  await expect(link).toHaveCSS("background-image", "none");
});

test("com poucos dados, avisa e mostra só destaques gerais", async ({ page }) => {
  const { searches } = await open(page, { games: LIBRARY.slice(0, 1) });
  await expect(
    page.getByText("Ainda não dá para conhecer seu gosto", { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole("region", { name: "Destaques da Steam" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ofertas da Steam" })).toBeVisible();
  await expect(page.getByText(/Parecido com/)).toHaveCount(0);
  expect(searches).toEqual([]);
});

test("falha de uma lista não derruba as outras", async ({ page }) => {
  await open(page, { broken: ["/shop/new", "/shop/search", "/family"] });
  const trending = page.getByRole("region", { name: "Em alta na Steam" });
  await expect(trending.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Mais vendidos" }).getByRole("listitem"),
  ).toHaveCount(10);
  await expect(page.getByRole("heading", { name: "Recomendados para você" })).toBeVisible();
});

test("sem a Steam, explica o que fazer", async ({ page }) => {
  await open(page, { broken: ["/shop/new", "/shop/deals", "/shop/top", "/shop/played"] });
  await expect(page.getByText("A loja da Steam não respondeu")).toBeVisible();
  await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
});

const SECTIONS = [
  "Recomendados para você",
  "Ofertas que combinam com você",
  "Em alta na Steam",
  "Descobertas",
  "Mais vendidos",
];
const cards = (page: Page, name: string) =>
  page.getByRole("list", { name, exact: true }).locator(":scope > li");
const opened = (page: Page) => page.locator('[data-slot="shop-preview"]:not([inert])');

/** Capas inteiras à vista, a maior sobreposição entre vizinhas e as alturas da fileira e da página. */
const layout = (page: Page, name: string) =>
  page.getByRole("list", { name, exact: true }).evaluate((list) => {
    const area = list.getBoundingClientRect();
    const boxes = Array.from(list.children, (card) => card.getBoundingClientRect());
    return {
      visible: boxes.flatMap(({ left, right }, index) =>
        left >= area.left - 1 && right <= area.right + 1 ? [index] : [],
      ),
      overlap: Math.max(...boxes.slice(1).map(({ left }, index) => boxes[index]!.right - left)),
      height: area.height,
      page: document.documentElement.scrollHeight,
    };
  });

for (const name of SECTIONS) {
  test(`${name}: a capa cresce sem cobrir as vizinhas nem mover a página`, async ({
    page,
    isMobile,
  }) => {
    const { previews } = await open(page);
    await expect(cards(page, SECTIONS[0]!)).toHaveCount(12);
    // Nenhuma prévia da fileira é carregada antes de a pessoa pedir: só a descrição do destaque.
    expect(previews.length).toBeLessThan(2);
    test.skip(isMobile, "No toque, a prévia é outra.");

    await cards(page, name).first().scrollIntoViewIfNeeded();
    const rest = await layout(page, name);
    expect(rest.visible.length).toBeGreaterThan(2);
    // Começo, meio e fim: as bordas são onde a prévia poderia sair da fileira.
    for (const index of [0, 1, rest.visible.at(-1)!]) {
      const card = cards(page, name).nth(index);
      const width = (await card.boundingBox())!.width;
      await card.hover();
      const preview = card.locator('[data-slot="shop-preview"]');
      await expect(preview).toContainText("Sinopse do jogo");
      await expect(preview).toContainText(/R\$\s|Na sua biblioteca/);
      await expect(opened(page)).toHaveCount(1);
      await expect(page.locator("video")).toHaveCount(1);
      await expect(page.locator("video")).toHaveJSProperty("muted", true);
      await expect.poll(async () => (await card.boundingBox())!.width).toBeGreaterThan(width * 2);
      expect(await layout(page, name)).toEqual({ ...rest, overlap: expect.any(Number) });
      expect((await layout(page, name)).overlap).toBeLessThan(0);
      await page.mouse.move(0, 0);
      await expect(page.locator('[data-slot="shop-preview"]')).toHaveCount(0);
      await expect.poll(async () => (await card.boundingBox())!.width).toBeCloseTo(width, 0);
    }
    expect(await overflow(page)).toBe(0);
  });
}

test("a prévia da Loja também abre pelo teclado e fecha com Esc", async ({ page, isMobile }) => {
  test.skip(isMobile, "No toque, a prévia é outra.");
  await open(page);
  const name = "Em alta na Steam";
  await cards(page, name).first().locator("[data-game-link]").focus();
  // Passa da última capa à vista: a fileira rola, se alinha e só então abre.
  for (let index = 1; index < 6; index += 1) {
    await page.keyboard.press("Tab");
    const card = cards(page, name).nth(index);
    await expect(card.locator('[data-slot="shop-preview"]')).toContainText("Sinopse do jogo");
    await expect.poll(async () => (await layout(page, name)).visible).toContain(index);
  }
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-slot="shop-preview"]')).toHaveCount(0);
});

test("com menos movimento, a prévia não toca o trailer", async ({ page, isMobile }) => {
  test.skip(isMobile, "No toque, a prévia é outra.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { previews } = await open(page);
  await page
    .getByRole("region", { name: "Destaques para você" })
    .getByRole("heading")
    .last()
    .hover();
  await expect.poll(() => previews.length).toBe(1);
  // Mais que a espera do trailer.
  await page.waitForTimeout(600);
  await expect(page.locator("video")).toHaveCount(0);
  await cards(page, SECTIONS[0]!).first().hover();
  await expect(opened(page)).toContainText("Sinopse do jogo");
  await expect(page.locator("video")).toHaveCount(0);
});
