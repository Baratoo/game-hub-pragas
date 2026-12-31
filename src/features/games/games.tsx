"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { GameLink } from "@/components/game-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { LoadError, NoSessions, SignedOut } from "@/features/history/messages";
import { Page, Section } from "@/features/shell/page";
import { cn } from "@/lib/utils";

import { FILTERS, type Game, ORDERS, selectGames, STATUS_FILTERS, type View } from "./catalog";
import { eventKey, EventText } from "./events";
import { GameCard, SELECT_CLASS } from "./game-card";
import type { LocalEvent } from "./types";
import { useCatalog } from "./use-catalog";

const GAMES_PER_STEP = 60;
const FIRST_EVENTS = 6;
const MAX_EVENTS = 30;

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      variant="outline"
      spacing={0}
      value={[value]}
      onValueChange={([next]) => next && onChange(next as T)}
    >
      {(Object.entries(options) as [T, string][]).map(([key, text]) => (
        <ToggleGroupItem key={key} value={key} className="h-10 px-3.5!">
          {text}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

const read = <T extends string>(options: Record<T, string>, value: string | null, initial: T) =>
  value !== null && Object.hasOwn(options, value) ? (value as T) : initial;

function GameGrid({ games }: { games: Game[] }) {
  const params = useSearchParams();
  const [view, setView] = useState<View>({
    search: params.get("busca") ?? "",
    filter: read(FILTERS, params.get("filtro"), "todos"),
    status: read(STATUS_FILTERS, params.get("estado"), "qualquer"),
    order: read(ORDERS, params.get("ordem"), "recentes"),
  });
  const [limit, setLimit] = useState(GAMES_PER_STEP);
  const found = useMemo(() => selectGames(games, view), [games, view]);

  /** Guarda a escolha no endereço: voltar da página de um jogo mostra a mesma lista. */
  function change(part: Partial<View>) {
    const next = { ...view, ...part };
    setView(next);
    setLimit(GAMES_PER_STEP);
    const query = new URLSearchParams();
    if (next.search) query.set("busca", next.search);
    if (next.filter !== "todos") query.set("filtro", next.filter);
    if (next.status !== "qualquer") query.set("estado", next.status);
    if (next.order !== "recentes") query.set("ordem", next.order);
    window.history.replaceState(null, "", query.size ? `?${query}` : window.location.pathname);
  }

  return (
    <div className="flex flex-col gap-6">
      <h2 className="sr-only">Todos os jogos</h2>
      <div className="flex flex-wrap items-center gap-3">
        <Input
          type="search"
          name="busca"
          aria-label="Buscar jogo"
          placeholder="Buscar jogo…"
          autoComplete="off"
          spellCheck={false}
          value={view.search}
          onChange={(event) => change({ search: event.target.value })}
          className="h-10 sm:w-72"
        />
        <Choice
          label="Mostrar"
          options={FILTERS}
          value={view.filter}
          onChange={(filter) => change({ filter })}
        />
        <select
          aria-label="Filtrar por estado"
          value={view.status}
          onChange={(event) => change({ status: event.target.value as View["status"] })}
          className={cn(SELECT_CLASS, "h-10")}
        >
          {Object.entries(STATUS_FILTERS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Choice
          label="Ordenar por"
          options={ORDERS}
          value={view.order}
          onChange={(order) => change({ order })}
        />
        <p role="status" className="text-sm text-muted-foreground sm:ml-auto">
          {found.length.toLocaleString("pt-BR")} {found.length === 1 ? "jogo" : "jogos"}
        </p>
      </div>
      {found.length === 0 ? (
        <p className="text-muted-foreground">Nenhum jogo encontrado. Mude a busca ou os filtros.</p>
      ) : (
        <ul
          aria-label="Jogos"
          className="grid grid-cols-1 gap-x-5 gap-y-8 min-[30rem]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 4xl:grid-cols-8 5xl:grid-cols-10"
        >
          {found.slice(0, limit).map((game) => (
            <GameCard key={game.appId} game={game} canChoose={game.canChoose} />
          ))}
        </ul>
      )}
      {found.length > limit && (
        <Button
          variant="secondary"
          size="lg"
          className="self-start"
          onClick={() => setLimit((current) => current + GAMES_PER_STEP)}
        >
          Mostrar mais jogos
        </Button>
      )}
    </div>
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
          <li key={eventKey(event)} className="relative flex items-center gap-3">
            <GameCover src={event.imageUrl} className="w-24" />
            <EventText event={event}>
              <GameLink game={event} className="font-semibold" />
            </EventText>
          </li>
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

export function Games() {
  const { games, events, signedOut, failed, retry } = useCatalog();
  return (
    <Page
      title="Jogos"
      about="Todos os jogos que a Steam registrou no seu computador. O estado e a estrela são escolhas suas."
    >
      {signedOut && <SignedOut />}
      {failed && <LoadError title="Não foi possível carregar os jogos" onRetry={retry} />}
      {!failed && !signedOut && !games && (
        <div role="status" className="flex flex-col gap-6">
          <span className="sr-only">Carregando jogos…</span>
          <Skeleton className="h-10 max-w-xl" />
          <Skeleton className="h-96" />
        </div>
      )}
      {!failed && games?.length === 0 && <NoSessions />}
      {!failed && games && games.length > 0 && <GameGrid games={games} />}
      {!failed && games && events.length > 0 && <RecentEvents events={events} />}
    </Page>
  );
}
