import { NO_WISHES, expect, type Page, test } from "./test";

const now = Math.floor(Date.now() / 1000);
const pc = (version: string | null) => ({
  id: 1,
  name: "PC da sala",
  createdAt: 1,
  lastSeenAt: now,
  version,
});

async function open(page: Page, device: object, site?: string) {
  let current = device;
  await page.route("**/api/**", (route) =>
    route.fulfill({
      json: route.request().url().endsWith("/me")
        ? { name: "Ana", steamId: "1", summary: {}, devices: [current] }
        : {
            ...NO_WISHES,
            games: [],
            events: [],
            items: [],
            next: null,
            family: null,
          },
    }),
  );
  await page.route("https://api.github.com/**", (route) =>
    route.fulfill({ json: { tag_name: "v0.9.0" } }),
  );
  if (site) await page.route("**/version.json", (route) => route.fulfill({ json: { site } }));
  await page.goto("/familia");
  return (next: object) => (current = next);
}

test("avisa do site e do coletor em separado, e fechar vale para aquela versão", async ({
  page,
}, info) => {
  await open(page, pc(null), "99.0.0");
  await expect(page.getByText("A versão 99.0.0 já está no ar.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Atualizar site" })).toBeVisible();
  if (info.project.name !== "desktop") {
    // No celular, o aviso do coletor só atrapalharia.
    await expect(page.getByText("Coletor 0.9.0 disponível")).toHaveCount(0);
    return;
  }
  await expect(page.getByText("Coletor 0.9.0 disponível")).toBeVisible();
  await expect(page.getByRole("link", { name: "Baixar", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Fechar aviso: Coletor 0.9.0 disponível" }).click();
  await page.reload();
  await expect(page.getByText("A versão 99.0.0 já está no ar.")).toBeVisible();
  await expect(page.getByText("Coletor 0.9.0 disponível")).toHaveCount(0);
});

test("em dia, só o rodapé mostra as versões", async ({ page }) => {
  await open(page, pc("0.9.0"));
  await expect(page.getByRole("contentinfo")).toHaveText(/Site 0\.\d+\.\d+Coletor 0\.9\.0/);
  await expect(page.getByText(/disponível|já está no ar/)).toHaveCount(0);
});

test("pede a atualização ao coletor e some quando ele volta na versão nova", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "O coletor só existe no Windows.");
  const change = await open(page, pc("0.5.0"));
  const button = page.getByRole("link", { name: "Atualizar coletor" });
  await expect(button).toHaveAttribute("href", "gamehub-pragas://atualizar");
  // Sem abrir o programa de verdade no computador de quem testa.
  await button.evaluate((link) =>
    link.addEventListener("click", (event) => event.preventDefault()),
  );
  await button.click();
  await expect(page.getByText("Atualizando o coletor…")).toBeVisible();
  change(pc("0.9.0"));
  await expect(page.getByText("Atualizando o coletor…")).toHaveCount(0, { timeout: 8_000 });
  await expect(page.getByRole("contentinfo")).toContainText("Coletor 0.9.0");
});

test("não pergunta ao GitHub a cada página e lembra a resposta se ele falhar", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "O coletor só existe no Windows.");
  await open(page, pc("0.5.0"));
  const notice = page.getByText("Coletor 0.9.0 disponível");
  await expect(notice).toBeVisible();

  let asked = 0;
  await page.route("https://api.github.com/**", (route) => {
    asked += 1;
    return route.fulfill({ status: 403, json: {} });
  });
  await page.reload();
  await expect(notice).toBeVisible();
  expect(asked).toBe(0);

  await page.evaluate(() => localStorage.setItem("versao-coletor", "0.9.0@1"));
  await page.reload();
  await expect(notice).toBeVisible();
  expect(asked).toBe(1);
});
