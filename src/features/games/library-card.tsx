"use client";

import { HardDriveIcon, PlayIcon } from "lucide-react";

import { GameCapsule } from "@/components/game-capsule";
import { GameLink, gameTitle } from "@/components/game-link";
import { buttonVariants } from "@/components/ui/button";
import { ownersText } from "@/features/family/owners";
import { formatDate, formatHours } from "@/features/history/format";
import { playUrl } from "@/lib/links";

import { type Game, isBorrowable, isNeverPlayed, knownSeconds, progressOf } from "./catalog";
import { GameChoices } from "./game-card";
import { ProgressBar } from "./progress-bar";

function timeText(game: Game) {
  const seconds = knownSeconds(game);
  if (seconds > 0) return `${formatHours(seconds)} jogadas`;
  return isNeverPlayed(game) ? "Nunca jogado" : "Sem tempo registrado";
}

/** Só aparece quando muda algo: jogo da conta é o esperado. */
function originText(game: Game) {
  if (game.program) return "Programa";
  if (game.owned === true) return null;
  if (isBorrowable(game)) return `Da família: ${ownersText(game.shared!.owners)}`;
  if (game.family) return "Aberto pela família";
  return game.owned === false ? "Fora da sua conta" : null;
}

/** Jogo na biblioteca, com a capa vertical. */
export function LibraryCard({ game, priority }: { game: Game; priority: boolean }) {
  const title = gameTitle(game);
  const progress = progressOf(game);
  const origin = originText(game);
  return (
    <li className="flex min-w-0 flex-col gap-2">
      <div className="group/game relative flex flex-1 flex-col gap-2">
        <GameCapsule game={game} priority={priority} className="w-full" />
        <div className="flex min-w-0 flex-1 flex-col text-sm text-muted-foreground">
          <h3 className="truncate text-base font-semibold text-foreground" title={title}>
            <GameLink game={game} />
          </h3>
          <p className="flex items-center justify-between gap-2">
            <span className="truncate">{timeText(game)}</span>
            {game.installed.length > 0 && (
              <span title="Instalado">
                <HardDriveIcon aria-hidden className="size-4" />
                <span className="sr-only">Instalado</span>
              </span>
            )}
          </p>
          {game.lastPlayedAt && <p className="truncate">Última: {formatDate(game.lastPlayedAt)}</p>}
          {origin && (
            <p className="truncate" title={origin}>
              {origin}
            </p>
          )}
          {progress !== null && (
            <div className="mt-auto flex items-center gap-2 pt-1.5 tabular-nums">
              <ProgressBar value={progress} className="flex-1" />
              <span>
                <span className="sr-only">Conquistas: </span>
                {game.achievements!.unlocked}/{game.achievements!.total}
              </span>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-start gap-1">
        {game.canChoose && <GameChoices game={game} className="min-w-0 flex-1" />}
        <a
          href={playUrl(game.appId)}
          aria-label={`Jogar ${title}`}
          title="Jogar pela Steam"
          className={buttonVariants({ variant: "secondary", size: "icon-lg" })}
        >
          <PlayIcon aria-hidden />
        </a>
      </div>
    </li>
  );
}
