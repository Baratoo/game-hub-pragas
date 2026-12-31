import { useState } from "react";

/** Primeira imagem que abre: a que falha dá lugar à próxima. null quando nenhuma serve. */
export function useFirstImage(sources: readonly (string | null)[]) {
  const [failed, setFailed] = useState<readonly string[]>([]);
  const src = sources.find((item) => item !== null && !failed.includes(item)) ?? null;
  return [src, () => src && setFailed((before) => [...before, src])] as const;
}
