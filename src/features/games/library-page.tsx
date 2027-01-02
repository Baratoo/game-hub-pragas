"use client";

import { useSearchParams } from "next/navigation";
import { useLayoutEffect, useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { GameLink } from "@/components/game-link";
import { GameMenu } from "./game-menu";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useFamily } from "@/features/family/data";
import { formatHours } from "@/features/history/format";
import { LoadError, NoSessions, SignedOut } from "@/features/history/messages";
import { Page, Section } from "@/features/shell/page";

import {
  type Game,
  isLocked,
  readView,
  selectGames,
  summarizeLibrary,
  type View,
  writeView,
} from "./catalog";
import { eventKey, EventText } from "./events";
import { Fact } from "./fact";
import { FinishedQuestions } from "./finished-question";
import { LibraryCard } from "./library-card";
import { LibraryFamily } from "./library-family";
import { LibraryFilters } from "./library-filters";
import { limitFor, rememberPlace, takeScroll } from "./library-place";
import { SteamSync } from "./steam-sync";
import type { LocalEvent, SyncStatus } from "./types";
import { useCatalog } from "./use-catalog";

const GAMES_PER_STEP = 60;
/** Capas da primeira tela: carregam antes das outras. */
const FIRST_COVERS = 8;
const FIRST_EVENTS = 6;
const MAX_EVENTS = 30;
const GRID =
  "grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 xl:gap-x-5 2xl:grid-cols-7 3xl:grid-cols-9 4xl:grid-cols-12 5xl:grid-cols-14";

const number = (value: number) => value.toLocaleString("pt-BR");

function Summary({ games, sync }: { games: Game[]; sync: SyncStatus }) {
  const total = useMemo(() => summarizeLibrary(games), [games]);
  const read = sync.syncedAt !== null;
  const others = [
    total.borrowable > 0 && `${number(total.borrowable)} da família`,
    total.outside > 0 && `${number(total.outside)} de fora da conta`,
  ].filter(Boolean);
  return (
    <dl className="grid grid-cols-2 gap-x-5 gap-y-6 lg:grid-cols-4 lg:gap-x-8">
      <Fact
        label={read ? "Jogos na sua conta" : "Jogos conhecidos"}
        value={number(read ? total.owned : total.games)}
        note={
          read
            ? others.length > 0
              ? `Mais ${others.join(" e ")}`
              : undefined
            : "Vistos nos seus computadores"
        }
      />
      <Fact
        label="Já jogados"
        value={number(total.played)}
        note={read ? `${number(total.never)} nunca abertos` : undefined}
      />
      <Fact
        label="Finalizados"
        value={number(total.finished)}
        note="Marcados por você ou pelas suas conquistas"
      />
      <Fact
        label="Tempo de jogo"
        value={formatHours(total.seconds)}
        note="Somando todos os jogos"
      />
    </dl>
  );
}

function GameGrid({ games, waiting }: { games: Game[]; waiting: boolean }) {
  const params = useSearchParams();
  const [view, setView] = useState<View>(() => readView(new URLSearchParams(params)));
  const [limit, setLimit] = useState(() => limitFor(new URLSearchParams(params)) ?? GAMES_PER_STEP);
  useLayoutEffect(() => {
    const scroll = takeScroll();
    // Na hora: a rolagem suave mostraria a lista inteira passando.
    if (scroll !== null) window.scrollTo({ top: scroll, behavior: "instant" });
  }, []);
  const { data } = useFamily();
  const owner = data?.family?.members.find(({ steamId }) => steamId === view.owner);
  // Quem saiu da família não pode deixar a lista vazia sem explicação.
  const asked = waiting || owner ? view.owner : "";
  const found = useMemo(() => selectGames(games, { ...view, owner: asked }), [games, view, asked]);
  /** O filtro depende da família, que ainda não chegou: lista vazia seria mentira. */
  const pending =
    waiting && (asked !== "" || view.family.length > 0 || view.origin.includes("familia"));

  /** Guarda a escolha no endereço: voltar da página de um jogo mostra a mesma lista. */
  function change(part: Partial<View>) {
    const next = { ...view, ...part };
    setView(next);
    setLimit(GAMES_PER_STEP);
    const query = writeView(next);
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }

  return (
    <>
      <LibraryFamily
        games={games}
        selected={asked}
        onSelect={(steamId) => change({ owner: steamId })}
      />
      <section aria-labelledby="todos" className="flex flex-col gap-6">
        <h2 id="todos" className="sr-only">
          Todos os jogos
        </h2>
        <LibraryFilters
          games={games}
          view={view}
          owner={owner}
          found={found.length}
          onChange={change}
        />
        {pending ? (
          <div role="status" className={GRID}>
            <span className="sr-only">Carregando os jogos da família…</span>
            {Array.from({ length: 7 }, (_, index) => (
              <Skeleton key={index} className="aspect-2/3 rounded-sm" />
            ))}
          </div>
        ) : found.length === 0 ? (
          <p className="text-muted-foreground">
            Nenhum jogo encontrado. Mude a busca ou os filtros.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              <span className="pointer-coarse:hidden">
                Clique com o botão direito em um jogo para marcar o estado dele.
              </span>
              <span className="pointer-fine:hidden">
                Segure o dedo em um jogo para marcar o estado dele.
              </span>
            </p>
            <ul
              aria-label="Jogos"
              className={GRID}
              // Vale para o toque, o mouse e o teclado, sem um evento em cada capa.
              onClickCapture={() => rememberPlace(limit)}
            >
              {found.slice(0, limit).map((game, index) => (
                <LibraryCard
                  key={game.appId}
                  game={game}
                  priority={index < FIRST_COVERS}
                  explain={view.family.includes("bloqueados")}
                />
              ))}
            </ul>
          </>
        )}
        {!pending && found.length > limit && (
          <Button
            variant="secondary"
            size="lg"
            className="self-start"
            onClick={() => setLimit((current) => current + GAMES_PER_STEP)}
          >
            Mostrar mais jogos
          </Button>
        )}
      </section>
    </>
  );
}

function RecentEvents({ events }: { events: LocalEvent[] }) {
  const [all, setAll] = useState(false);
  const recent = events.slice(0, MAX_EVENTS);
  return (
    <Section
      id="instalacoes"
      title="Instalações recentes"
      about="As últimas instalações e desinstalações anotadas pela Steam no computador."
    >
      <ul className="grid gap-x-10 gap-y-4 md:grid-cols-2 xl:grid-cols-3 4xl:grid-cols-6">
        {(all ? recent : recent.slice(0, FIRST_EVENTS)).map((event) => (
          <GameMenu
            key={eventKey(event)}
            game={event}
            button="absolute top-1 left-1 z-10 size-8"
            className="flex items-center gap-3"
          >
            <GameCover src={event.imageUrl} small className="w-24" />
            <EventText event={event}>
              <GameLink game={event} className="font-semibold" />
            </EventText>
          </GameMenu>
        ))}
      </ul>
      {!all && recent.length > FIRST_EVENTS && (
        <Button variant="secondary" className="self-start" onClick={() => setAll(true)}>
          Mostrar as {recent.length} instalações
        </Button>
      )}
    </Section>
  );
}

export function LibraryPage() {
  const { games: all, waiting, events, sync, signedOut, failed, retry } = useCatalog();
  const games = useMemo(() => all && all.filter((game) => !game.hidden), [all]);
  /** Com os que a Steam não empresta, que só o filtro deles mostra. */
  const listed = useMemo(() => (all ?? []).filter((game) => !game.hidden || isLocked(game)), [all]);
  return (
    <Page title="Biblioteca">
      {signedOut && <SignedOut />}
      {failed && <LoadError title="Não foi possível carregar os jogos" onRetry={retry} />}
      {!failed && !signedOut && !games && (
        <div role="status" className="flex flex-col gap-6">
          <span className="sr-only">Carregando jogos…</span>
          <Skeleton className="h-24" />
          <Skeleton className="h-10 max-w-xl" />
          <div className={GRID}>
            {Array.from({ length: 14 }, (_, index) => (
              <Skeleton key={index} className="aspect-2/3 rounded-sm" />
            ))}
          </div>
        </div>
      )}
      {!failed && games && sync && (
        <>
          <SteamSync sync={sync} games={games} />
          {games.length === 0 ? (
            // Com a conta lida e aberta, a lista vazia é mesmo uma conta sem jogos.
            <NoSessions />
          ) : (
            <>
              <Summary games={games} sync={sync} />
              <FinishedQuestions games={games} />
              <GameGrid games={listed} waiting={waiting} />
            </>
          )}
          {events.length > 0 && <RecentEvents events={events} />}
        </>
      )}
    </Page>
  );
}
