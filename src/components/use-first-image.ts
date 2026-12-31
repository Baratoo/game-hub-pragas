import { useState } from "react";

// Endereços que já falharam nesta visita: nenhuma tela volta a pedi-los.
const broken = new Set<string>();

/** Primeira imagem que abre: a que falha dá lugar à próxima. null quando nenhuma serve. */
export function useFirstImage(sources: readonly (string | null | undefined)[]) {
  const [, setFailures] = useState(0);
  const src = sources.find((item) => item && !broken.has(item)) ?? null;
  const next = () => {
    if (src) broken.add(src);
    setFailures((count) => count + 1);
  };
  return [src, next] as const;
}
