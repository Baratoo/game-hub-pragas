import Link from "next/link";

import { cn } from "@/lib/utils";

export const gamePath = (appId: number) => `/jogo?id=${appId}`;
export const gameTitle = (game: { appId: number; name: string | null }) =>
  game.name ?? `Jogo ${game.appId}`;

/**
 * Nome do jogo que abre a página dele. A área clicável cobre o bloco inteiro, com a capa:
 * o elemento em volta precisa de "relative".
 */
export function GameLink({
  game,
  className,
}: {
  game: { appId: number; name: string | null };
  className?: string;
}) {
  return (
    <Link
      href={gamePath(game.appId)}
      prefetch={false}
      data-game-link
      className={cn(
        "outline-none after:absolute after:inset-0 after:rounded-sm hover:underline hover:underline-offset-4 focus-visible:after:ring-3 focus-visible:after:ring-ring",
        className,
      )}
    >
      {gameTitle(game)}
    </Link>
  );
}
