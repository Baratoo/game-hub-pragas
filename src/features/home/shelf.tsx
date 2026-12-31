import type { ReactNode } from "react";

import { GameCover } from "@/components/game-cover";
import { storeUrl } from "@/lib/links";

import type { StoreGame } from "./discover";

export const SHELF_ITEM = "w-60 shrink-0 snap-start sm:w-72";

/** Fileira de capas que rola para o lado. A folga em volta deixa o contorno do foco aparecer, e o "relative" prende nela os textos para leitor de tela. */
export function Shelf({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul
      aria-label={label}
      className="relative -m-1 flex snap-x scroll-px-1 [scrollbar-width:thin] gap-5 overflow-x-auto p-1 pb-4"
    >
      {children}
    </ul>
  );
}

/** Jogo que a pessoa ainda não tem: leva à página dele na loja. */
export function StoreCard({ game }: { game: StoreGame }) {
  return (
    <li className={SHELF_ITEM}>
      <a
        href={storeUrl(game.appId)}
        target="_blank"
        rel="noreferrer"
        className="group flex flex-col gap-2 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        <GameCover src={game.imageUrl} className="w-full" />
        <span className="flex flex-col text-sm">
          <span
            className="truncate text-base font-semibold group-hover:underline"
            title={game.name}
          >
            {game.name}
          </span>
          <span className="text-muted-foreground">{game.positive}% de avaliações positivas</span>
          <span className="sr-only">Abre a loja da Steam em outra aba</span>
        </span>
      </a>
    </li>
  );
}
