import { test as base } from "@playwright/test";

export { expect, type Locator, type Page } from "@playwright/test";

/** Os testes nunca falam com o GitHub: por padrão, não há versão publicada do coletor. */
export const test = base.extend<{ withoutGitHub: void }>({
  withoutGitHub: [
    async ({ page }, use) => {
      await page.route("https://api.github.com/**", (route) => route.fulfill({ json: {} }));
      await use();
    },
    { auto: true },
  ],
});
