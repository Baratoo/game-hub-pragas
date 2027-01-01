import { useMemo, useState } from "react";

import { useFamily } from "@/features/family/data";
import { isShared, readGames } from "@/features/family/family";
import { useLibrary } from "@/features/games/library";

import type { Known } from "./taste";

/**
 * O que a pessoa já tem ou pode jogar: nada disso é novidade para ela. Vale a biblioteca de quando a
 * página abriu: favoritar ou marcar um jogo não troca as sugestões que já estão à vista.
 */
export function useKnown() {
  const library = useLibrary();
  const family = useFamily();
  const [arrived, setArrived] = useState(library.data);
  if (!arrived && library.data) setArrived(library.data);
  const known = useMemo(
    (): Known => ({
      library: arrived?.games ?? [],
      removed: arrived?.removed ?? [],
      shared: family.data ? readGames(family.data).filter(isShared) : [],
    }),
    [arrived, family.data],
  );
  return { known, waiting: library.status === "loading" || family.status === "loading" };
}
