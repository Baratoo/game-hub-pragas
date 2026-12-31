// Resposta de GET /api/local. Espelha worker/local.ts.

export type GameStatus = "want" | "playing" | "finished" | "paused" | "dropped";

export type LocalGame = {
  appId: number;
  name: string | null;
  imageUrl: string | null;
  /** Total que a Steam guarda no computador. Não é a API da Steam. */
  steamLocal: { minutes: number | null; lastPlayedAt: number | null; observedAt: number } | null;
  /** Soma das sessões medidas. Já faz parte do total da Steam: nunca somar os dois. */
  collector: { sessions: number; seconds: number; lastPlayedAt: number } | null;
  family: { firstUsedAt: number; lastUsedAt: number } | null;
  installed: { computer: string; sizeBytes: number; license: "own" | "family" | null }[];
  workshop: { items: number; subscribed: number } | null;
  /** Escolhas da própria pessoa no site. */
  favorite: boolean;
  status: GameStatus | null;
};

export type LocalEvent = {
  appId: number;
  name: string | null;
  imageUrl: string | null;
  kind: "installed" | "uninstalled";
  at: number;
};

export type LocalResponse = { games: LocalGame[]; events: LocalEvent[] };
