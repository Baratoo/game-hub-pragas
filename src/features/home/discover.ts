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
  recommended: {
    /** O jogo da pessoa que explica as sugestões; "finished" quando ela já o zerou. */
    because: { appId: number; name: string; finished?: boolean };
    games: StoreGame[];
  }[];
};

export const [DiscoverProvider, useDiscover] = createResource<Discover>("/discover");
