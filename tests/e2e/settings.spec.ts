import { expect, type Page, test } from "@playwright/test";

const ID = "76561190000000009";

async function signedIn(page: Page, isAdmin = () => true) {
  await page.route("**/api/me", (route) =>
    route.fulfill({
      json: {
        name: "Ana",
        steamId: "1",
        admin: isAdmin(),
        summary: { sessions: 0, games: 0, seconds: 0 },
        devices: [],
      },
    }),
  );
  await page.route("**/api/sessions*", (route) =>
    route.fulfill({ json: { items: [], next: null } }),
  );
}

test("libera e remove uma pessoa", async ({ page }) => {
  await signedIn(page);
  let people: unknown[] = [];
  await page.route("**/api/people", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { people } });
    const { profile } = route.request().postDataJSON() as { profile: string };
    if (profile !== ID) return route.fulfill({ status: 400, json: { error: "invalid_profile" } });
    people = [{ steamId: ID, name: "Convidada", joined: false }];
    return route.fulfill({ status: 201, json: { steamId: ID, name: "Convidada" } });
  });
  await page.route(`**/api/people/${ID}`, (route) => route.fulfill({ status: 204 }));
  await page.goto("/configuracoes");
  await expect(page.getByText("Nenhuma pessoa liberada")).toBeVisible();

  const field = page.getByLabel("SteamID ou link do perfil");
  await field.fill("errado");
  await page.getByRole("button", { name: "Liberar entrada" }).click();
  await expect(page.getByText("não parece um SteamID")).toBeVisible();
  await field.fill(ID);
  await page.getByRole("button", { name: "Liberar entrada" }).click();
  await expect(page.getByText("Convidada já pode entrar com a Steam.")).toBeVisible();
  await expect(page.getByText("ainda não entrou")).toBeVisible();
  await expect(field).toHaveValue("");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: "Remover Convidada" }).click();
  await page.getByRole("button", { name: "Confirmar remoção" }).click();
  await expect(page.getByText("Convidada não pode mais entrar.")).toBeVisible();
  await expect(page.getByText("Nenhuma pessoa liberada")).toBeVisible();
});

test("explica para quem não entrou e para quem não é responsável", async ({ page }) => {
  await page.goto("/configuracoes");
  // Resposta real do Worker local, sem cookie.
  await expect(page.getByRole("link", { name: "Entrar com a Steam" })).toBeVisible();
  await signedIn(page, () => false);
  await page.route("**/api/people", (route) =>
    route.fulfill({ status: 403, json: { error: "admin_only" } }),
  );
  await page.reload();
  await expect(page.getByText("Só os responsáveis pelo site")).toBeVisible();
});

test("só o responsável vê o atalho das configurações", async ({ page, isMobile }) => {
  let admin = true;
  await signedIn(page, () => admin);
  const openMenu = async () => {
    if (isMobile) await page.getByRole("button", { name: "Abrir ou recolher o menu" }).click();
  };
  await page.goto("/");
  await openMenu();
  await expect(page.getByRole("link", { name: "Configurações" })).toBeVisible();
  admin = false;
  await page.reload();
  await openMenu();
  await expect(page.getByRole("button", { name: /Sair/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Configurações" })).toHaveCount(0);
});
