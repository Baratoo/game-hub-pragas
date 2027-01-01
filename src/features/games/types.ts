// Resposta de GET /api/local. Espelha worker/local.ts.

export type GameStatus = "want" | "playing" | "finished" | "paused" | "dropped";

/** Resultado da última leitura da conta Steam. */
export type SyncState =
  | "ok"
  | "private"
  | "rejected"
  | "limited"
  | "unavailable"
  | "not_configured"
  | "no_stats"
  | "not_owned";

export type SyncStatus = {
  /** Falso enquanto ninguém cadastrou a chave da Steam no servidor. */
  configured: boolean;
  attemptedAt: number | null;
  syncedAt: number | null;
  library: SyncState | null;
  achievements: SyncState | null;
  /** Jogos com tempo novo que ainda esperam a consulta das conquistas. */
  pendingAchievements: number;
  /** Jogos em que o site ainda não sabe se alguma conquista prova o fim da campanha. */
  pendingEndings?: number;
};

export type LocalGame = {
  appId: number;
  name: string | null;
  imageUrl: string | null;
  /** Capa vertical da Steam. */
  capsuleUrl: string | null;
  /** A Steam lista o jogo na conta da pessoa. null enquanto a conta nunca foi lida. */
  owned: boolean | null;
  /** Quando o site viu o jogo na conta pela primeira vez. Não é a data da compra. */
  addedAt: number | null;
  /** Programa, e não jogo, segundo a loja. */
  program: boolean;
  /** Marcadores da loja. */
  tags: number[];
  /** null quando ainda não se sabe; total zero quando o jogo não tem conquistas. */
  achievements: { unlocked: number; total: number } | null;
  /** Lido da conta pela API oficial. Tempo null é desconhecido, nunca zero. */
  steamApi: {
    minutes: number | null;
    recentMinutes: number | null;
    lastPlayedAt: number | null;
  } | null;
  /** O mesmo total, lido do computador. Nunca somar com o da API. */
  steamLocal: { minutes: number | null; lastPlayedAt: number | null; observedAt: number } | null;
  /** Soma das sessões medidas. Já faz parte do total da Steam: nunca somar os dois. */
  collector: { sessions: number; seconds: number; lastPlayedAt: number } | null;
  family: { firstUsedAt: number; lastUsedAt: number } | null;
  installed: { computer: string; sizeBytes: number; license: "own" | "family" | null }[];
  workshop: { items: number; subscribed: number } | null;
  /** Escolhas da própria pessoa no site. */
  favorite: boolean;
  status: GameStatus | null;
  /**
   * As conquistas provam que a campanha terminou: a do final ou todas elas. null sem essa prova. "counts": vale como "Finalizado", porque a pessoa não escolheu outro estado depois.
   */
  campaignEnd?: { at: number | null; counts: boolean } | null;
  /** Alguma conquista do jogo prova o fim da campanha. null enquanto o site não leu as dele. */
  hasEnding?: boolean | null;
};

export type LocalEvent = {
  appId: number;
  name: string | null;
  imageUrl: string | null;
  kind: "installed" | "uninstalled";
  at: number;
};

export type LocalResponse = {
  games: LocalGame[];
  events: LocalEvent[];
  /** Jogos que a pessoa tirou da biblioteca. */
  removed: number[];
  sync: SyncStatus;
};

// Resposta de GET /api/games/:id e /achievements. Espelha worker/library.ts.

export type StorePage = {
  bannerUrl: string | null;
  description: string | null;
  developers: string[];
  publishers: string[];
  releasedAt: number | null;
  reviews: { positive: number; total: number; label: string | null } | null;
  screenshots: string[];
  tags: string[];
  modes: string[];
  features: string[];
  dlcs: {
    total: number;
    items: { appId: number; name: string; imageUrl: string | null }[];
  } | null;
};
/** "page" é null quando o jogo não tem página na loja. */
export type StoreResponse = { page: StorePage | null; checkedAt: number | null; stale: boolean };

export type AchievementRow = [
  id: string,
  name: string,
  description: string | null,
  icon: string | null,
  iconGray: string | null,
  hidden: 0 | 1,
  percent: number | null,
];
export type AchievementsResponse = {
  list: AchievementRow[] | null;
  player: { total: number; unlocked: [id: string, at: number | null][] } | null;
  playerCheckedAt: number | null;
  stats: [name: string, value: number][] | null;
  /** Conquistas que só saem para quem termina a campanha. Vazia quando nenhuma diz isso. */
  endings?: string[];
  problem: SyncState | null;
};
