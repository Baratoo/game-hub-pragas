import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { GameBanner } from "@/components/game-banner";
import { GameCover } from "@/components/game-cover";
import { smallHeader } from "@/components/steam-image";

afterEach(cleanup);
const HEADER =
  "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1/header.jpg?t=1";
const image = (root: HTMLElement) => root.querySelector("img")?.getAttribute("src") ?? null;

describe("imagens da Steam", () => {
  it("usa a versão pequena só quando ela existe", () => {
    expect(smallHeader(HEADER)).toContain("/apps/1/header_292x136.jpg?t=1");
    expect(smallHeader(HEADER.replace("header.jpg", "header_brazilian.jpg"))).toBeNull();
    expect(smallHeader(null)).toBeNull();
  });

  it("troca a miniatura que falha e não a pede de novo na mesma visita", () => {
    const first = render(<GameCover src={HEADER} small />).container;
    expect(image(first)).toContain("header_292x136");
    fireEvent.error(first.querySelector("img")!);
    expect(image(first)).toBe(HEADER);
    expect(image(render(<GameCover src={HEADER} small />).container)).toBe(HEADER);
  });

  it("banner cai para a capa e nunca deixa de ocupar o espaço", () => {
    const game = { appId: 2, imageUrl: "https://shared.akamai.steamstatic.com/capa.jpg" };
    const { container } = render(<GameBanner game={game} sources={[null, "https://x/a.jpg"]} />);
    expect(container.querySelector("source")?.getAttribute("srcset")).toBe(game.imageUrl);
    fireEvent.error(container.querySelector("img")!);
    expect(image(container)).toBe(game.imageUrl);
    fireEvent.error(container.querySelector("img")!);
    expect(container.firstElementChild).not.toBeNull();
    expect(image(container)).toBeNull();
  });
});
