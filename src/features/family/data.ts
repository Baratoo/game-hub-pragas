"use client";

import type { GameStatus } from "@/features/games/types";
import type { ShopGame } from "@/features/shop/data";
import { createResource } from "@/lib/resource";

// Resposta de GET /api/family. Espelha worker/family.ts e worker/db/family.ts.

export type Member = {
  steamId: string;
  name: string | null;
  avatarUrl: string | null;
  joinedAt: number | null;
  /** É a pessoa que está usando o site. */
  me: boolean;
};
export type FamilyGame = {
  appId: number;
  name: string | null;
  imageUrl: string | null;
  capsuleUrl: string | null;
  tags: number[];
  /** Tipo na loja. null enquanto ela não foi consultada. */
  kind: number | null;
  /** Formas de jogar em grupo, pelos números das categorias da loja. null: ainda não se sabe. */
  modes: number[] | null;
  /** SteamID de cada dono: um por cópia. */
  owners: string[];
  /** Motivo que a Steam dá para não compartilhar. Zero: compartilhado. */
  excluded: number;
  /** Tempo da própria pessoa, contado pela Steam. null é desconhecido, nunca zero. */
  minutes: number | null;
  lastPlayedAt: number | null;
  favorite: boolean;
  status: GameStatus | null;
  /** A pessoa tirou o jogo da biblioteca dela. */
  removed: boolean;
};
export type FamilyResponse = {
  /** null quando a pessoa não conectou ou não participa de uma família. */
  family: { name: string; observedAt: number; members: Member[] } | null;
  games: FamilyGame[];
};

// Resposta de GET /api/family/group: o que os membros que usam o site têm em comum.
export type GroupResponse = {
  people: {
    steamId: string;
    /** Jogos com mais de uma hora. */
    games: number;
    /** Marcadores que a pessoa mais joga, de 0 a 1. */
    tags: [tag: number, value: number][];
  }[];
  games: {
    appId: number;
    name: string | null;
    imageUrl: string | null;
    tags: number[];
    /** SteamID de quem tem, de quem passou de uma hora e de quem terminou. */
    owners: string[];
    players: string[];
    finished: string[];
  }[];
};

// Resposta de GET /api/family/wishlist. Espelha worker/wishlist.ts.
export type WishlistResponse = {
  /** Membros com conta no site. "total" é null enquanto a Steam não respondeu. */
  people: { steamId: string; total: number | null }[];
  games: { game: ShopGame; wantedBy: string[] }[];
  /** Listas e jogos que ainda falta ler. */
  pending: number;
};

export const [WishlistProvider, useWishlist] = createResource<WishlistResponse>("/family/wishlist");
export const [GroupProvider, useGroup] = createResource<GroupResponse>("/family/group");
export const [FamilyProvider, useFamily] = createResource<FamilyResponse>("/family");
