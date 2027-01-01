"use client";

import { useEffect, useState } from "react";

import { api } from "@/lib/api";
import { createResource } from "@/lib/resource";

// Respostas de GET /api/shop/*. Espelham worker/steam.ts e worker/shop.ts.

export type Price = {
  /** Em centavos de real. */
  now: number;
  before: number;
  /** Zero quando não há desconto. */
  percent: number;
  endsAt: number | null;
};

export type ShopGame = {
  appId: number;
  name: string;
  imageUrl: string;
  bannerUrl: string | null;
  /** Marcadores da loja, do mais ao menos importante. */
  tags: number[];
  releasedAt: number | null;
  reviews: { positive: number; count: number } | null;
  free: boolean;
  /** A Steam deixa compartilhar na família. Falta nas listas guardadas antes de o site ler isto. */
  familySharing?: boolean;
  /** null quando a loja não informa; nunca significa grátis. */
  price: Price | null;
};

export type ShopList = { games: ShopGame[]; checkedAt: number };

// Uma lista por pedido: se uma falhar, as outras seções continuam.
export const [NewProvider, useNew] = createResource<ShopList>("/shop/new");
export const [DealsProvider, useDeals] = createResource<ShopList>("/shop/deals");
export const [TopProvider, useTop] = createResource<ShopList>("/shop/top");
export const [PlayedProvider, usePlayed] = createResource<ShopList>("/shop/played");
export const [SillyProvider, useSilly] = createResource<ShopList>("/shop/silly");

/**
 * Procura na loja cada par de gêneros, com e sem desconto. null enquanto espera; sem resposta, segue
 * com o que houver. Só os números dos gêneros saem do navegador.
 */
export function useSearches(pairs: number[][] | null): ShopGame[] | null {
  const key = pairs?.map((pair) => pair.join()).join(";") ?? null;
  const [result, setResult] = useState<{ key: string; games: ShopGame[] }>();
  useEffect(() => {
    if (!key) return;
    let current = true;
    const paths = key
      .split(";")
      .flatMap((tags) => [`/shop/search?tags=${tags}`, `/shop/search?tags=${tags}&deals=1`]);
    void Promise.allSettled(paths.map((path) => api<ShopList>(path))).then((answers) => {
      if (!current) return;
      const games = answers.flatMap((a) => (a.status === "fulfilled" ? a.value.games : []));
      setResult({ key, games });
    });
    return () => {
      current = false;
    };
  }, [key]);
  if (key === null) return null;
  if (key === "") return [];
  return result?.key === key ? result.games : null;
}
