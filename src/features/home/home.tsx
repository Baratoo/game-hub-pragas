"use client";

import { PlayIcon } from "lucide-react";
import Link from "next/link";

import { GameBanner } from "@/components/game-banner";
import { heroImage } from "@/components/steam-image";
import { GameLink, gamePath, gameTitle } from "@/components/game-link";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatDuration, formatHours } from "@/features/history/format";
import { LoadError, NoSessions, SignedOut } from "@/features/history/messages";
import { useSessions } from "@/features/history/sessions";
import { GameCard, GameChoices } from "@/features/games/game-card";
import { playedSeconds, unfinished, useLibrary } from "@/features/games/library";
import type { LocalGame } from "@/features/games/types";
import { Page, Section } from "@/features/shell/page";
import type { PlaySession } from "@/lib/api";
import { playUrl } from "@/lib/links";
import { cn } from "@/lib/utils";

import { type StoreGame, useDiscover } from "./discover";
import { Shelf, SHELF_ITEM, StoreCard } from "./shelf";
import { Showcase, Tags, useStoreDetails } from "./showcase";

const RESUME = 12;

/** Jogo da pessoa em uma fileira: a capa se expande com o mouse. */
function ShelfGame({ game }: { game: LocalGame }) {
  return (
    <GameCard
      game={game}
      className={SHELF_ITEM}
      link={
        <Showcase
          game={game}
          href={gamePath(game.appId)}
          action={
            <a href={playUrl(game.appId)} className={buttonVariants()}>
              <PlayIcon aria-hidden />
              Jogar
            </a>
          }
        >
          <GameLink game={game} />
        </Showcase>
      }
    />
  );
}

function Continue({
  session,
  game,
  banner,
}: {
  session: PlaySession;
  game: LocalGame | undefined;
  banner: string | undefined;
}) {
  const title = gameTitle(session);
  const details = useStoreDetails(session.appId);
  return (
    <section
      aria-labelledby="continuar"
      className={cn(
        "relative overflow-hidden rounded-lg bg-card",
        // Em tela muito larga, o texto vai para o lado: em cima, o banner tomaria a tela toda.
        "3xl:grid 3xl:grid-cols-[65%_35%]",
      )}
    >
      <GameBanner
        game={session}
        // O endereço conhecido não espera a loja; o dela cobre os jogos novos.
        sources={[heroImage(session.appId), banner]}
        className="aspect-460/215 w-full sm:aspect-1920/620 3xl:h-full"
      />
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 p-5 sm:p-6 lg:px-8 3xl:content-center">
        <div className="flex min-w-0 flex-col gap-2 3xl:w-full">
          <h2 id="continuar" className="text-sm text-brand-text">
            Continuar jogando
          </h2>
          <p className="text-3xl leading-none type-title wrap-anywhere xl:text-5xl">
            <GameLink game={session} className="focus-visible:after:ring-inset" />
          </p>
          <p className="text-muted-foreground">
            Última sessão em {formatDate(session.startedAt)}, por{" "}
            {formatDuration(session.endedAt - session.startedAt)}
          </p>
          {game && playedSeconds(game) > 0 && (
            <p className="text-muted-foreground">{formatHours(playedSeconds(game))} no total</p>
          )}
        </div>
        <div className="relative z-10 flex flex-wrap items-start gap-3">
          <a href={playUrl(session.appId)} className={buttonVariants({ size: "lg" })}>
            <PlayIcon aria-hidden />
            Jogar<span className="sr-only"> {title} pela Steam</span>
          </a>
          {game && <GameChoices game={game} className="w-56 pt-1" />}
        </div>
        {/* Por último: a sinopse não pode empurrar o botão Jogar para fora da primeira tela. */}
        {details && (
          <div className="flex w-full flex-col gap-3">
            <Tags tags={details.tags} />
            {details.about && <p className="max-w-[70ch] text-pretty">{details.about}</p>}
          </div>
        )}
      </div>
    </section>
  );
}

const Suggestion = ({ game }: { game: StoreGame }) => (
  <StoreCard game={game}>
    <span className="text-muted-foreground">{game.positive}% de avaliações positivas</span>
  </StoreCard>
);

const ShelfSkeleton = () => (
  <div role="status">
    <span className="sr-only">Carregando jogos…</span>
    <Skeleton className="h-52" />
  </div>
);

/** O que jogar, continuar e descobrir. Os números ficam no Histórico. */
export function Home() {
  const sessions = useSessions();
  const library = useLibrary();
  const discover = useDiscover();

  const games = library.data?.games ?? [];
  const byId = new Map(games.map((game) => [game.appId, game]));
  const programs = new Set([
    ...(discover.data?.notGames ?? []),
    ...games.filter((game) => game.program).map((game) => game.appId),
  ]);
  const closed = (appId: number) => {
    const status = byId.get(appId)?.status;
    return status === "finished" || status === "dropped";
  };
  const last = sessions.items.find(({ appId }) => !programs.has(appId) && !closed(appId));
  // Espera a biblioteca e a loja para o destaque não trocar de jogo diante da pessoa.
  const deciding =
    library.status === "loading" ||
    discover.status === "loading" ||
    (!last && sessions.status === "loading");
  const resume = unfinished(games)
    .filter(({ appId }) => appId !== last?.appId && !programs.has(appId))
    .slice(0, RESUME);
  const favorites = games.filter((game) => game.favorite);

  return (
    <Page title="Visão geral" hideTitle>
      {sessions.status === "ready" && sessions.items.length === 0 ? (
        <NoSessions />
      ) : sessions.status === "error" && sessions.items.length === 0 ? (
        <LoadError title="Não foi possível carregar o último jogo" onRetry={sessions.retry} />
      ) : deciding ? (
        <div role="status">
          <span className="sr-only">Carregando o último jogo…</span>
          <Skeleton className="h-80 lg:h-120" />
        </div>
      ) : (
        last && (
          <Continue
            session={last}
            game={byId.get(last.appId)}
            banner={discover.data?.banners.find(({ appId }) => appId === last.appId)?.imageUrl}
          />
        )
      )}

      {library.status === "out" && <SignedOut />}
      {library.status === "error" && (
        <LoadError title="Não foi possível carregar seus jogos" onRetry={library.retry} />
      )}
      {library.status === "loading" && <ShelfSkeleton />}
      {library.status === "ready" && resume.length > 0 && (
        <Section
          id="retomar"
          title="Retomar"
          about="Jogos começados que você não marcou como finalizados ou abandonados."
          action={
            <Link
              href="/biblioteca"
              prefetch={false}
              className={buttonVariants({ variant: "secondary" })}
            >
              Ver a biblioteca
            </Link>
          }
        >
          <Shelf label="Jogos para retomar">
            {resume.map((game) => (
              <ShelfGame key={game.appId} game={game} />
            ))}
          </Shelf>
        </Section>
      )}

      {discover.status === "loading" && <ShelfSkeleton />}
      {discover.data && discover.data.recommended.length > 0 && (
        <Section
          id="recomendados"
          title="Recomendados para você"
          about="Da loja da Steam, com os mesmos gêneros do que você mais joga ultimamente."
        >
          <div className="flex flex-col gap-6">
            {discover.data.recommended.map(({ because, games: similar }) => (
              <div key={because.appId} className="flex min-w-0 flex-col gap-3">
                <h3 className="text-muted-foreground">
                  Porque você jogou{" "}
                  <span className="relative inline-block font-semibold text-foreground">
                    <GameLink game={because} />
                  </span>
                </h3>
                <Shelf label={`Parecidos com ${because.name}`}>
                  {similar.map((game) => (
                    <Suggestion key={game.appId} game={game} />
                  ))}
                </Shelf>
              </div>
            ))}
          </div>
        </Section>
      )}

      {library.status === "ready" && games.length > 0 && (
        <Section id="favoritos" title="Favoritos">
          {favorites.length > 0 ? (
            <Shelf label="Jogos favoritos">
              {favorites.map((game) => (
                <ShelfGame key={game.appId} game={game} />
              ))}
            </Shelf>
          ) : (
            <p className="text-muted-foreground">
              Nenhum favorito ainda. Toque na estrela de um jogo, aqui ou na Biblioteca.
            </p>
          )}
        </Section>
      )}

      {discover.status === "error" && (
        <LoadError title="A loja da Steam não respondeu" onRetry={discover.retry}>
          Sem ela não há recomendações. O resto da página continua valendo.
        </LoadError>
      )}
      {discover.data && discover.data.popular.length > 0 && (
        <Section
          id="descobrir"
          title="Descobrir"
          about="Os mais procurados da Steam que não aparecem nos seus jogos."
        >
          <Shelf label="Jogos para descobrir">
            {discover.data.popular.map((game) => (
              <Suggestion key={game.appId} game={game} />
            ))}
          </Shelf>
        </Section>
      )}
    </Page>
  );
}
