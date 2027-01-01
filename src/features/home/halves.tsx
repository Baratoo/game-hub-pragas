import type { ReactNode } from "react";

/**
 * Topo do Início, dividido ao meio. Título, destaque e fileira de cada lado dividem as mesmas
 * linhas: tudo fica na mesma altura, mesmo quando um texto é maior. No celular, um embaixo do outro.
 */
export const Halves = ({ children }: { children: ReactNode }) => (
  <div className="grid gap-8 lg:grid-cols-2 lg:grid-rows-[auto_1fr_auto] lg:gap-x-10 lg:gap-y-5">
    {children}
  </div>
);

/** Cada metade ocupa as três linhas. */
export const HALF = "lg:row-span-3 lg:grid lg:grid-rows-subgrid";
/** Jogos embaixo de cada destaque: dois à vista e mais dois nas setas. */
export const HALF_ITEMS = 4;
