import { expect, test } from "@playwright/test";

test("a página inicial abre em português e identifica o projeto", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/");

  await expect(page).toHaveTitle("Game Hub Pragas");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("heading", { level: 1, name: "Game Hub Pragas" })).toBeVisible();
  await expect(page.getByText("Minha vida gamer")).toBeVisible();
  expect(errors).toEqual([]);
});

test("a página não cria rolagem horizontal", async ({ page }) => {
  await page.goto("/");

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
