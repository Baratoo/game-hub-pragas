import { GameCover } from "@/components/game-cover";
import { GameLink } from "@/components/game-link";

import { formatHours } from "./format";
import type { TopGame } from "./stats";

/** Ranking curto, do mais jogado ao menos jogado. */
export function TopGames({ games }: { games: TopGame[] }) {
  return (
    <ol className="flex flex-col gap-3">
      {games.map((game) => (
        <li key={game.appId} className="group/game relative flex min-w-0 items-center gap-3">
          <GameCover src={game.imageUrl} small className="w-20 shrink-0" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold">
              <GameLink game={game} />
            </h3>
            <p className="text-sm text-muted-foreground tabular-nums">
              {formatHours(game.seconds)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
