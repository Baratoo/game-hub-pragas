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

/** Simula a API: os testes do navegador nunca usam contas reais. */
async function signedIn(page: Page) {
  await page.route("**/api/me", (route) =>
    route.fulfill({
      json: {
        name: "Ana",
        steamId: "1",
        summary: { sessions: 3, games: 3, seconds: 16_200 },
        devices: [{ id: 7, name: "PC da sala", createdAt: start, lastSeenAt: start }],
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

test("resume a vida gamer com indicadores, gráfico e mais jogados", async ({ page }) => {
  await signedIn(page);
  await page.goto("/");

  await expect(page.getByRole("region", { name: "Última sessão" })).toContainText(
    "Jogo fictício 0",
  );
  const summary = page.getByRole("region", { name: "Atividade" });
  await page.getByRole("button", { name: "Tudo" }).click();
  await expect(summary.getByText("5 h", { exact: true })).toBeVisible();
  await expect(summary.getByText("jogos registrados")).toBeVisible();
  const chart = summary.getByRole("group", { name: /Horas jogadas por mês/ });
  await chart.focus();
  await page.keyboard.press("Home");
  await expect(chart).toContainText(/3 sessões/);
  await expect(
    page.getByRole("region", { name: "Mais jogados" }).getByRole("listitem"),
  ).toHaveCount(3);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("não mostra números parciais quando o histórico falha no meio", async ({ page }) => {
  await signedIn(page);
  let online = false;
  await page.route("**/api/sessions?before=*", (route) =>
    online ? route.fallback() : route.fulfill({ status: 500, json: { error: "internal" } }),
  );
  await page.goto("/");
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

  await expect(page.getByRole("heading", { name: "Jogo fictício 0" })).toBeVisible();
  await expect(page.getByText("20:14 até 21:44").first()).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  // A linha da sessão tem a altura do texto: nada caiu para baixo da capa.
  const row = page.getByRole("listitem").filter({ hasText: "Jogo fictício 0" });
  expect((await row.boundingBox())!.height).toBeLessThan(80);

  await expect(page.getByText(/histórico da Steam, com fim aproximado/)).toHaveCount(0);
  await page.getByRole("button", { name: "Mostrar sessões mais antigas" }).click();
  await expect(page.getByText(/histórico da Steam, com fim aproximado/)).toBeVisible();
  expect(problems).toEqual([]);
});

test("navega pelo menu e desconecta um computador", async ({ page, isMobile }) => {
  await signedIn(page);
  await page.goto("/");
  if (isMobile) await page.getByRole("button", { name: "Abrir ou recolher o menu" }).click();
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
