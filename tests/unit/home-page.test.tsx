import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import AppLayout from "@/app/(app)/layout";
import HomePage from "@/app/(app)/page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams("erro=not_allowed"),
}));
afterEach(() => vi.unstubAllGlobals());
beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

const renderHome = () =>
  render(
    <AppLayout>
      <HomePage />
    </AppLayout>,
  );

function stubApi(routes: Record<string, () => Response>) {
  vi.stubGlobal(
    "fetch",
    async (path: string) => routes[path]?.() ?? new Response(null, { status: 404 }),
  );
}
const me = {
  name: "Ana",
  steamId: "1",
  summary: { sessions: 0, games: 0, seconds: 0 },
  devices: [],
};

const empty = {
  "/api/local": () => Response.json({ games: [], events: [] }),
  "/api/discover": () => Response.json({ banners: [], notGames: [], recommended: [], popular: [] }),
  "/api/family": () => Response.json({ family: null, games: [] }),
  "/api/wishlist": () => Response.json({ items: [], alerts: [], settings: {}, pending: 0 }),
  "/api/news": () => Response.json({ items: [], pending: 0 }),
  "/api/shop/new": () => Response.json({ games: [], checkedAt: 1 }),
};

it("convida a entrar e explica por que a entrada falhou", async () => {
  stubApi({ "/api/me": () => new Response(null, { status: 401 }) });
  renderHome();

  const link = await screen.findByRole("link", { name: "Entrar com a Steam" });
  expect(screen.getByRole("heading", { level: 1, name: "Game Hub Pragas" })).toBeInTheDocument();
  expect(link).toHaveAttribute("href", "/api/auth/steam");
  expect(screen.getByRole("alert")).toHaveTextContent("não está na lista");
});

it("avisa quando o servidor não responde", async () => {
  stubApi({ "/api/me": () => new Response(null, { status: 500 }) });
  renderHome();
  expect(await screen.findByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
});

it("orienta quem ainda não tem sessões", async () => {
  stubApi({
    "/api/me": () => Response.json(me),
    "/api/sessions": () => Response.json({ items: [], next: null }),
    ...empty,
  });
  renderHome();
  expect(await screen.findByText(/Nenhuma sessão ainda/)).toBeInTheDocument();
});

it("mostra erro nas sessões e permite tentar de novo", async () => {
  let online = false;
  stubApi({
    "/api/me": () => Response.json(me),
    "/api/sessions": () =>
      online ? Response.json({ items: [], next: null }) : new Response(null, { status: 500 }),
    ...empty,
  });
  renderHome();
  const retry = await screen.findByRole("button", { name: "Tentar de novo" });
  online = true;
  fireEvent.click(retry);
  expect(await screen.findByText(/Nenhuma sessão ainda/)).toBeInTheDocument();
});
