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
import { GameMenu } from "./game-menu";
import { StatusBand } from "./game-status";
import { lastPlayedAt, playedSeconds, statusOf, useLibrary } from "./library";
import type { GameStatus, LocalGame } from "./types";

export const SELECT_CLASS =
  "h-9 min-w-0 rounded-lg border border-transparent bg-secondary px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

/** Guarda uma escolha da pessoa e diz se a última falhou. */
export function useChoice(game: LocalGame) {
  const { save } = useLibrary();
  const [failed, setFailed] = useState(false);
  const choose = async (choice: Parameters<typeof save>[1]) =>
    setFailed(!(await save(game, choice)));
  return { failed, choose };
}

export const ChoiceFailed = () => (
  <p role="alert" className="pt-1 text-sm">
    Não foi salvo. Tente de novo.
  </p>
);

export const FavoriteButton = ({ game, onToggle }: { game: LocalGame; onToggle: () => void }) => (
  <Button
    variant="ghost"
    size="icon-lg"
    aria-label={`Favoritar ${gameTitle(game)}`}
    aria-pressed={game.favorite}
    onClick={onToggle}
  >
    <StarIcon aria-hidden className={cn(game.favorite && "fill-brand-text text-brand-text")} />
  </Button>
);

/** Botão de jogar e, para quem pode escolher, a estrela. */
export const GameActions = ({
  game,
  onFavorite,
}: {
  game: LocalGame;
  onFavorite: (() => void) | undefined;
}) => (
  <div className="flex items-center gap-1">
    <a
      href={playUrl(game.appId)}
      aria-label={`Jogar ${gameTitle(game)}`}
      title="Jogar pela Steam"
      className={buttonVariants({ variant: "secondary", size: "lg", className: "min-w-0 flex-1" })}
    >
      <PlayIcon aria-hidden data-icon="inline-start" />
      Jogar
    </a>
    {onFavorite && <FavoriteButton game={game} onToggle={onFavorite} />}
  </div>
);

/** Favorito e estado em uma lista visível, na página do jogo. */
export function GameChoices({ game, className }: { game: LocalGame; className?: string }) {
  const { failed, choose } = useChoice(game);
  const title = gameTitle(game);
  const ended = game.campaignEnd?.counts === true;

  return (
    <div className={className}>
      <div className="flex items-center gap-2">
        <select
          aria-label={`Estado de ${title}`}
          value={ended ? "" : (game.status ?? "")}
          title={ended ? "Pelas suas conquistas na Steam" : undefined}
          onChange={(event) =>
            choose({ status: (event.target.value || null) as GameStatus | null })
          }
          className={cn(SELECT_CLASS, "flex-1", !statusOf(game) && "text-muted-foreground")}
        >
          <option value="">{ended ? "Zerado" : "Sem estado"}</option>
          {Object.entries(STATUS_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <FavoriteButton game={game} onToggle={() => choose({ favorite: !game.favorite })} />
      </div>
      {failed && <ChoiceFailed />}
    </div>
  );
}

/** Jogo da pessoa: capa e nome abrem a página dele. O estado muda pelo menu do botão direito. */
export function GameCard({
  game,
  link = <GameLink game={game} />,
  className,
}: {
  game: LocalGame;
  /** Troca o link comum do nome, por exemplo por um que expande a capa. */
  link?: ReactNode;
  className?: string;
}) {
  const { failed, choose } = useChoice(game);
  const seconds = playedSeconds(game);
  const last = lastPlayedAt(game);
  return (
    <GameMenu
      game={game}
      status={{ game, onChoose: (status) => choose({ status }) }}
      className={cn("flex min-w-0 flex-col gap-2", className)}
    >
      <div className="group/game relative flex flex-col gap-2">
        <div className="relative">
          <GameCover src={game.imageUrl} className="w-full" />
          <StatusBand game={game} />
        </div>
        <div className="min-w-0 text-sm text-muted-foreground">
          <h3 className="truncate text-base font-semibold text-foreground" title={gameTitle(game)}>
            {link}
          </h3>
          <p>{seconds > 0 ? `${formatHours(seconds)} jogadas` : "Sem tempo registrado"}</p>
          <p>{last > 0 ? `Última: ${formatDate(last)}` : "Sem data registrada"}</p>
        </div>
      </div>
      <GameActions game={game} onFavorite={() => choose({ favorite: !game.favorite })} />
      {failed && <ChoiceFailed />}
    </GameMenu>
  );
}
