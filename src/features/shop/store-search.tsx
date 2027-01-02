"use client";

import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadError } from "@/features/history/messages";
import { Section } from "@/features/shell/page";
import { api } from "@/lib/api";

import type { ShopGame, ShopList } from "./data";
import { type ShelfItem, ShopShelf } from "./shop-shelf";

/** Espera a pessoa parar de digitar: cada pesquisa é um pedido à Steam. */
const PAUSE = 400;
const MIN = 2;

/** Pesquisa na loja da Steam pelo nome. Só o texto digitado sai do site. */
export function StoreSearch({ itemOf }: { itemOf: (game: ShopGame) => ShelfItem }) {
  const [text, setText] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; games: ShopGame[] | null }>();
  const name = text.trim();
  const key = `${attempt} ${name}`;
  const asking = name.length >= MIN;
  useEffect(() => {
    if (!asking) return;
    let current = true;
    const show = (games: ShopGame[] | null) => current && setResult({ key, games });
    const timer = setTimeout(() => {
      api<ShopList>(`/shop/find?q=${encodeURIComponent(name)}`).then(
        ({ games }) => show(games),
        () => show(null),
      );
    }, PAUSE);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [asking, key, name]);

  const found = result?.key === key ? result : undefined;
  return (
    <div className="flex flex-col gap-6">
      <Input
        type="search"
        name="pesquisa"
        aria-label="Pesquisar na loja da Steam"
        placeholder="Pesquisar na loja da Steam…"
        autoComplete="off"
        spellCheck={false}
        maxLength={60}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="h-10 sm:w-96"
      />
      {asking && (
        <Section id="resultados" title={`Resultados para “${name}”`}>
          {!found ? (
            <div role="status">
              <span className="sr-only">Pesquisando…</span>
              <Skeleton className="h-60" />
            </div>
          ) : !found.games ? (
            <LoadError
              title="A loja da Steam não respondeu"
              onRetry={() => setAttempt((count) => count + 1)}
            />
          ) : found.games.length > 0 ? (
            <ShopShelf label="Resultados da pesquisa" items={found.games.map(itemOf)} />
          ) : (
            <p role="status" className="text-muted-foreground">
              Nenhum jogo com esse nome na loja da Steam.
            </p>
          )}
        </Section>
      )}
    </div>
  );
}
