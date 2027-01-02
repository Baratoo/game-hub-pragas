"use client";

import { PlayIcon } from "lucide-react";

import { GameLink, gamePath } from "@/components/game-link";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GroupProvider } from "@/features/family/data";
import { GameCard } from "@/features/games/game-card";
import { lastPlayedAt, statusOf, unfinished, useLibrary } from "@/features/games/library";
import type { LocalGame } from "@/features/games/types";
import { LoadError, NoSessions, SignedOut } from "@/features/history/messages";
import { useSessions } from "@/features/history/sessions";
import { Page, Section } from "@/features/shell/page";
import { DealsProvider, NewProvider, SillyProvider, TopProvider } from "@/features/shop/data";
import { playUrl } from "@/lib/links";

import { Continue } from "./continue";
import { useDiscover } from "./discover";
import { FamilyPicks } from "./family-picks";
import { GameNews } from "./game-news";
import { GoTo } from "./go-to";
import { HALF_ITEMS, Halves } from "./halves";
import { HistorySummary } from "./history-summary";
import { Part } from "./part";
import { Shelf, SHELF_ITEM } from "./shelf";
import { Showcase } from "./showcase";
import { StoreNews } from "./store-news";

const RESUME = 12;
/** A data da Steam e o fim da sessão diferem por instantes: só vale como mais novo depois disto. */
const MARGIN = 10 * 60;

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

/** Jogos começados e parados. Em meia página, só os primeiros. */
const Resume = ({ games, half }: { games: LocalGame[]; half?: boolean }) => (
  <Part id="retomar" title="Retomar">
    {games.length > 0 ? (
      <Shelf label="Jogos para retomar" half={half}>
        {games.map((game) => (
          <ShelfGame key={game.appId} game={game} />
        ))}
      </Shelf>
    ) : (
      <p className="text-muted-foreground">Nenhum outro jogo começado para retomar.</p>
    )}
  </Part>
);

/** O último jogo e as novidades lado a lado; abaixo, uma vitrine das outras abas. */
function Overview() {
  const sessions = useSessions();
  const library = useLibrary();
  const discover = useDiscover();

  const games = library.data?.games ?? [];
  const byId = new Map(games.map((game) => [game.appId, game]));
  const programs = new Set([
    ...(discover.data?.notGames ?? []),
    ...games.filter((game) => game.program).map((game) => game.appId),
  ]);
  const played = sessions.items.filter(({ appId }) => !programs.has(appId));
  const [session] = played;
  const latest = games
    .filter((game) => !programs.has(game.appId) && lastPlayedAt(game) > 0)
    .reduce<LocalGame | undefined>(
      (best, game) => (!best || lastPlayedAt(game) > lastPlayedAt(best) ? game : best),
      undefined,
    );
  // Jogado em um computador sem o coletor: não há sessão, mas a Steam sabe a data.
  const elsewhere =
    latest && lastPlayedAt(latest) > (session?.endedAt ?? 0) + MARGIN ? latest : undefined;
  const last = elsewhere ?? session;
  const lastSession = elsewhere ? undefined : session;
  const lastGame = last && byId.get(last.appId);
  const finished = lastGame !== undefined && statusOf(lastGame) === "finished";
  // Espera a biblioteca e a loja para o destaque não trocar de jogo diante da pessoa.
  const deciding =
    library.status === "loading" ||
    discover.status === "loading" ||
    // A data da biblioteca chega antes das sessões: sem esperar, o destaque trocaria depois.
    (!session && sessions.status === "loading");
  const resume = unfinished(games)
    .filter(({ appId }) => appId !== last?.appId && !programs.has(appId))
    .slice(0, RESUME);
  /** Nada jogado até agora: o primeiro passo é instalar o coletor. */
  const empty = sessions.status === "ready" && !last && !deciding;

  if (library.status === "out") {
    return (
      <Page title="Início">
        <SignedOut />
      </Page>
    );
  }
  return (
    <Page title="Início" hideTitle>
      <Halves>
        {last && !deciding ? (
          <Continue
            played={last}
            session={lastSession}
            game={lastGame}
            banner={discover.data?.banners.find(({ appId }) => appId === last.appId)?.imageUrl}
          >
            {library.status === "error" ? (
              <LoadError title="Não foi possível carregar seus jogos" onRetry={library.retry} />
            ) : (
              <Resume half games={resume.slice(0, HALF_ITEMS)} />
            )}
          </Continue>
        ) : (
          <div className="min-w-0 lg:row-span-3">
            {empty ? (
              <NoSessions />
            ) : sessions.status === "error" ? (
              <LoadError title="Não foi possível carregar o último jogo" onRetry={sessions.retry} />
            ) : (
              <div role="status" className="h-full">
                <span className="sr-only">Carregando o último jogo…</span>
                <Skeleton className="h-96 lg:h-full lg:min-h-160" />
              </div>
            )}
          </div>
        )}
        <StoreNews />
      </Halves>
      <FamilyPicks />
      <GameNews />

      {/* Sem jogo zerado, o que retomar e o caminho da Biblioteca já estão no topo. */}
      {finished && (
        <Section
          id="biblioteca"
          title="Na sua Biblioteca"
          action={<GoTo href="/biblioteca">Abrir a Biblioteca</GoTo>}
        >
          <Resume games={resume} />
        </Section>
      )}

      {played.length > 0 ? (
        <HistorySummary sessions={played} complete={sessions.status === "ready"} />
      ) : (
        // Sem nenhum jogo, estes avisos já estão mais acima.
        last &&
        !deciding &&
        (sessions.status === "error" ? (
          <LoadError title="Não foi possível carregar as sessões" onRetry={sessions.retry} />
        ) : (
          <NoSessions />
        ))
      )}
    </Page>
  );
}

export const Home = () => (
  <NewProvider>
    <DealsProvider>
      <TopProvider>
        <SillyProvider>
          <GroupProvider>
            <Overview />
          </GroupProvider>
        </SillyProvider>
      </TopProvider>
    </DealsProvider>
  </NewProvider>
);
