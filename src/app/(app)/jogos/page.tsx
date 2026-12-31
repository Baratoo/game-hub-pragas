import type { Metadata } from "next";
import { Suspense } from "react";

import { Games } from "@/features/games/games";

export const metadata: Metadata = { title: "Jogos | Game Hub Pragas" };

export default function GamesPage() {
  return (
    <Suspense>
      <Games />
    </Suspense>
  );
}
