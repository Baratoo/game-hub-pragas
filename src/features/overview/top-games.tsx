import { GameCover } from "@/components/game-cover";
import { gameTitle, GameLink } from "@/components/game-link";
import { formatHours } from "@/features/history/format";
import { cn } from "@/lib/utils";

import { countSessions, type TopGame } from "./stats";

/** Mosaico de capas: a primeira é a mais jogada. A barra compara o tempo com o da primeira. */
export function TopGames({ games }: { games: TopGame[] }) {
  const most = games[0]?.seconds ?? 1;
  return (
    <ol className="grid grid-cols-2 gap-x-5 gap-y-6 md:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6">
      {games.map((game, index) => (
        <li
          key={game.appId}
          className={cn(
            "relative flex min-w-0 flex-col gap-2",
            index === 0 && "col-span-2 row-span-2 gap-3",
            // Cada largura mostra só o que fecha a grade, sem capa sobrando na última linha.
            index === 6 && "md:max-xl:hidden",
            index > 6 && "max-2xl:hidden",
          )}
        >
          <GameCover src={game.imageUrl} className="w-full" />
          <div aria-hidden className="h-1 rounded-full bg-secondary">
            <div
              className="h-full min-w-1 rounded-full bg-chart-1"
              style={{ width: `${(game.seconds / most) * 100}%` }}
            />
          </div>
          {index === 0 ? (
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <div className="min-w-0">
                <h3 className="text-2xl leading-tight type-title wrap-break-word">
                  <GameLink game={game} />
                </h3>
                <p className="text-muted-foreground">{countSessions(game.sessions)}</p>
              </div>
              <p className="text-4xl leading-none type-title xl:text-5xl">
                {formatHours(game.seconds)}
              </p>
            </div>
          ) : (
            <div className="text-sm">
              <h3 className="truncate font-semibold" title={gameTitle(game)}>
                <GameLink game={game} />
              </h3>
              <p className="text-muted-foreground">
                <span className="text-foreground">{formatHours(game.seconds)}</span> em{" "}
                {countSessions(game.sessions)}
              </p>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
