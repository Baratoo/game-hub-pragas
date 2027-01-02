"use client";

import { GameCover } from "@/components/game-cover";
import { GameMenu } from "@/features/games/game-menu";
import { GameLink, gameTitle } from "@/components/game-link";
import { Button } from "@/components/ui/button";
import { Section } from "@/features/shell/page";

import type { Game } from "./catalog";
import { ChoiceFailed, useChoice } from "./game-card";
import { mayBeFinished, situationOf } from "./library";

const MAX_QUESTIONS = 6;
/** No toque, o botão pequeno seria difícil de acertar com o dedo. */
const ANSWER = "pointer-coarse:h-11 pointer-coarse:px-4";

/** As duas respostas viram estado do jogo: a pergunta não volta e dá para mudar depois. */
function Answers({ game }: { game: Game }) {
  const { failed, choose } = useChoice(game);
  const title = gameTitle(game);
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          className={ANSWER}
          aria-label={`Sim, zerei ${title}`}
          onClick={() => choose({ status: "finished" })}
        >
          Sim, zerei
        </Button>
        <Button
          size="sm"
          variant="secondary"
          className={ANSWER}
          aria-label={`Ainda não zerei ${title}`}
          onClick={() => choose({ status: "playing" })}
        >
          Ainda não
        </Button>
      </div>
      {failed && <ChoiceFailed />}
    </div>
  );
}

/** Jogos quase completos em que a Steam não diz se a campanha acabou. Some quando não há nenhum. */
export function FinishedQuestions({ games }: { games: Game[] }) {
  const asked = games
    .filter((game) => game.canChoose && mayBeFinished(game))
    .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))
    .slice(0, MAX_QUESTIONS);
  if (asked.length === 0) return null;
  return (
    <Section
      id="zerou"
      title="Você zerou?"
      about="Você fez quase todas as conquistas, mas a Steam não diz se a campanha acabou."
    >
      <ul className="grid gap-x-10 gap-y-5 md:grid-cols-2 xl:grid-cols-3 4xl:grid-cols-6">
        {asked.map((game) => (
          <GameMenu
            game={game}
            button="absolute top-1 left-1 z-10 size-8"
            key={game.appId}
            className="group/game relative flex items-start gap-3"
          >
            <GameCover src={game.imageUrl} small className="w-32" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div>
                <h3 className="truncate font-semibold" title={gameTitle(game)}>
                  <GameLink game={game} />
                </h3>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {game.achievements!.unlocked} de {game.achievements!.total} conquistas
                </p>
              </div>
              {/* Acima do link, que cobre o bloco inteiro. */}
              <div className="relative z-10">
                <Answers game={game} />
              </div>
            </div>
          </GameMenu>
        ))}
      </ul>
    </Section>
  );
}

/** Na página do jogo: por que ele está ou não como zerado. */
export function CampaignNote({ game }: { game: Game }) {
  if (mayBeFinished(game)) {
    return (
      <div className="flex flex-col gap-2">
        <p>Você zerou? A Steam não diz se a campanha deste jogo acabou.</p>
        <Answers game={game} />
      </div>
    );
  }
  const situation = situationOf(game);
  if (!situation) return null;
  const text = {
    finished: game.campaignEnd?.counts ? "Zerado, segundo as suas conquistas na Steam." : null,
    playing: game.hasEnding ? "Falta a conquista do fim da campanha." : null,
    unconfirmed:
      game.hasEnding === false ? "A Steam não diz se a campanha deste jogo acabou." : null,
  }[situation];
  return text && <p className="text-sm text-muted-foreground">{text}</p>;
}
