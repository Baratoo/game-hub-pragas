"use client";

import { PlayIcon, StarIcon } from "lucide-react";
import { type ReactNode, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { GameLink, gameTitle } from "@/components/game-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatDate, formatHours } from "@/features/history/format";
import { playUrl } from "@/lib/links";
import { cn } from "@/lib/utils";

import { STATUS_LABEL } from "./catalog";
import { lastPlayedAt, playedSeconds, useLibrary } from "./library";
import type { GameStatus, LocalGame } from "./types";

export const SELECT_CLASS =
  "h-9 min-w-0 rounded-lg border border-transparent bg-secondary px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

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
          className={cn(SELECT_CLASS, "flex-1", !game.status && "text-muted-foreground")}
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

/** Jogo da pessoa: capa e nome abrem a página dele; jogar, estado e favorito ficam à mão. */
export function GameCard({
  game,
  canChoose = true,
  link = <GameLink game={game} />,
  className,
}: {
  game: LocalGame;
  canChoose?: boolean;
  /** Troca o link comum do nome, por exemplo por um que expande a capa. */
  link?: ReactNode;
  className?: string;
}) {
  const title = gameTitle(game);
  const seconds = playedSeconds(game);
  const last = lastPlayedAt(game);
  return (
    <li className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div className="group/game relative flex flex-col gap-2">
        <GameCover src={game.imageUrl} className="w-full" />
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 text-sm">
            <h3 className="truncate text-base font-semibold" title={title}>
              {link}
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
            className={buttonVariants({
              variant: "secondary",
              size: "icon-lg",
              className: "relative z-10",
            })}
          >
            <PlayIcon aria-hidden />
          </a>
        </div>
      </div>
      {canChoose && <GameChoices game={game} />}
    </li>
  );
}
