"use client";

import { PlayIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { GameBanner } from "@/components/game-banner";
import { GameLink, gameTitle } from "@/components/game-link";
import { heroImage } from "@/components/steam-image";
import { buttonVariants } from "@/components/ui/button";
import { ChoiceFailed, FavoriteButton, useChoice } from "@/features/games/game-card";
import { GameMenu } from "@/features/games/game-menu";
import { StatusBand } from "@/features/games/game-status";
import { lastPlayedAt, playedSeconds, statusOf } from "@/features/games/library";
import type { LocalGame } from "@/features/games/types";
import { formatDate, formatDuration, formatHours } from "@/features/history/format";
import { Section } from "@/features/shell/page";
import type { PlaySession } from "@/lib/api";
import { playUrl } from "@/lib/links";

import { GoTo } from "./go-to";
import { HALF } from "./halves";
import { Tags, useStoreDetails } from "./showcase";
import { SimilarTo } from "./similar-to";

const CARD = "flex flex-col overflow-hidden rounded-lg bg-card";

/** O estado muda pelo botão direito no cartão inteiro, como na Biblioteca. */
function StatusCard({ game, children }: { game: LocalGame; children: ReactNode }) {
  const { failed, choose } = useChoice(game);
  return (
    <GameMenu
      game={game}
      status={{ game, onChoose: (status) => choose({ status }) }}
      render={<div />}
      className={CARD}
    >
      {children}
      {failed && (
        <div className="px-5 pb-5 sm:px-6">
          <ChoiceFailed />
        </div>
      )}
    </GameMenu>
  );
}

function Favorite({ game }: { game: LocalGame }) {
  const { failed, choose } = useChoice(game);
  return (
    <>
      <FavoriteButton game={game} onToggle={() => choose({ favorite: !game.favorite })} />
      {failed && <ChoiceFailed />}
    </>
  );
}

const TAGS = 4;
const LABELS = { finished: "Você zerou", dropped: "Último jogo" };

/**
 * Destaque do Início: o último jogo jogado, para continuar. Se ele já foi zerado, o destaque passa a
 * ser o que jogar depois. Sem sessão registrada, vale a data que a Steam informa.
 */
export function Continue({
  played,
  session,
  game,
  banner,
  children,
}: {
  played: Pick<PlaySession, "appId" | "imageUrl"> & { name: string | null };
  session: PlaySession | undefined;
  game: LocalGame | undefined;
  banner: string | undefined;
  /** A fileira de baixo enquanto o jogo não foi zerado. */
  children: ReactNode;
}) {
  const title = gameTitle(played);
  const details = useStoreDetails(played.appId);
  const status = game && statusOf(game);
  const finished = status === "finished";
  const seconds = game ? playedSeconds(game) : 0;
  const card = (
    <>
      <div className="relative">
        <GameBanner
          game={played}
          // O endereço conhecido não espera a loja; o dela cobre os jogos novos.
          sources={[heroImage(played.appId), banner]}
          className="aspect-460/215 w-full sm:aspect-5/2"
        />
        {game && <StatusBand game={game} className="rounded-none" />}
      </div>
      <div className="flex grow flex-col gap-3 p-5 sm:p-6">
        <p className="text-sm text-muted-foreground">
          {session
            ? `Última sessão em ${formatDate(session.startedAt)}, por ${formatDuration(session.endedAt - session.startedAt)}`
            : game && `Última vez em ${formatDate(lastPlayedAt(game))}`}
        </p>
        <h3 className="line-clamp-2 text-3xl leading-[1.1] type-title wrap-anywhere 2xl:text-4xl">
          <GameLink game={played} className="focus-visible:after:ring-inset" />
        </h3>
        {seconds > 0 && (
          <p className="text-muted-foreground">
            <span className="font-semibold text-foreground">{formatHours(seconds)}</span> no total
          </p>
        )}
        {details && <Tags tags={details.tags.slice(0, TAGS)} />}
        <div className="relative z-10 mt-auto flex flex-wrap items-center gap-3 pt-3">
          {finished && (
            <Link href="/loja" prefetch={false} className={buttonVariants({ size: "lg" })}>
              Ver mais na Loja
            </Link>
          )}
          <a
            href={playUrl(played.appId)}
            className={buttonVariants({
              size: "lg",
              variant: finished ? "secondary" : "default",
            })}
          >
            <PlayIcon aria-hidden />
            {finished ? "Jogar de novo" : "Jogar"}
            <span className="sr-only"> {title} pela Steam</span>
          </a>
          {game && <Favorite game={game} />}
        </div>
      </div>
    </>
  );
  return (
    <Section
      id="continuar"
      title={status === "finished" || status === "dropped" ? LABELS[status] : "Continuar jogando"}
      action={!finished && <GoTo href="/biblioteca">Abrir a Biblioteca</GoTo>}
      className={HALF}
    >
      {game ? (
        <StatusCard game={game}>{card}</StatusCard>
      ) : (
        <GameMenu game={played} render={<div />} className={CARD}>
          {card}
        </GameMenu>
      )}
      {game && finished ? <SimilarTo game={game} /> : children}
    </Section>
  );
}
