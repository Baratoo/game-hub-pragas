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
  ...change,
});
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
  await page.route("**/api/me", (route) => route.fulfill({ json: me }));
  await page.route("**/api/sessions*", (route) => route.fulfill({ json: { items, next: null } }));
}
const reply = (page: Page, json: unknown) =>
  page.route("**/api/local", (route) => route.fulfill({ json }));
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

test("lista os jogos, busca, filtra e mantém a escolha ao voltar", async ({ page }) => {
  await signedIn(page, [session(0, 1), session(1, 4)]);
  await reply(page, library);
  await page.goto("/coleta");
  await expect(page).toHaveURL(/\/jogos$/);

  const list = page.getByRole("list", { name: "Jogos" });
  // Três do computador, um que só tem sessão e um que só foi instalado.
  await expect(list.getByRole("listitem")).toHaveCount(5);
  await expect(list.getByText("10 h na Steam").first()).toBeVisible();
  await expect(list.getByText("2 h em sessões")).toBeVisible();
  await expect(list.getByText("Tempo não informado")).toHaveCount(2);
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: "Instalados" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await page.getByLabel("Buscar jogo").fill("acucar");
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await list.getByRole("link", { name: "Pão de Açúcar" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Pão de Açúcar" })).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel("Buscar jogo")).toHaveValue("acucar");
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await page.getByLabel("Buscar jogo").fill("nada disso");
  await expect(page.getByText("Nenhum jogo encontrado")).toBeVisible();
});

test("a página do jogo traz só o que é dele", async ({ page }) => {
  await signedIn(page, [session(0, 1), session(1, 4), session(2, 1, { endedAt: at - 160_000 })]);
  await reply(page, library);
  await page.goto("/jogo?id=1");

  await expect(page).toHaveTitle("Pão de Açúcar | Game Hub Pragas");
  await expect(page.getByText("10 h", { exact: true })).toBeVisible();
  const activity = page.getByRole("region", { name: "Atividade" });
  await expect(activity.getByText("sessões", { exact: true })).toBeVisible();
  await expect(activity.getByRole("listitem").nth(1)).toContainText("2");
  await expect(
    page.getByRole("region", { name: "Sessões" }).getByText(/Registrada pelo coletor/),
  ).toHaveCount(2);
  const computer = page.getByRole("region", { name: "No computador" });
  await expect(computer.getByText("Instalado em PC da sala, 5 GB")).toBeVisible();
  await expect(computer.getByText("3 itens da Oficina instalados")).toBeVisible();
  await expect(page.getByText("Só instalado")).toHaveCount(0);
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.goto("/jogo?id=3");
  await expect(page.getByText("Não informado")).toBeVisible();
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
    ["/", "Última sessão"],
    ["/", "Mais jogados"],
    ["/historico", "maio de 2026"],
  ] as const) {
    await page.goto(path);
    // Clica na capa, no canto do bloco: a área toda leva ao jogo.
    const link = page
      .getByRole("region", { name: region })
      .getByRole("link", { name: "Jogo fictício 1" });
    await expect(link).toHaveAttribute("href", "/jogo?id=1");
    await link.click();
    await expect(page.getByRole("heading", { level: 1, name: "Pão de Açúcar" })).toBeVisible();
  }
});

test("orienta quem não entrou, quem não tem dados e quem está sem conexão", async ({ page }) => {
  await page.goto("/jogos");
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

test("vai da visão geral aos jogos e ao histórico, sem erros", async ({ page, isMobile }) => {
  const missing: string[] = [];
  page.on("response", (response) => response.status() >= 400 && missing.push(response.url()));
  await signedIn(page);
  await reply(page, { games: [game(1, { installed: [place] })], events: [] });
  const open = async (name: string) => {
    if (isMobile) await page.getByRole("button", { name: "Abrir ou recolher o menu" }).click();
    await page.getByRole("link", { name }).click();
  };
  await page.goto("/");
  await expect(page.getByText("Nenhuma sessão ainda")).toBeVisible();
  await open("Jogos");
  await expect(page.getByRole("heading", { level: 1, name: "Jogos" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Jogo fictício 1" })).toBeVisible();
  await open("Histórico");
  await expect(page.getByRole("heading", { level: 1, name: "Histórico de sessões" })).toBeVisible();
  expect(missing).toEqual([]);
});
