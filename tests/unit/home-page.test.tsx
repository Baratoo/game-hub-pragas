import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import HomePage from "@/app/page";

it("mostra o nome e o subtítulo do projeto", () => {
  render(<HomePage />);

  expect(screen.getByRole("heading", { level: 1, name: "Game Hub Pragas" })).toBeInTheDocument();
  expect(screen.getByText("Minha vida gamer")).toBeInTheDocument();
});
