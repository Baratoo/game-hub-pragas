import { createResource } from "@/lib/resource";

export type StoreGame = {
  appId: number;
  name: string;
  imageUrl: string;
  /** Avaliações positivas na Steam, em %. */
  positive: number;
};

/** Resposta de GET /api/discover. Espelha worker/games.ts. */
export type Discover = {
  banners: { appId: number; imageUrl: string }[];
  /** Programas com sessão, como o Wallpaper Engine. */
  notGames: number[];
  recommended: { because: { appId: number; name: string }; games: StoreGame[] }[];
  popular: StoreGame[];
};

export const [DiscoverProvider, useDiscover] = createResource<Discover>("/discover");
