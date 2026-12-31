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
  /** null quando a loja não informa; nunca significa grátis. */
  price: Price | null;
};

export type ShopList = { games: ShopGame[]; checkedAt: number };
