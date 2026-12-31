"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { GameLink } from "@/components/game-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatHours } from "@/features/history/format";
import { LoadError, NoSessions } from "@/features/history/messages";
import { Page, Section } from "@/features/shell/page";

import { type Filter, FILTERS, type Game, type Order, ORDERS, selectGames } from "./catalog";
import { eventKey, EventText } from "./events";
import type { LocalEvent } from "./types";
import { useCatalog } from "./use-catalog";

const FIRST_EVENTS = 6;
const MAX_EVENTS = 30;

function timeOf(game: Game): string {
  if (game.steamSeconds !== null) return `${formatHours(game.steamSeconds)} na Steam`;
  if (game.sessions > 0) return `${formatHours(game.sessionSeconds)} em sessões`;
  return "Tempo não informado";
}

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
  const [view, setView] = useState({
    search: params.get("busca") ?? "",
    filter: read<Filter>(FILTERS, params.get("filtro"), "todos"),
    order: read<Order>(ORDERS, params.get("ordem"), "recentes"),
  });
  const shown = useMemo(
    () => selectGames(games, view.search, view.filter, view.order),
    [games, view],
  );

  /** Guarda a escolha no endereço: voltar da página de um jogo mostra a mesma lista. */
  function change(part: Partial<typeof view>) {
    const next = { ...view, ...part };
    setView(next);
    const query = new URLSearchParams();
    if (next.search) query.set("busca", next.search);
    if (next.filter !== "todos") query.set("filtro", next.filter);
    if (next.order !== "recentes") query.set("ordem", next.order);
    window.history.replaceState(null, "", query.size ? `?${query}` : window.location.pathname);
  }

  return (
    <div className="flex flex-col gap-6">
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
        <Choice
          label="Ordenar por"
          options={ORDERS}
          value={view.order}
          onChange={(order) => change({ order })}
        />
        <p role="status" className="text-sm text-muted-foreground sm:ml-auto">
          {shown.length} {shown.length === 1 ? "jogo" : "jogos"}
        </p>
      </div>
      {shown.length === 0 ? (
        <p className="text-muted-foreground">
          Nenhum jogo encontrado. Mude a busca ou escolha Todos.
        </p>
      ) : (
        <ul
          aria-label="Jogos"
          className="grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6"
        >
          {shown.map((game) => (
            <li key={game.appId} className="relative flex min-w-0 flex-col gap-2">
              <GameCover src={game.imageUrl} className="w-full" />
              <div className="text-sm">
                <h2 className="truncate font-semibold">
                  <GameLink game={game} />
                </h2>
                <p className="text-muted-foreground">{timeOf(game)}</p>
              </div>
            </li>
          ))}
        </ul>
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
      <ul className="grid gap-x-10 gap-y-4 md:grid-cols-2 xl:grid-cols-3">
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
  const { games, events, failed, retry } = useCatalog();
  return (
    <Page title="Jogos" about="Todos os jogos que a Steam registrou no seu computador.">
      {failed && <LoadError title="Não foi possível carregar os jogos" onRetry={retry} />}
      {!failed && !games && (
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
