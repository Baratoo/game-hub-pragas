import type { Metadata } from "next";
import { Suspense } from "react";

import { Preload } from "@/components/preload";
import { GameDetails } from "@/features/games/game-details";

export const metadata: Metadata = { title: "Jogo | Game Hub Pragas" };

// O site é estático e não conhece os jogos na hora do build: o código vai em ?id=.
export default function GamePage() {
  return (
    <Suspense>
      <Preload paths={["/local", "/family"]} />
      <GameDetails />
    </Suspense>
  );
}
