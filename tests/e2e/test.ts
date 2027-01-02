import { test as base } from "@playwright/test";

export { expect, type Locator, type Page } from "@playwright/test";

/** Resposta de GET /api/wishlist para quem ainda não pôs nada na lista de desejos. */
export const NO_WISHES = {
  items: [],
  alerts: [],
  settings: { keepOwned: true, shareFamily: false },
  pending: 0,
};

/**
 * Os testes nunca falam com o GitHub: por padrão, não há versão publicada do coletor. Toda página lê a
 * lista de desejos, por causa dos avisos: por padrão, ela está vazia.
 */
export const test = base.extend<{ quiet: void }>({
  quiet: [
    async ({ page }, use) => {
      await page.route("https://api.github.com/**", (route) => route.fulfill({ json: {} }));
      await page.route("**/api/wishlist", (route) => route.fulfill({ json: NO_WISHES }));
      await use();
    },
    { auto: true },
  ],
});
