import { useMemo } from "react";

import { useFamily } from "@/features/family/data";
import { isShared, readGames } from "@/features/family/family";
import { useLibrary } from "@/features/games/library";

import type { Known } from "./taste";

/** O que a pessoa já tem ou pode jogar: nada disso é novidade para ela. */
export function useKnown() {
  const library = useLibrary();
  const family = useFamily();
  const known = useMemo(
    (): Known => ({
      library: library.data?.games ?? [],
      removed: library.data?.removed ?? [],
      shared: family.data ? readGames(family.data).filter(isShared) : [],
    }),
    [library.data, family.data],
  );
  return { known, waiting: library.status === "loading" || family.status === "loading" };
}
