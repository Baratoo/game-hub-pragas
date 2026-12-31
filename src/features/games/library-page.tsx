"use client";

import { ListFilterIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { GameLink } from "@/components/game-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatHours } from "@/features/history/format";
import { LoadError, NoSessions, SignedOut } from "@/features/history/messages";
import { Page, Section } from "@/features/shell/page";
import { cn } from "@/lib/utils";

import {
  FILTERS,
  type Game,
  GENRES,
  HOURS,
  INITIAL_VIEW,
  ORDERS,
  ORIGINS,
  PROGRESS,
  readView,
  selectGames,
  STATUS_FILTERS,
  summarizeLibrary,
  type View,
  writeView,
} from "./catalog";
import { eventKey, EventText } from "./events";
import { Fact } from "./fact";
import { SELECT_CLASS } from "./game-card";
import { LibraryCard } from "./library-card";
import { SteamSync } from "./steam-sync";
import type { LocalEvent, SyncStatus } from "./types";
import { useCatalog } from "./use-catalog";

const GAMES_PER_STEP = 60;
/** Capas da primeira tela: carregam antes das outras. */
const FIRST_COVERS = 8;
const FIRST_EVENTS = 6;
const MAX_EVENTS = 30;

const number = (value: number) => value.toLocaleString("pt-BR");

function Select({
  label,
  options,
  value,
  initial,
  onChange,
}: {
  label: string;
  options: [value: string, text: string][];
  value: string;
  initial: string;
  onChange: (value: string) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      // Filtro em uso ganha contorno: assim dá para ver por que a lista encolheu.
      className={cn(SELECT_CLASS, "h-10 max-sm:w-full", value !== initial && "border-brand-text")}
    >
      {options.map(([key, text]) => (
        <option key={key} value={key}>
          {text}
        </option>
      ))}
    </select>
  );
}

function Summary({ games, sync }: { games: Game[]; sync: SyncStatus }) {
  const total = useMemo(() => summarizeLibrary(games), [games]);
  const read = sync.syncedAt !== null;
  const outside = total.games - total.owned;
  return (
    <dl className="grid grid-cols-2 gap-x-5 gap-y-6 lg:grid-cols-4 lg:gap-x-8">
      <Fact
        label={read ? "Jogos na sua conta" : "Jogos conhecidos"}
        value={number(read ? total.owned : total.games)}
        note={
          read
            ? outside > 0
              ? `Mais ${number(outside)} de fora da conta`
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
        label="Tempo de jogo"
        value={formatHours(total.seconds)}
        note="Somando todos os jogos"
      />
      {total.gamesWithProgress > 0 && (
        <Fact
          label="Conquistas"
          value={number(total.unlocked)}
          note={`${number(total.complete)} ${total.complete === 1 ? "jogo completo" : "jogos completos"}`}
        />
      )}
    </dl>
  );
}

function Filters({
  games,
  view,
  found,
  onChange,
}: {
  games: Game[];
  view: View;
  found: number;
  onChange: (part: Partial<View>) => void;
}) {
  const genres = useMemo(() => {
    const present = new Set(games.flatMap((game) => game.tags));
    return Object.entries(GENRES)
      .filter(([tag]) => present.has(Number(tag)))
      .sort(([, a], [, b]) => a.localeCompare(b, "pt-BR"));
  }, [games]);
  const pick = <K extends keyof View>(key: K, label: string, options: Record<string, string>) => (
    <Select
      label={label}
      options={Object.entries(options)}
      value={String(view[key])}
      initial={String(INITIAL_VIEW[key])}
      onChange={(value) => onChange({ [key]: value })}
    />
  );
  const [open, setOpen] = useState(false);
  const inUse = (["status", "genre", "hours", "progress", "origin"] as const).filter(
    (key) => view[key] !== INITIAL_VIEW[key],
  ).length;
  const changed = writeView({ ...view, order: INITIAL_VIEW.order }) !== "";
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          type="search"
          name="busca"
          aria-label="Buscar jogo"
          placeholder="Buscar jogo…"
          autoComplete="off"
          spellCheck={false}
          value={view.search}
          onChange={(event) => onChange({ search: event.target.value })}
          className="h-10 sm:w-72"
        />
        <ToggleGroup
          aria-label="Mostrar"
          variant="outline"
          spacing={1}
          value={[view.filter]}
          onValueChange={([next]) => next && onChange({ filter: next as View["filter"] })}
          className="max-sm:-mx-4 max-sm:w-auto max-sm:max-w-screen max-sm:[scrollbar-width:none] max-sm:overflow-x-auto max-sm:px-4 max-sm:py-1"
        >
          {Object.entries(FILTERS).map(([key, text]) => (
            <ToggleGroupItem key={key} value={key} className="h-10 px-3.5!">
              {text}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
        {/* No celular, os filtros ficam recolhidos para as capas aparecerem logo. */}
        <Button
          variant="secondary"
          size="lg"
          aria-expanded={open}
          aria-controls="filtros"
          onClick={() => setOpen(!open)}
          className="h-10 sm:hidden"
        >
          <ListFilterIcon aria-hidden data-icon="inline-start" />
          Filtros{inUse > 0 && ` (${inUse})`}
        </Button>
        {pick("order", "Ordenar por", ORDERS)}
        <div
          id="filtros"
          className={cn("col-span-2 grid grid-cols-2 gap-3 sm:contents", !open && "max-sm:hidden")}
        >
          {pick("status", "Filtrar por estado", STATUS_FILTERS)}
          {genres.length > 0 && (
            <Select
              label="Filtrar por gênero"
              options={[["0", "Qualquer gênero"], ...genres]}
              value={String(view.genre)}
              initial="0"
              onChange={(value) => onChange({ genre: Number(value) })}
            />
          )}
          {pick("hours", "Filtrar por horas jogadas", HOURS)}
          {pick("progress", "Filtrar por conquistas", PROGRESS)}
          {pick("origin", "Filtrar por origem", ORIGINS)}
        </div>
        {changed && (
          <Button
            variant="ghost"
            size="lg"
            onClick={() => onChange({ ...INITIAL_VIEW, order: view.order })}
          >
            Limpar filtros
          </Button>
        )}
        <p role="status" className="text-sm text-muted-foreground max-sm:col-span-2 sm:ml-auto">
          {number(found)} {found === 1 ? "jogo" : "jogos"}
        </p>
      </div>
    </div>
  );
}

function GameGrid({ games }: { games: Game[] }) {
  const params = useSearchParams();
  const [view, setView] = useState<View>(() => readView(new URLSearchParams(params)));
  const [limit, setLimit] = useState(GAMES_PER_STEP);
  const found = useMemo(() => selectGames(games, view), [games, view]);

  /** Guarda a escolha no endereço: voltar da página de um jogo mostra a mesma lista. */
  function change(part: Partial<View>) {
    const next = { ...view, ...part };
    setView(next);
    setLimit(GAMES_PER_STEP);
    const query = writeView(next);
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }

  return (
    <section aria-labelledby="todos" className="flex flex-col gap-6">
      <h2 id="todos" className="sr-only">
        Todos os jogos
      </h2>
      <Filters games={games} view={view} found={found.length} onChange={change} />
      {found.length === 0 ? (
        <p className="text-muted-foreground">Nenhum jogo encontrado. Mude a busca ou os filtros.</p>
      ) : (
        <ul
          aria-label="Jogos"
          className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 xl:gap-x-5 2xl:grid-cols-7 3xl:grid-cols-9 4xl:grid-cols-12 5xl:grid-cols-14"
        >
          {found.slice(0, limit).map((game, index) => (
            <LibraryCard key={game.appId} game={game} priority={index < FIRST_COVERS} />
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
    </section>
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

export function LibraryPage() {
  const { games, events, sync, signedOut, failed, retry } = useCatalog();
  return (
    <Page title="Biblioteca">
      {signedOut && <SignedOut />}
      {failed && <LoadError title="Não foi possível carregar os jogos" onRetry={retry} />}
      {!failed && !signedOut && !games && (
        <div role="status" className="flex flex-col gap-6">
          <span className="sr-only">Carregando jogos…</span>
          <Skeleton className="h-24" />
          <Skeleton className="h-10 max-w-xl" />
          <Skeleton className="h-96" />
        </div>
      )}
      {!failed && games && sync && (
        <>
          <SteamSync sync={sync} />
          {games.length === 0 ? (
            // Com a conta lida e aberta, a lista vazia é mesmo uma conta sem jogos.
            <NoSessions />
          ) : (
            <>
              <Summary games={games} sync={sync} />
              <GameGrid games={games} />
            </>
          )}
          {events.length > 0 && <RecentEvents events={events} />}
        </>
      )}
    </Page>
  );
}
