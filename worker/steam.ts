import { HttpError } from "./http";
import { type StoreTrailers, pickTrailers } from "./trailers";

// Conversa com os servidores da Steam. Entrada: OpenID 2.0, sem chave e sem senha.
// https://partner.steamgames.com/doc/features/auth#website

const OPENID_NS = "http://specs.openid.net/auth/2.0";
const SELECT = "http://specs.openid.net/auth/2.0/identifier_select";
const CLAIMED_ID = /^https:\/\/steamcommunity\.com\/openid\/id\/(7656119\d{10})$/;
const SIGNED = ["op_endpoint", "claimed_id", "identity", "return_to", "response_nonce"];
const NONCE_MAX_AGE = 5 * 60;

export function loginUrl(openidUrl: string, returnTo: string): string {
  const url = new URL(openidUrl);
  url.search = new URLSearchParams({
    "openid.ns": OPENID_NS,
    "openid.mode": "checkid_setup",
    "openid.return_to": returnTo,
    "openid.realm": new URL(returnTo).origin,
    "openid.identity": SELECT,
    "openid.claimed_id": SELECT,
  }).toString();
  return url.toString();
}

/**
 * Confere a resposta da Steam e devolve o SteamID. Primeiro valida tudo aqui; depois
 * pergunta à própria Steam se a assinatura é dela. Sem essa segunda parte, qualquer
 * pessoa poderia montar um endereço dizendo ser outra.
 */
export async function verifyLogin(
  openidUrl: string,
  params: URLSearchParams,
  returnTo: string,
  now: number,
): Promise<{ steamId: string; nonce: string; nonceExpiresAt: number }> {
  const invalid = () => new HttpError(400, "invalid_login");
  const get = (name: string) => {
    const values = params.getAll(`openid.${name}`);
    if (values.length !== 1 || !values[0]) throw invalid();
    return values[0];
  };

  const signed = get("signed").split(",");
  const steamId = CLAIMED_ID.exec(get("claimed_id"))?.[1];
  const nonce = get("response_nonce");
  const nonceTime = Date.parse(nonce.slice(0, 20)) / 1000;
  if (
    get("ns") !== OPENID_NS ||
    get("mode") !== "id_res" ||
    get("op_endpoint") !== openidUrl ||
    get("return_to") !== returnTo ||
    get("identity") !== get("claimed_id") ||
    !steamId ||
    !SIGNED.every((field) => signed.includes(field)) ||
    nonce.length > 255 ||
    !(Math.abs(now - nonceTime) <= NONCE_MAX_AGE)
  ) {
    throw invalid();
  }

  const body = new URLSearchParams();
  for (const [key, value] of params) if (key.startsWith("openid.")) body.append(key, value);
  body.set("openid.mode", "check_authentication");
  const response = await fetch(openidUrl, {
    method: "POST",
    body,
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!response?.ok) {
    console.error("Steam recusou a conferência da entrada", response?.status ?? "sem resposta");
    throw new HttpError(502, "steam_unavailable");
  }
  if (!/^is_valid:true$/m.test(await response.text())) throw invalid();
  return { steamId, nonce, nonceExpiresAt: now + 2 * NONCE_MAX_AGE };
}

/** Nome público do perfil. É só um enfeite: se falhar, a entrada continua. */
export async function fetchProfileName(profileUrl: string, steamId: string) {
  try {
    const response = await fetch(`${profileUrl}${steamId}?xml=1`, {
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) return null;
    const name = /<steamID><!\[CDATA\[([^\]]{1,64})\]\]><\/steamID>/.exec(await response.text());
    return name?.[1] ?? null;
  } catch {
    return null;
  }
}

const IMAGES = "https://shared.akamai.steamstatic.com/store_item_assets/";
const CONTEXT = { language: "brazilian", country_code: "BR" };
/** Avisos da loja para conteúdo sexual explícito (3 e 4): fora das sugestões. */
const ADULT = [3, 4];

type Assets = {
  asset_url_format?: unknown;
  header?: unknown;
  library_hero?: unknown;
  library_capsule?: unknown;
};
type StoreItem = {
  appid?: unknown;
  name?: unknown;
  /** 0 é jogo; programas como o Wallpaper Engine têm outro número. */
  type?: unknown;
  tagids?: unknown;
  assets?: Assets;
  content_descriptorids?: unknown;
  reviews?: {
    summary_filtered?: {
      percent_positive?: unknown;
      review_count?: unknown;
      review_score_label?: unknown;
    };
  };
  categories?: {
    supported_player_categoryids?: unknown;
    feature_categoryids?: unknown;
    controller_categoryids?: unknown;
  };
  basic_info?: {
    short_description?: unknown;
    publishers?: unknown;
    developers?: { name?: unknown }[];
  };
  release?: { steam_release_date?: unknown };
  is_free?: unknown;
  best_purchase_option?: {
    final_price_in_cents?: unknown;
    original_price_in_cents?: unknown;
    discount_pct?: unknown;
    /** A loja pede para não anunciar este desconto. */
    hide_discount_pct_for_compliance?: unknown;
    active_discounts?: { discount_end_date?: unknown }[];
  };
  screenshots?: { all_ages_screenshots?: unknown };
  trailers?: StoreTrailers;
};

const byIds = (appIds: number[]) => ({ ids: appIds.map((appid) => ({ appid })) });

/** Consulta a loja. Endereços públicos e sem chave, mas sem documentação oficial. */
async function callStore<T>(storeUrl: string, input: object): Promise<T | undefined> {
  const url = new URL(storeUrl);
  url.searchParams.set("input_json", JSON.stringify({ ...input, context: CONTEXT }));
  const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
  if (!response.ok) throw new Error(`loja respondeu ${response.status}`);
  return ((await response.json()) as { response?: T } | null)?.response;
}

async function askStore(storeUrl: string, input: object): Promise<StoreItem[]> {
  const items = (await callStore<{ store_items?: StoreItem[] }>(storeUrl, input))?.store_items;
  // Sem a lista, a resposta não diz nada sobre os jogos: tenta de novo depois.
  if (!Array.isArray(items)) throw new Error("loja respondeu sem a lista de jogos");
  return items;
}

function imageOf(
  assets: Assets | undefined,
  kind: "header" | "library_hero" | "library_capsule",
): string | null {
  const format = assets?.asset_url_format;
  const file = assets?.[kind];
  if (typeof format !== "string" || typeof file !== "string") return null;
  return URL.parse(IMAGES + format.replace("${FILENAME}", () => file))?.toString() ?? null;
}

const numbers = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is number => Number.isInteger(item)) : [];
/** Categoria "Conquistas Steam" da loja. */
const ACHIEVEMENTS = 22;
/** Formas de jogar em grupo: on-line, rede local, mesma tela e Remote Play Together (44). */
const GROUP_MODES = new Set([1, 9, 20, 24, 27, 36, 37, 38, 39, 44, 47, 48, 49]);

/** A loja separa as categorias em listas; aqui só importa quais o jogo tem. */
const groupModesOf = ({ categories }: StoreItem) =>
  [
    ...new Set([
      ...numbers(categories?.supported_player_categoryids),
      ...numbers(categories?.feature_categoryids),
    ]),
  ].filter((id) => GROUP_MODES.has(id));

export type CatalogGame = {
  name: string;
  imageUrl: string | null;
  capsuleUrl: string | null;
  kind: number | null;
  tags: number[];
  hasAchievements: boolean;
  /** Formas de jogar em grupo, pelos números das categorias da loja. */
  modes: number[];
};

const catalogOf = (item: StoreItem): CatalogGame => {
  const { name, assets, type, tagids, categories } = item;
  return {
    name: String(name).slice(0, 200),
    imageUrl: imageOf(assets, "header"),
    capsuleUrl: imageOf(assets, "library_capsule"),
    kind: Number.isInteger(type) ? (type as number) : null,
    tags: numbers(tagids).slice(0, 20),
    hasAchievements: numbers(categories?.feature_categoryids).includes(ACHIEVEMENTS),
    modes: groupModesOf(item),
  };
};

const isListed = (item: StoreItem): item is StoreItem & { appid: number; name: string } =>
  Number.isInteger(item.appid) &&
  (item.appid as number) > 0 &&
  typeof item.name === "string" &&
  item.name.length > 0;

/** Nomes, capas e marcadores de vários jogos de uma vez. Quem não tem página na loja não vem. */
export async function fetchGames(storeUrl: string, appIds: number[]) {
  const items = await askStore(storeUrl, {
    ...byIds(appIds),
    data_request: { include_assets: true, include_tag_count: 20 },
  });
  return new Map(items.filter(isListed).map((item) => [item.appid, catalogOf(item)]));
}

const namesOf = (value: unknown) =>
  (Array.isArray(value) ? (value as { name?: unknown }[]) : [])
    .flatMap(({ name }) => (typeof name === "string" && name ? [name.slice(0, 120)] : []))
    .slice(0, 6);

/** Tudo o que a página do jogo mostra da loja. null quando ele não tem página lá. */
export async function fetchStorePage(storeUrl: string, appId: number) {
  const [item] = (
    await askStore(storeUrl, {
      ...byIds([appId]),
      data_request: {
        include_assets: true,
        include_tag_count: 20,
        include_basic_info: true,
        include_release: true,
        include_reviews: true,
        include_screenshots: true,
      },
    })
  ).filter(isListed);
  if (!item) return null;
  const { basic_info: info, release, reviews, screenshots, categories } = item;
  const summary = reviews?.summary_filtered;
  const {
    percent_positive: positive,
    review_count: total,
    review_score_label: label,
  } = summary ?? {};
  const shots = screenshots?.all_ages_screenshots;
  return {
    game: catalogOf(item),
    modeIds: numbers(categories?.supported_player_categoryids),
    featureIds: [
      ...numbers(categories?.controller_categoryids),
      ...numbers(categories?.feature_categoryids),
    ],
    about: {
      bannerUrl: imageOf(item.assets, "library_hero"),
      description: text(info?.short_description, 1000),
      developers: namesOf(info?.developers),
      publishers: namesOf(info?.publishers),
      releasedAt:
        typeof release?.steam_release_date === "number" ? release.steam_release_date : null,
      reviews:
        typeof positive === "number" && typeof total === "number" && total > 0
          ? { positive, total, label: typeof label === "string" ? label.slice(0, 60) : null }
          : null,
      screenshots: (Array.isArray(shots) ? (shots as { filename?: unknown }[]) : [])
        .flatMap(({ filename }) =>
          typeof filename === "string" ? (URL.parse(IMAGES + filename)?.toString() ?? []) : [],
        )
        .slice(0, 12),
    },
  };
}

/** Números das DLCs. A loja só informa um jogo por vez e limita as consultas: use sob demanda. */
export async function fetchDlcIds(appUrl: string, appId: number): Promise<number[]> {
  const url = new URL(appUrl);
  // Pedir só "dlc" devolve sucesso sem a lista: pareceria um jogo sem DLC. Em "basic" ela vem.
  url.search = new URLSearchParams({
    appids: String(appId),
    filters: "basic",
    cc: "br",
  }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
  if (!response.ok) throw new Error(`loja respondeu ${response.status}`);
  const body: Record<string, { success?: unknown; data?: { dlc?: unknown } }> | null =
    await response.json();
  const entry = body?.[appId];
  if (entry?.success !== true) throw new Error("loja respondeu sem o jogo");
  return numbers(entry.data?.dlc);
}

/** Banner, os dois gêneros principais e se é mesmo um jogo. */
export async function fetchDetails(storeUrl: string, appIds: number[]) {
  const details = new Map<
    number,
    { appId: number; name: string; isGame: boolean; tags: number[]; bannerUrl: string | null }
  >();
  if (appIds.length === 0) return details;
  const items = await askStore(storeUrl, {
    ...byIds(appIds),
    data_request: { include_assets: true, include_tag_count: 2 },
  });
  for (const { appid, name, type, tagids, assets } of items) {
    if (typeof appid !== "number" || typeof name !== "string") continue;
    details.set(appid, {
      appId: appid,
      name: name.slice(0, 200),
      isGame: type === 0,
      tags: Array.isArray(tagids) ? tagids.filter(Number.isInteger).slice(0, 2) : [],
      bannerUrl: imageOf(assets, "library_hero"),
    });
  }
  return details;
}

const DAY = 24 * 60 * 60 * 1000;
let tagNames: { names: Map<number, string>; expiresAt: number } | null = null;

/** Nomes dos gêneros em português. São públicos e mudam pouco: ficam na memória por um dia. */
async function fetchTagNames(tagsUrl: string): Promise<Map<number, string>> {
  if (tagNames && tagNames.expiresAt > Date.now()) return tagNames.names;
  try {
    const url = new URL(tagsUrl);
    url.searchParams.set("language", CONTEXT.language);
    const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
    const body: { response?: { tags?: { tagid: number; name: string }[] } } = await response.json();
    const names = new Map((body.response?.tags ?? []).map(({ tagid, name }) => [tagid, name]));
    if (names.size > 0) tagNames = { names, expiresAt: Date.now() + DAY };
    return names;
  } catch {
    return new Map(); // Sem os nomes, o resto dos detalhes ainda vale.
  }
}

const text = (value: unknown, max: number) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;

/** Sinopse, gêneros, avaliação e trailer curto de um jogo. null se ele não está na loja. */
export async function fetchShowcase(storeUrl: string, tagsUrl: string, appId: number) {
  const [items, names] = await Promise.all([
    askStore(storeUrl, {
      ...byIds([appId]),
      data_request: {
        include_basic_info: true,
        include_release: true,
        include_reviews: true,
        include_tag_count: 5,
        include_trailers: true,
      },
    }),
    fetchTagNames(tagsUrl),
  ]);
  const item = items.find(({ appid, name }) => appid === appId && typeof name === "string");
  if (!item) return null;
  const { basic_info: info, content_descriptorids: warnings, tagids } = item;
  const { percent_positive: positive, review_count: count } = item.reviews?.summary_filtered ?? {};
  const releasedAt = item.release?.steam_release_date;
  const explicit = Array.isArray(warnings) && warnings.some((id) => ADULT.includes(id));
  return {
    about: text(info?.short_description, 1000),
    tags: Array.isArray(tagids) ? tagids.slice(0, 5).flatMap((id) => names.get(id) ?? []) : [],
    developer: text(info?.developers?.[0]?.name, 100),
    releasedAt: typeof releasedAt === "number" ? releasedAt : null,
    reviews: typeof positive === "number" && typeof count === "number" ? { positive, count } : null,
    trailer: explicit ? [] : pickTrailers(String(item.name), item.trailers),
  };
}

export type StoreGame = { appId: number; name: string; imageUrl: string; positive: number };

/** Jogos lançados mais procurados na loja, com todos os gêneros pedidos e bem avaliados. */
export async function searchStore(queryUrl: string, tags: number[], count: number) {
  const items = await askStore(queryUrl, {
    query: {
      start: 0,
      count,
      sort: 12,
      filters: {
        released_only: true,
        type_filters: { include_games: true },
        ...(tags.length > 0 && { tagids_must_match: tags.map((tag) => ({ tagids: [tag] })) }),
      },
    },
    data_request: { include_assets: true, include_reviews: true },
  });
  return items.flatMap(({ appid, name, assets, reviews, content_descriptorids: warnings }) => {
    const imageUrl = imageOf(assets, "header");
    const { percent_positive: positive, review_count: count } = reviews?.summary_filtered ?? {};
    if (typeof appid !== "number" || typeof name !== "string" || !imageUrl) return [];
    if (typeof positive !== "number" || positive < 75) return [];
    if (typeof count !== "number" || count < 200) return [];
    if (Array.isArray(warnings) && warnings.some((id) => ADULT.includes(id))) return [];
    return [{ appId: appid, name: name.slice(0, 200), imageUrl, positive } satisfies StoreGame];
  });
}

// ---- Aba Loja

export type ShopGame = {
  appId: number;
  name: string;
  imageUrl: string;
  bannerUrl: string | null;
  /** Marcadores da loja, do mais ao menos importante. */
  tags: number[];
  releasedAt: number | null;
  /** null quando ainda não há avaliações suficientes para a Steam informar. */
  reviews: { positive: number; count: number } | null;
  free: boolean;
  /** A loja marca o jogo com "Compartilhamento em família". */
  familySharing: boolean;
  /** Em centavos de real. null quando a loja não informa; nunca significa grátis. */
  price: { now: number; before: number; percent: number; endsAt: number | null } | null;
};

const SHOP_DATA = {
  include_assets: true,
  include_reviews: true,
  include_release: true,
  include_tag_count: 20,
};
const cents = (value: unknown) => {
  const amount = typeof value === "string" || typeof value === "number" ? Number(value) : NaN;
  return Number.isInteger(amount) && amount > 0 ? amount : null;
};

function priceOf(option: StoreItem["best_purchase_option"]): ShopGame["price"] {
  const amount = cents(option?.final_price_in_cents);
  if (!option || amount === null) return null;
  const before = cents(option.original_price_in_cents);
  const percent = cents(option.discount_pct);
  if (!before || !percent || before <= amount || option.hide_discount_pct_for_compliance === true) {
    return { now: amount, before: amount, percent: 0, endsAt: null };
  }
  const endsAt = option.active_discounts?.[0]?.discount_end_date;
  return { now: amount, before, percent, endsAt: typeof endsAt === "number" ? endsAt : null };
}

/** Categoria "Compartilhamento em família" da loja. Sem ela, a Steam não empresta o jogo. */
const FAMILY_SHARING = 62;

/** Marcador Hentai: alguns jogos o têm sem declarar conteúdo explícito. */
const HENTAI = 9130;

/** Só jogos, com capa e sem conteúdo sexual explícito. */
function shopGameOf(item: StoreItem): ShopGame[] {
  const { assets, reviews, release, content_descriptorids: warnings } = item;
  const imageUrl = imageOf(assets, "header");
  if (!isListed(item) || item.type !== 0 || !imageUrl) return [];
  if (numbers(warnings).some((id) => ADULT.includes(id))) return [];
  if (numbers(item.tagids).includes(HENTAI)) return [];
  const { percent_positive: positive, review_count: count } = reviews?.summary_filtered ?? {};
  const releasedAt = release?.steam_release_date;
  return [
    {
      appId: item.appid,
      name: item.name.slice(0, 200),
      imageUrl,
      bannerUrl: imageOf(assets, "library_hero"),
      tags: numbers(item.tagids).slice(0, 20),
      releasedAt: typeof releasedAt === "number" ? releasedAt : null,
      reviews:
        typeof positive === "number" && typeof count === "number" && count > 0
          ? { positive, count }
          : null,
      free: item.is_free === true,
      familySharing: numbers(item.categories?.feature_categoryids).includes(FAMILY_SHARING),
      price: priceOf(item.best_purchase_option),
    },
  ];
}

/** Preço, avaliação e compartilhamento de jogos escolhidos. O que não é jogo não vem. */
export async function fetchShopGames(storeUrl: string, appIds: number[]) {
  const items = await askStore(storeUrl, { ...byIds(appIds), data_request: SHOP_DATA });
  return new Map(items.flatMap(shopGameOf).map((game) => [game.appId, game]));
}

/** Ordem da busca da loja. O significado é observação nossa (RESEARCH.md). */
export const SORT = { wanted: 12, trending: 20 } as const;

export async function queryShop(
  queryUrl: string,
  options: { sort: number; start?: number; count: number; tags?: number[]; minDiscount?: number },
) {
  const { sort, start = 0, count, tags = [], minDiscount } = options;
  const items = await askStore(queryUrl, {
    query: {
      start,
      count,
      sort,
      filters: {
        released_only: true,
        type_filters: { include_games: true },
        ...(tags.length > 0 && { tagids_must_match: tags.map((tag) => ({ tagids: [tag] })) }),
        ...(minDiscount && { price_filters: { min_discount_percent: minDiscount } }),
      },
    },
    data_request: SHOP_DATA,
  });
  return items.flatMap(shopGameOf);
}

/** Jogos da loja pelo nome, na ordem da Steam. É a mesma busca da caixa de pesquisa da loja. */
export async function searchByName(searchUrl: string, name: string, count: number) {
  const items = await callStore<{ store_items?: StoreItem[] }>(searchUrl, {
    search_term: name,
    max_results: count,
    data_request: SHOP_DATA,
  });
  // Sem resultado, a Steam não manda a lista.
  return (items?.store_items ?? []).flatMap(shopGameOf);
}

/** Jogos com mais gente jogando no mundo, na ordem da Steam. */
export async function fetchMostPlayed(playedUrl: string, count: number) {
  const answer = await callStore<{ ranks?: { item?: StoreItem }[] }>(playedUrl, {
    data_request: SHOP_DATA,
  });
  if (!Array.isArray(answer?.ranks)) throw new Error("loja respondeu sem os mais jogados");
  return answer.ranks.flatMap(({ item }) => (item ? shopGameOf(item) : [])).slice(0, count);
}

/** Mais vendidos da semana no Brasil, na ordem da Steam. */
export async function fetchTopSellers(topUrl: string, count: number) {
  const answer = await callStore<{ ranks?: { item?: StoreItem }[] }>(topUrl, {
    country_code: CONTEXT.country_code,
    page_start: 0,
    page_count: count,
    data_request: SHOP_DATA,
  });
  if (!Array.isArray(answer?.ranks)) throw new Error("loja respondeu sem os mais vendidos");
  return answer.ranks.flatMap(({ item }) => (item ? shopGameOf(item) : []));
}
