"use client";

import { PlayIcon, StarIcon } from "lucide-react";
import { useState } from "react";

import { GameCover } from "@/components/game-cover";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatDate, formatHours } from "@/features/history/format";
import { playUrl } from "@/lib/links";
import { cn } from "@/lib/utils";

import { gameTitle, lastPlayedAt, playedSeconds, STATUS_LABEL, useLibrary } from "./library";
import type { GameStatus, LocalGame } from "./types";

/** Favorito e estado, escolhidos pela pessoa. */
export function GameChoices({ game, className }: { game: LocalGame; className?: string }) {
  const { save } = useLibrary();
  const [failed, setFailed] = useState(false);
  const title = gameTitle(game);
  const choose = async (choice: Parameters<typeof save>[1]) =>
    setFailed(!(await save(game, choice)));

  return (
    <div className={className}>
      <div className="flex items-center gap-2">
        <select
          aria-label={`Estado de ${title}`}
          value={game.status ?? ""}
          onChange={(event) =>
            choose({ status: (event.target.value || null) as GameStatus | null })
          }
          className={cn(
            "h-9 min-w-0 flex-1 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
            !game.status && "text-muted-foreground",
          )}
        >
          <option value="">Sem estado</option>
          {Object.entries(STATUS_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label={`Favoritar ${title}`}
          aria-pressed={game.favorite}
          onClick={() => choose({ favorite: !game.favorite })}
        >
          <StarIcon
            aria-hidden
            className={cn(game.favorite && "fill-brand-text text-brand-text")}
          />
        </Button>
      </div>
      {failed && (
        <p role="alert" className="pt-1 text-sm">
          Não foi salvo. Tente de novo.
        </p>
      )}
    </div>
  );
}

/** Jogo da pessoa: capa, tempo, última vez e o que ela pode fazer com ele. */
export function GameCard({ game, className }: { game: LocalGame; className?: string }) {
  const title = gameTitle(game);
  const seconds = playedSeconds(game);
  const last = lastPlayedAt(game);
  return (
    <li className={cn("flex min-w-0 flex-col gap-2", className)}>
      <GameCover src={game.imageUrl} className="w-full" />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 text-sm">
          <h3 className="truncate text-base font-semibold" title={title}>
            {title}
          </h3>
          <p className="text-muted-foreground">
            {seconds > 0 ? `${formatHours(seconds)} jogadas` : "Sem tempo registrado"}
          </p>
          <p className="text-muted-foreground">
            {last > 0 ? `Última: ${formatDate(last)}` : "Sem data registrada"}
          </p>
        </div>
        <a
          href={playUrl(game.appId)}
          aria-label={`Jogar ${title}`}
          title="Jogar pela Steam"
          className={buttonVariants({ variant: "secondary", size: "icon-lg" })}
        >
          <PlayIcon aria-hidden />
        </a>
      </div>
      <GameChoices game={game} />
    </li>
  );
}
