"use client";

import { useMemo, useState } from "react";

import { gameTitle } from "@/components/game-link";
import { Skeleton } from "@/components/ui/skeleton";
import type { LocalGame } from "@/features/games/types";
import { useNew, useSearches } from "@/features/shop/data";
import { useKnown } from "@/features/shop/known";
import { PriceTag } from "@/features/shop/price";
import { ShopShelf } from "@/features/shop/shop-shelf";
import { pairOf, similarTo } from "@/features/shop/taste";

import { Part } from "./part";

/** O que jogar depois de um jogo zerado: parecidos com ele, à venda na Steam. */
export function SimilarTo({ game }: { game: LocalGame }) {
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const { known, waiting } = useKnown();
  // Só para saber quais marcadores são comuns: se falhar, todos valem igual.
  const fresh = useNew();
  const found = useSearches([pairOf(game)]);
  const games = useMemo(
    () =>
      waiting || fresh.status === "loading" || !found
        ? null
        : similarTo(game, found, fresh.data?.games ?? [], known),
    [waiting, fresh.status, fresh.data, found, game, known],
  );
  const label = `Parecidos com ${gameTitle(game)}`;
  return (
    <Part id="parecidos" title={label}>
      {!games ? (
        <div role="status">
          <span className="sr-only">Procurando jogos parecidos…</span>
          <Skeleton className="h-60" />
        </div>
      ) : games.length > 0 ? (
        <ShopShelf
          half
          label={label}
          items={games.map((item) => ({
            game: item,
            price: <PriceTag game={item} now={now} />,
            note: item.reviews && (
              <span className="text-muted-foreground">
                {item.reviews.positive}% de avaliações positivas
              </span>
            ),
          }))}
        />
      ) : (
        <p className="text-muted-foreground">
          Nenhum jogo parecido apareceu agora. Na Loja há outras sugestões para você.
        </p>
      )}
    </Part>
  );
}
