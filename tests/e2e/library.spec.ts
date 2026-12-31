import { expect, type Page, test } from "@playwright/test";

const at = new Date(2026, 4, 3, 20, 14).getTime() / 1000;
const recently = Math.floor(Date.now() / 1000) - 120;
const api = (minutes: number | null, recentMinutes: number | null = null) => ({
  minutes,
  recentMinutes,
  lastPlayedAt: minutes ? at : null,
});
const game = (appId: number, name: string, change = {}) => ({
  appId,
  name,
  imageUrl: null,
  capsuleUrl: "https://shared.akamai.steamstatic.com/capa.jpg",
  owned: true,
  addedAt: at,
  program: false,
  tags: [],
  achievements: null,
  steamApi: api(600),
  steamLocal: null,
  collector: null,
  family: null,
  installed: [],
  workshop: null,
  favorite: false,
  status: null,
  ...change,
});
const synced = {
  configured: true,
  attemptedAt: recently,
  syncedAt: recently,
  library: "ok",
  achievements: "ok",
  pendingAchievements: 0,
};
const games = [
  game(1, "Aventura fictícia", {
    tags: [21, 19],
    achievements: { unlocked: 2, total: 4 },
    steamApi: api(6000, 90),
  }),
  game(2, "Nunca aberto", { tags: [122], steamApi: api(0) }),
  game(3, "Tempo escondido", { steamApi: api(null) }),
  game(4, "Da família", { owned: false, family: { firstUsedAt: at, lastUsedAt: at } }),
  game(5, "Programa fictício", { program: true }),
];

async function open(page: Page, path: string, sync: object = {}, list: object[] = games) {
  await page.route("https://*.steamstatic.com/**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: "<svg xmlns='http://www.w3.org/2000/svg'/>",
    }),
  );
  const me = { name: "Ana", steamId: "1", summary: {}, devices: [] };
  await page.route("**/api/family", (route) =>
    route.fulfill({ json: { family: null, games: [] } }),
  );
  await page.route("**/api/me", (route) => route.fulfill({ json: me }));
  await page.route("**/api/sessions*", (route) =>
    route.fulfill({ json: { items: [], next: null } }),
  );
  await page.route("**/api/local", (route) =>
    route.fulfill({ json: { games: list, events: [], removed: [], sync: { ...synced, ...sync } } }),
  );
  await page.goto(path);
}
const names = (page: Page) =>
  page.getByRole("list", { name: "Jogos" }).getByRole("heading", { level: 3 });
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("mostra a conta inteira, com indicadores e links antigos", async ({ page }) => {
  await open(page, "/jogos?ordem=nome");
  await expect(page).toHaveURL(/\/biblioteca\?ordem=nome$/);
  await expect(names(page)).toHaveText([
    "Aventura fictícia",
    "Da família",
    "Nunca aberto",
    "Tempo escondido",
  ]);
  const list = page.getByRole("list", { name: "Jogos" });
  await expect(list.getByText("Nunca jogado", { exact: true })).toHaveCount(1);
  await expect(list.getByText("Sem tempo registrado")).toHaveCount(1);
  await expect(list.getByText("Aberto pela família")).toBeVisible();
  await expect(list.getByText("2/4")).toBeVisible();
  // Um jogo fora da conta não é contado como da pessoa.
  await expect(page.getByText("Mais 1 de fora da conta")).toBeVisible();
  await expect(page.getByText(/Conta Steam lida há 2 minutos/)).toBeVisible();
  await expect(page.getByText("2 conquistas", { exact: true })).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.goto("/biblioteca?filtro=familia");
  await expect(names(page)).toHaveText(["Da família"]);
});

test("o painel combina filtros, mostra o que está em uso e limpa tudo", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page, "/biblioteca?ordem=nome");
  await expect(names(page)).toHaveCount(4);
  // Fechado, nenhum filtro ocupa a página.
  await expect(page.getByRole("checkbox")).toHaveCount(0);

  const trigger = page.getByRole("button", { name: /^Filtros/ });
  const panel = page.getByRole("dialog", { name: "Filtros" });
  await trigger.click();
  await expect(panel).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  // Só os gêneros que os jogos têm.
  await expect(panel.getByRole("group", { name: "Gêneros" }).getByRole("checkbox")).toHaveCount(3);
  await panel.getByRole("checkbox", { name: "Aventura" }).click();
  await expect(names(page)).toHaveText(["Aventura fictícia"]);
  await panel.getByRole("checkbox", { name: "RPG" }).click();
  await expect(names(page)).toHaveText(["Aventura fictícia", "Nunca aberto"]);
  await panel.getByRole("radio", { name: "Menos jogados" }).click();
  await expect(names(page)).toHaveText(["Nunca aberto", "Aventura fictícia"]);
  await panel.getByRole("checkbox", { name: "100 h ou mais" }).click();
  await expect(names(page)).toHaveText(["Aventura fictícia"]);
  await expect(page).toHaveURL(/genero=21,122&horas=mais100&ordem=menos$/);

  // Recarregar mantém tudo, e o botão diz quantos filtros há.
  await page.reload();
  await expect(names(page)).toHaveText(["Aventura fictícia"]);
  await expect(trigger).toHaveAccessibleName("Filtros, 3 em uso");
  await page.getByRole("button", { name: "Tirar o filtro Tempo de jogo: 100 h ou mais" }).click();
  await expect(names(page)).toHaveCount(2);
  await page.getByRole("searchbox", { name: "Buscar jogo" }).fill("nunca");
  await expect(names(page)).toHaveText(["Nunca aberto"]);

  // Limpar tira os filtros, mas mantém a busca e a ordem.
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(page).toHaveURL(/\?busca=nunca&ordem=menos$/);
  await page.getByRole("searchbox", { name: "Buscar jogo" }).fill("");
  await expect(names(page)).toHaveCount(4);

  // Pelo teclado: abre, marca com espaço e fecha com Esc, devolvendo o foco.
  await trigger.focus();
  await page.keyboard.press("Enter");
  await panel.getByRole("checkbox", { name: "Programas" }).focus();
  await page.keyboard.press("Space");
  await expect(names(page)).toHaveText(["Programa fictício"]);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(errors).toEqual([]);
});

test("lê a conta sozinha quando está atrasada e atualiza a lista", async ({ page }) => {
  let read = false;
  await page.route("**/api/library/sync", (route) => {
    read = true;
    return route.fulfill({ json: synced });
  });
  await open(page, "/", { attemptedAt: null, syncedAt: null, library: null }, []);
  await page.route("**/api/local", (route) =>
    route.fulfill({
      json: {
        games: read ? games : [],
        events: [],
        sync: read ? synced : { ...synced, attemptedAt: null, syncedAt: null, library: null },
      },
    }),
  );
  await page.goto("/biblioteca");
  await expect(names(page)).toHaveCount(4);
  await expect(page.getByText(/Conta Steam lida agora|há 2 minutos/)).toBeVisible();

  // Sem botão: a leitura é automática.
  await expect(page.getByRole("button", { name: /Atualizar/ })).toHaveCount(0);
});

test("falha na leitura avisa sem esconder os jogos, e voltar à página tenta de novo", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/api/library/sync", (route) => {
    calls += 1;
    return route.fulfill(calls === 1 ? { status: 500, json: {} } : { json: synced });
  });
  await open(page, "/biblioteca", { attemptedAt: recently - 3600 });
  await expect(page.getByText(/O site tenta de novo sozinho/)).toBeVisible();
  await expect(names(page)).toHaveCount(4);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByText(/Conta Steam lida/)).toBeVisible();
  expect(calls).toBe(2);
});

test("lê as conquistas que faltam aos poucos e para quando a fila não anda", async ({ page }) => {
  const left = [5, 2, 2, 0];
  let calls = 0;
  await page.route("**/api/library/achievements", (route) =>
    route.fulfill({ json: { ...synced, pendingAchievements: left[calls++] } }),
  );
  await open(page, "/biblioteca", { pendingAchievements: 9 });
  await expect.poll(() => calls).toBe(3);
  await expect(names(page)).toHaveCount(4);
  expect(calls).toBe(3);
});

test("explica o perfil fechado e a falta da chave, sem esconder os jogos", async ({ page }) => {
  await open(page, "/biblioteca", { library: "private" });
  await expect(page.getByText(/deixe Detalhes do jogo como Público/)).toBeVisible();
  await expect(names(page)).toHaveCount(4);

  await open(page, "/biblioteca", { configured: false, syncedAt: null, library: null });
  await expect(page.getByText(/Falta ligar a leitura da conta Steam/)).toBeVisible();
});

test("a capa que falha dá lugar a outra, e sem nenhuma aparece o nome", async ({ page }) => {
  const image = "https://shared.akamai.steamstatic.com/horizontal.jpg";
  await open(page, "/biblioteca", {}, [
    game(1, "Só horizontal", { capsuleUrl: `${image}?quebrada`, imageUrl: image }),
    game(2, "Sem imagem"),
  ]);
  await page.route("https://*.steamstatic.com/**", (route) =>
    route.request().url() === image
      ? route.fulfill({
          contentType: "image/svg+xml",
          body: "<svg xmlns='http://www.w3.org/2000/svg' width='460' height='215'/>",
        })
      : route.fulfill({ status: 404 }),
  );
  await page.reload();
  const cards = page.getByRole("list", { name: "Jogos" }).getByRole("listitem");
  const cover = cards.filter({ hasText: "Só horizontal" }).locator("img").last();
  await expect(cover).toHaveAttribute("src", image);
  // O nome aparece também no lugar da capa.
  await expect(cards.filter({ hasText: "Sem imagem" }).getByText("Sem imagem")).toHaveCount(2);
});

const icon = `${"a".repeat(40)}.jpg`;
const store = {
  page: {
    bannerUrl: "https://shared.akamai.steamstatic.com/banner.jpg",
    description: "Descrição fictícia do jogo.",
    developers: ["Estúdio Fictício"],
    publishers: [],
    releasedAt: at,
    reviews: { positive: 91, total: 1234, label: "Muito positivas" },
    screenshots: ["https://shared.akamai.steamstatic.com/a.jpg?t=1"],
    tags: ["Aventura"],
    modes: ["Um jogador", "Cooperativo"],
    features: ["Nuvem Steam"],
    dlcs: { total: 2, items: [{ appId: 90, name: "Expansão fictícia", imageUrl: null }] },
  },
  checkedAt: at,
  stale: false,
};
const achievements = {
  list: [
    ["a", "Primeiros passos", "Comece o jogo.", icon, icon, 0, 88.4],
    ["b", "Segredo", null, icon, icon, 1, 1.2],
    ["c", "Colecionador", "Junte tudo.", null, null, 0, 12],
  ],
  player: { total: 3, unlocked: [["a", at]] },
  playerCheckedAt: at,
  stats: [["Inimigos derrotados", 1234]],
  problem: null,
};

async function details(page: Page, data: object = achievements) {
  await page.route("**/api/games/1", (route) => route.fulfill({ json: store }));
  await page.route("**/api/games/1/achievements", (route) => route.fulfill({ json: data }));
}

test("a página do jogo reúne resumo, conquistas e loja em abas", async ({ page }) => {
  await details(page);
  await open(page, "/jogo?id=1");
  await expect(page.getByRole("heading", { level: 1, name: "Aventura fictícia" })).toBeVisible();
  await expect(page.getByText("Na sua conta Steam")).toBeVisible();
  await expect(page.getByText("1 h 30 min")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver na loja" })).toHaveAttribute(
    "href",
    "https://store.steampowered.com/app/1",
  );
  await expect(page.getByText("1 de 3")).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: "Ver todas" }).click();
  await expect(page).toHaveURL(/aba=conquistas/);
  const list = page.getByRole("list", { name: "Conquistas" }).getByRole("listitem");
  await expect(list).toHaveCount(3);
  await expect(list.first()).toContainText("Desbloqueada em 3 de mai. de 2026");
  await expect(list.first()).toContainText("88,4% dos jogadores têm");
  await expect(page.getByText(/Conquista secreta/)).toBeVisible();
  await expect(page.getByText("Inimigos derrotados")).toBeVisible();
  await page.getByRole("button", { name: "Pendentes" }).click();
  await expect(list).toHaveCount(2);
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.getByRole("tab", { name: "Conquistas" }).focus();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  const facts = page.getByRole("region", { name: "Ficha" });
  await expect(facts).toContainText("Muito positivas: 91% positivas, de 1.234");
  await expect(facts).toContainText("Um jogador, Cooperativo");
  // O que a loja não informa não aparece.
  await expect(facts.getByText("Distribuidora")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Expansão fictícia" })).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.reload();
  await expect(facts).toBeVisible();
});

test("sem as conquistas da pessoa, mostra a lista sem dizer que faltam", async ({ page }) => {
  await details(page, { ...achievements, player: null, stats: null, problem: "private" });
  await open(page, "/jogo?id=1&aba=conquistas");
  await expect(page.getByText(/porque o perfil está fechado/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Pendentes" })).toHaveCount(0);
  await expect(page.getByText(/desbloqueadas/)).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Conquistas" }).getByRole("listitem")).toHaveCount(3);
});

test("com a loja fora do ar, o resto da página do jogo continua", async ({ page }) => {
  await details(page);
  await page.route("**/api/games/1", (route) => route.fulfill({ status: 502, json: {} }));
  await open(page, "/jogo?id=1");
  await expect(page.getByText("1 de 3")).toBeVisible();
  await page.getByRole("tab", { name: "Sobre o jogo" }).click();
  await expect(page.getByText("A loja da Steam não respondeu")).toBeVisible();
});

test("a biblioteca e a página do jogo acompanham monitores grandes", async ({ page, isMobile }) => {
  test.skip(isMobile, "Só vale para monitor.");
  await open(page, "/biblioteca");
  await expect(names(page).first()).toBeVisible();
  for (const [width, height] of [
    [1920, 950],
    [2560, 1310],
    [3840, 2030],
  ] as const) {
    await page.setViewportSize({ width, height });
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  }
});
