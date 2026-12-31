"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { GameCard } from "./game-card";
import { gameTitle, STATUS_LABEL } from "./library";
import type { GameStatus, LocalGame } from "./types";

const GAMES_PER_STEP = 24;
const FILTERS = { all: "Todos", favorite: "Favoritos", ...STATUS_LABEL, none: "Sem estado" };
type Filter = keyof typeof FILTERS;

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

function matches(game: LocalGame, filter: Filter) {
  if (filter === "all") return true;
  if (filter === "favorite") return game.favorite;
  if (filter === "none") return game.status === null;
  return game.status === (filter as GameStatus);
}

/** Todos os jogos da pessoa, com busca e filtro por estado. */
export function AllGames({ games }: { games: LocalGame[] }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(GAMES_PER_STEP);
  const found = useMemo(() => {
    const words = plain(search.trim());
    return games.filter((game) => matches(game, filter) && plain(gameTitle(game)).includes(words));
  }, [games, search, filter]);

  return (
    <>
      <div className="flex flex-col gap-4">
        <Input
          type="search"
          aria-label="Buscar jogo pelo nome"
          placeholder="Buscar jogo"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setShown(GAMES_PER_STEP);
          }}
          className="h-10 max-w-md"
        />
        <ToggleGroup
          aria-label="Filtrar por estado"
          variant="outline"
          spacing={2}
          value={[filter]}
          onValueChange={([value]) => {
            if (!value) return;
            setFilter(value as Filter);
            setShown(GAMES_PER_STEP);
          }}
          className="w-full flex-wrap"
        >
          {Object.entries(FILTERS).map(([value, label]) => (
            <ToggleGroupItem key={value} value={value} className="h-9 px-4!">
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {found.length === 0
          ? "Nenhum jogo com esta busca e este filtro."
          : `${found.length.toLocaleString("pt-BR")} ${found.length === 1 ? "jogo" : "jogos"}`}
      </p>
      <ul className="grid grid-cols-1 gap-x-5 gap-y-8 min-[30rem]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {found.slice(0, shown).map((game) => (
          <GameCard key={game.appId} game={game} />
        ))}
      </ul>
      {found.length > shown && (
        <Button
          variant="secondary"
          size="lg"
          className="self-start"
          onClick={() => setShown((current) => current + GAMES_PER_STEP)}
        >
          Mostrar mais jogos
        </Button>
      )}
    </>
  );
}
