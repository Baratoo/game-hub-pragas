"use client";

import type { GameStatus } from "@/features/games/types";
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

export const [FamilyProvider, useFamily] = createResource<FamilyResponse>("/family");
