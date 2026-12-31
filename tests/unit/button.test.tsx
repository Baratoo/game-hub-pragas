import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { Button } from "@/components/ui/button";

it("renderiza o componente do shadcn/ui e respeita o estado desabilitado", () => {
  render(<Button disabled>Salvar</Button>);

  expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
});
