"use client";

import { HardDriveIcon } from "lucide-react";

import { GameCapsule } from "@/components/game-capsule";
import { GameLink, gameTitle } from "@/components/game-link";
import { isShared, reasonText } from "@/features/family/family";
import { Owners } from "@/features/family/owners";
import { formatDate, formatHours } from "@/features/history/format";

import {
  type Game,
  isBorrowable,
  isLocked,
  isNeverPlayed,
  knownSeconds,
  progressOf,
} from "./catalog";
import { ChoiceFailed, GameActions, useChoice } from "./game-card";
import { StatusBand, StatusMenu } from "./game-status";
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
  if (game.family) return "Aberto pela família";
  return game.owned === false ? "Fora da sua conta" : null;
}

/** Jogo na biblioteca, com a capa vertical. O estado muda pelo menu do botão direito. */
export function LibraryCard({
  game,
  priority,
  explain,
}: {
  game: Game;
  priority: boolean;
  /** Diz por que a Steam não compartilha o jogo. Só interessa na lista dos não compartilhados. */
  explain: boolean;
}) {
  const { failed, choose } = useChoice(game);
  const title = gameTitle(game);
  const progress = progressOf(game);
  const { shared } = game;
  const locked = isLocked(game);
  const borrowed = isBorrowable(game) || locked;
  // Cópia única da própria pessoa é o esperado: não precisa de aviso.
  const copies = !game.program && shared && (borrowed || shared.owners.length > 1) ? shared : null;
  const origin = copies && borrowed ? null : originText(game);
  // Sem cópia que a pessoa possa usar, não há o que jogar nem acompanhar.
  const canChoose = game.canChoose && !locked;
  const className = "flex min-w-0 flex-col gap-2";
  const content = (
    <>
      <div className="group/game relative flex flex-1 flex-col gap-2">
        <div className="relative">
          <GameCapsule game={game} priority={priority} className="w-full" />
          {canChoose && <StatusBand game={game} />}
          {progress === 1 && (
            <p
              title="Todas as conquistas"
              className="absolute top-2 right-2 rounded-sm bg-background px-1.5 py-0.5 text-sm font-semibold"
            >
              100%<span className="sr-only"> das conquistas</span>
            </p>
          )}
        </div>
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
          {copies && <Owners owners={copies.owners} borrowed={borrowed} />}
          {explain && shared && !isShared(shared) && <p>{reasonText(shared.excluded)}</p>}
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
      {!locked && (
        <GameActions
          game={game}
          onFavorite={canChoose ? () => choose({ favorite: !game.favorite }) : undefined}
        />
      )}
      {failed && <ChoiceFailed />}
    </>
  );
  return canChoose ? (
    <StatusMenu game={game} onChoose={(status) => choose({ status })} className={className}>
      {content}
    </StatusMenu>
  ) : (
    <li className={className}>{content}</li>
  );
}
