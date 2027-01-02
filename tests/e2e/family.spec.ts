import { expect, type Page, test } from "./test";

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
  modes: [],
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
    game(4, "Cozinha maluca", ["1", "2"], { tags: [4136, 1685] }),
    game(5, "Um nome de jogo muito comprido ".repeat(4), ["2", "3"], { tags: [19, 122, 1685] }),
  ],
};

const [ACTION, RPG, COOP, FUNNY] = [19, 122, 1685, 4136];
const offer = (appId: number, name: string, tags: number[], change = {}) => ({
  appId,
  name,
  imageUrl: "https://shared.akamai.steamstatic.com/x.jpg",
  bannerUrl: null,
  tags,
  releasedAt: now - 9e7,
  reviews: { positive: 95, count: 5000 },
  free: false,
  familySharing: true,
  price: { now: 5000, before: 10_000, percent: 50, endsAt: now + 86_400 },
  ...change,
});
const SHOP: Record<string, object[]> = {
  deals: [
    offer(50, "Compartilhável", [ACTION, RPG, COOP]),
    offer(51, "Não compartilhável", [ACTION, RPG], { familySharing: false }),
    offer(1, "Aventura emprestada", [ACTION, RPG]),
  ],
  silly: [
    offer(60, "Besta à venda", [FUNNY, COOP]),
    offer(61, "Besta de graça", [FUNNY, COOP], { free: true, price: null }),
    offer(62, "Besta sem família", [FUNNY, COOP], { familySharing: false }),
  ],
};
const person = (steamId: string, tags: [number, number][]) => ({ steamId, games: 9, tags });
const GROUP = {
  people: [person("1", [[ACTION, 1], [RPG, 0.8]]), person("2", [[RPG, 1], [ACTION, 0.7]])], // prettier-ignore
  games: [
    {
      appId: 2,
      name: "Corrida de todos",
      imageUrl: null,
      tags: [],
      owners: ["1", "2"],
      players: ["1", "2"],
      finished: [],
    },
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
  await page.route("**/api/shop/**", (route) => {
    const name = new URL(route.request().url()).pathname.split("/").at(-1)!;
    return route.fulfill({ json: { games: SHOP[name] ?? [], checkedAt: now } });
  });
  await page.route("**/api/discover", (route) =>
    route.fulfill({ json: { banners: [], notGames: [], recommended: [] } }),
  );
  await page.route("**/api/family/group", (route) => route.fulfill({ json: GROUP }));
  await page.route("**/api/family/wishlist", (route) =>
    route.fulfill({ json: { people: [], games: [], pending: 0 } }),
  );
  await page.route("**/api/family", (route) =>
    route.fulfill({ status, json: family ?? { family: null, games: [] } }),
  );
  await page.goto(path);
}
const names = (page: Page, list = "Jogos") =>
  page.getByRole("list", { name: list }).getByRole("heading", { level: 3 });

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const row = (page: Page, list: string) =>
  page.getByRole("list", { name: list, exact: true }).getByRole("listitem");

/** Abre uma aba de um bloco da página. */
const tab = (page: Page, block: string, name: RegExp) =>
  page.getByRole("tablist", { name: block }).getByRole("tab", { name }).click();

test("uma página curta: visão geral, em comum, juntos, compras e bestas", async ({ page }) => {
  await open(page, "/familia");
  await expect(page.getByRole("heading", { level: 1, name: "Família", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "Visão geral",
    "Jogos em comum",
    "Para jogar juntos",
    "Próximas compras",
    "Jogos Bestas",
  ]);
  const people = page.getByRole("list", { name: "Quem está na conta" });
  await expect(people.getByRole("listitem")).toHaveText([/Você/, /Bia/]);
  // Caio não usa o site: aparece como fora da conta, sem gosto inventado.
  await expect(page.getByText(/Fora da conta por enquanto: Caio/)).toBeVisible();
  const overview = page.getByRole("region", { name: "Visão geral" });
  await expect(overview.getByRole("list", { name: "Gêneros" })).toContainText("RPG");
  await expect(overview).toContainText(/Compartilhados\s*4/);

  await expect(row(page, "Jogos em comum").first()).toContainText("Todos já jogaram");
  await tab(page, "O que jogar juntos", /^Para revezar/);
  const next = row(page, "Para revezar");
  await expect(next).toHaveCount(1);
  await expect(next).toContainText("2 cópias: até 2 jogam juntos");

  // O que é de jogar junto fica ali, e não se repete nas compras.
  await tab(page, "O que jogar juntos", /^Para comprar/);
  const buy = row(page, "Para comprar e jogar juntos");
  await expect(buy).toHaveCount(1);
  await expect(buy).toContainText("Compartilhável");
  await expect(buy).toContainText("que todos jogam");
  await expect(buy).toContainText("Juntos ao mesmo tempo: 3 cópias");
  await expect(row(page, "Próximas compras")).toHaveCount(0);
  await expect(page.getByText(/Nada para comprar agora/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver na Biblioteca" })).toHaveAttribute(
    "href",
    "/biblioteca?familia=compartilhados",
  );
  expect(await overflow(page)).toBe(0);
});

test("mostra uma linha de cada grupo, e o resto só a pedido", async ({ page }) => {
  await open(page, "/familia", {
    ...FAMILY,
    games: Array.from({ length: 9 }, (_, index) =>
      game(index + 1, `Jogo ${index + 1}`, ["1", "2"]),
    ),
  });
  await expect(row(page, "Jogos em comum")).toHaveCount(6);
  await page.getByRole("button", { name: /^Mostrar mais 3\s*: Jogos em comum/ }).click();
  await expect(row(page, "Jogos em comum")).toHaveCount(9);
  await page.getByRole("button", { name: /^Mostrar menos\s*: Jogos em comum/ }).click();
  await expect(row(page, "Jogos em comum")).toHaveCount(6);
});

test("escolhe quem vai jogar, e o grupo fica no endereço", async ({ page }) => {
  const online = { modes: [1, 38] };
  await open(page, "/familia", {
    ...FAMILY,
    games: [
      game(1, "Masmorra a três", ["1", "2", "3"], online),
      game(2, "Duelo a dois", ["1", "2"], online),
      game(3, "Confusão no sofá", ["2"], { modes: [24, 44] }),
      game(4, "Aventura de um só", ["1", "2", "3"]),
    ],
  });
  // Os que já estão em "Jogos em comum" vão para o fim.
  await expect(names(page, "Para jogar juntos")).toHaveText([
    "Confusão no sofá",
    "Masmorra a três",
  ]);
  await expect(page.getByText("3 cópias: uma para cada um")).toBeVisible();
  await tab(page, "O que jogar juntos", /^Faltam cópias/);
  await expect(names(page, "Faltam cópias")).toHaveText(["Duelo a dois"]);

  const caio = page.getByRole("button", { name: "Caio" });
  await expect(caio).toHaveAttribute("aria-pressed", "true");
  await caio.click();
  await expect(page).toHaveURL(/grupo=1,2$/);
  await expect(names(page, "Faltam cópias")).toHaveCount(0);
  await tab(page, "O que jogar juntos", /^A família já tem/);
  await expect(names(page, "Para jogar juntos")).toHaveCount(3);

  // Não sobra menos de duas pessoas.
  const bia = page.getByRole("button", { name: "Bia" });
  await expect(bia).toHaveAttribute("aria-disabled", "true");
  await bia.click({ force: true });
  await expect(bia).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(caio).toHaveAttribute("aria-pressed", "false");
  expect(await overflow(page)).toBe(0);
});

test("o Início mostra o que a família pode comprar e o que está parado", async ({ page }) => {
  await open(page, "/");
  const family = page.getByRole("region", { name: "Na sua Família" });
  await expect(family.getByRole("link", { name: "Abrir a Família" })).toHaveAttribute(
    "href",
    "/familia",
  );
  const buy = row(page, "Jogos bons para comprar");
  await expect(buy).toHaveCount(1);
  await expect(buy).toContainText("Compartilhável");
  // Sem o que alguém já jogou, o bloqueado nem os bestas.
  const parked = row(page, "Vocês têm e ainda não jogaram");
  await expect(parked).toHaveCount(1);
  await expect(parked).toContainText("Bia e Caio têm");
  await expect(parked).toContainText("2 cópias");
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("uma falha da família não derruba o Início", async ({ page }) => {
  await open(page, "/", FAMILY, 500);
  await expect(page.getByText("A família não carregou")).toBeVisible();
  await expect(page.getByRole("region", { name: "Novidades da Loja" })).toBeVisible();
});

test("Jogos Bestas têm área própria na página da família", async ({ page }) => {
  await open(page, "/familia");
  await expect(page.getByRole("region", { name: "Jogos Bestas", exact: true })).toBeVisible();
  await expect(row(page, "Jogos Bestas da família")).toContainText(["Cozinha maluca"]);
  await tab(page, "Jogos Bestas", /^Para comprar/);
  await expect(row(page, "Jogos Bestas para comprar")).toHaveCount(1);
  await expect(row(page, "Jogos Bestas para comprar")).toContainText("Besta à venda");
  await tab(page, "Jogos Bestas", /^De graça/);
  await expect(row(page, "Jogos Bestas de graça")).toContainText(["Besta de graça"]);
  await expect(page.getByText("Besta sem família")).toHaveCount(0);
  expect(await overflow(page)).toBe(0);
});

test("uma falha no grupo ou na loja não derruba o resto da família", async ({ page }) => {
  await open(page, "/familia");
  await page.route("**/api/shop/**", (route) => route.fulfill({ status: 502, json: {} }));
  await page.reload();
  await expect(
    page
      .getByRole("region", { name: "Próximas compras" })
      .getByText(/A loja da Steam não respondeu/),
  ).toBeVisible();
  await expect(row(page, "Jogos em comum")).toHaveCount(3);
  await expect(row(page, "Jogos Bestas da família")).toHaveCount(1);
  await page.route("**/api/family/group", (route) => route.fulfill({ status: 500, json: {} }));
  await page.reload();
  await expect(page.getByText("Não foi possível juntar os gostos")).toBeVisible();
  await page.goto("/biblioteca");
  await expect(names(page)).toHaveCount(4);
});

test("com uma pessoa só no site, explica o que falta", async ({ page }) => {
  await open(page, "/familia");
  await page.route("**/api/family/group", (route) =>
    route.fulfill({ json: { people: GROUP.people.slice(0, 1), games: [] } }),
  );
  await page.reload();
  await expect(page.getByText(/Ainda falta gente para falar em gosto da família/)).toBeVisible();
  await expect(page.getByRole("tab", { name: /Para revezar/ })).toHaveCount(0);
});

/** Marca uma opção no painel de filtros e o fecha. */
async function mark(page: Page, option: string) {
  await page.getByRole("button", { name: /^Filtros/ }).click();
  await page.getByRole("dialog", { name: "Filtros" }).getByText(option, { exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Filtros" })).toBeHidden();
}

test("a Biblioteca mostra a família, filtra por dono e guarda no endereço", async ({ page }) => {
  await open(page, "/biblioteca?ordem=nome");
  const family = page.getByRole("region", { name: "Na sua família" });
  await expect(family).toContainText("4 jogos compartilhados, com 8 cópias somando todos");
  await expect(family).toContainText("2 que você não tem e 3 com mais de uma cópia");
  await expect(family).toContainText("Fora dessa conta, 1 não é compartilhado");
  await expect(family.getByRole("button", { name: /Bia/ })).toContainText("4 jogos1 exclusivo");
  await expect(names(page)).toHaveText([
    "Aventura emprestada",
    "Corrida de todos",
    "Cozinha maluca",
    /^Um nome de jogo/,
  ]);
  await expect(page.getByText("3 cópias", { exact: true })).toBeVisible();

  const caio = family.getByRole("button", { name: /Caio/ });
  await caio.click();
  await expect(caio).toHaveAttribute("aria-pressed", "true");
  await expect(names(page)).toHaveText(["Corrida de todos", /^Um nome de jogo/]);
  await expect(page).toHaveURL(/dono=3&ordem=nome/);
  await page.reload();
  await expect(names(page)).toHaveText(["Corrida de todos", /^Um nome de jogo/]);
  await page.getByRole("button", { name: "Tirar o filtro Família Steam: Jogos de Caio" }).click();
  await expect(names(page)).toHaveCount(4);

  await mark(page, "Mais de uma cópia");
  await expect(names(page)).toHaveCount(3);
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  // O que a Steam não empresta só aparece aqui, com o motivo e sem o botão de jogar.
  await mark(page, "Não compartilhados");
  await expect(names(page)).toHaveText(["Desafio bloqueado"]);
  await expect(page.getByText("A distribuidora não permite compartilhar")).toBeVisible();
  await expect(page.getByRole("link", { name: "Jogar Desafio bloqueado" })).toBeHidden();

  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
});

test("link antigo da lista da família abre o mesmo na Biblioteca", async ({ page }) => {
  await open(page, "/familia?dono=3");
  await expect(page).toHaveURL(/\/biblioteca\?dono=3&familia=compartilhados&ordem=nome$/);
  await expect(names(page)).toHaveText(["Corrida de todos", /^Um nome de jogo/]);
  await page.goto("/biblioteca?dono=999");
  await expect(names(page)).toHaveCount(4);
});

test("sem família conectada, a Biblioteca não mostra a parte dela", async ({ page }) => {
  await open(page, "/biblioteca", null);
  await expect(page.getByRole("heading", { level: 1, name: "Biblioteca" })).toBeVisible();
  await expect(page.getByText("Nenhuma sessão ainda")).toBeVisible();
  await expect(page.getByRole("region", { name: "Na sua família" })).toHaveCount(0);
});

test("os jogos da família entram na Biblioteca e têm página", async ({ page }) => {
  await open(page, "/biblioteca");
  await expect(names(page, "Jogos").first()).toHaveText("Aventura emprestada");
  await expect(names(page, "Jogos")).toHaveCount(4);
  await expect(page.getByText("Da família: Bia", { exact: true })).toBeVisible();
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

test("a lista de desejos lê aos poucos, separa o que já há na família e diz quem falta", async ({
  page,
}) => {
  await open(page, "/familia");
  let asked = 0;
  await page.route("**/api/family/wishlist", (route) => {
    if (route.request().method() === "POST") {
      asked += 1;
      return route.fulfill({ json: { pending: 2 - asked } });
    }
    const games = [
      { game: offer(70, "Desejado por dois", [], { price: null }), wantedBy: ["2", "1"] },
      { game: offer(71, "Desejado em promoção", []), wantedBy: ["2"] },
      { game: offer(1, "Aventura emprestada", []), wantedBy: ["1"] },
    ];
    return route.fulfill({
      json: {
        people: [
          { steamId: "1", total: 2 },
          { steamId: "2", total: asked < 2 ? null : 0 },
        ],
        games: asked < 2 ? [] : games,
        pending: 2 - asked,
      },
    });
  });
  await page.goto("/familia");
  const section = page.getByRole("region", { name: "Próximas compras" });
  await expect(names(page, "Próximas compras")).toHaveCount(0);
  const buy = row(page, "Próximas compras");
  await expect(buy).toHaveText([/Desejado por dois.*Você e Bia querem/, /Desejado em promoção/]);
  await expect(buy.nth(1)).toContainText("50%");
  const only = (name: RegExp) =>
    section.getByRole("group", { name: "Mostrar nas compras" }).getByRole("button", { name });
  await only(/^Mais de uma pessoa quer/).click();
  await expect(buy).toHaveCount(1);
  await only(/^A família já tem/).click();
  await expect(row(page, "Desejados que a família já tem")).toContainText("Quem tem: Bia");
  await section.getByText("De onde vêm os desejos").click();
  await expect(section.getByText(/Nenhum jogo visível: Bia/)).toBeVisible();
  await expect(section.getByText(/por não usar este site: Caio/)).toBeVisible();
  expect(asked).toBe(2);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});
