import { endsCampaign } from "./endings";

// API oficial da Steam. A chave vai só no cabeçalho, nunca no endereço, que pode parar em registros.
// Regras e limites: docs/RESEARCH.md.

export type SteamFailure =
  "not_configured" | "rejected" | "private" | "limited" | "no_stats" | "unavailable";

export class SteamError extends Error {
  constructor(readonly reason: SteamFailure) {
    super(`Steam: ${reason}`);
  }
}

/** Opcional de propósito: sem ela, o resto do site continua funcionando. */
const keyOf = (env: Env) => (env as { STEAM_API_KEY?: string }).STEAM_API_KEY?.trim() || null;
export const isConfigured = (env: Env) => keyOf(env) !== null;

type Params = Record<string, string | number>;

async function ask(env: Env, path: string, params: Params, needsKey: boolean): Promise<unknown> {
  const url = new URL(path, env.STEAM_API_URL);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
  const headers: Record<string, string> = {};
  if (needsKey) {
    const key = keyOf(env);
    if (!key) throw new SteamError("not_configured");
    headers["x-webapi-key"] = key;
  }
  // Sem seguir redirecionamento: a chave nunca vai para outro endereço.
  const response = await fetch(url, {
    headers,
    redirect: "manual",
    signal: AbortSignal.timeout(8_000),
  }).catch(() => null);
  if (!response) throw new SteamError("unavailable");
  const text = await response.text().catch(() => "");
  if (!response.ok) {
    if (response.status === 429) throw new SteamError("limited");
    // O mesmo 403 serve para perfil fechado e para chave recusada: o texto separa os dois.
    if (/not public/i.test(text)) throw new SteamError("private");
    if (/no stats/i.test(text)) throw new SteamError("no_stats");
    if (needsKey && (response.status === 401 || response.status === 403)) {
      throw new SteamError("rejected");
    }
    throw new SteamError("unavailable");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new SteamError("unavailable");
  }
}

const count = (value: unknown) =>
  Number.isSafeInteger(value) && (value as number) >= 0 ? (value as number) : null;
const text = (value: unknown, max: number) =>
  typeof value === "string" && value.length > 0 ? value.slice(0, max) : null;
const list = <T>(value: unknown) => (Array.isArray(value) ? (value as Partial<T>[]) : []);

export type OwnedGame = {
  appId: number;
  name: string | null;
  minutes: number | null;
  recentMinutes: number | null;
  lastPlayedAt: number | null;
};

type ApiGame = {
  appid: unknown;
  name: unknown;
  playtime_forever: unknown;
  playtime_2weeks: unknown;
  rtime_last_played: unknown;
};

function readGames(games: unknown): OwnedGame[] {
  return list<ApiGame>(games).flatMap((game) => {
    const appId = count(game.appid);
    if (!appId || appId > 0x7fffffff) return [];
    return [
      {
        appId,
        name: text(game.name, 200),
        minutes: count(game.playtime_forever),
        recentMinutes: count(game.playtime_2weeks),
        // Zero significa "sem data", não 1970.
        lastPlayedAt: count(game.rtime_last_played) || null,
      },
    ];
  });
}

/** Todos os jogos da conta, inclusive os nunca abertos e os gratuitos já jogados. */
export async function fetchOwnedGames(env: Env, steamId: string): Promise<OwnedGame[]> {
  const body = (await ask(
    env,
    "IPlayerService/GetOwnedGames/v1/",
    {
      steamid: steamId,
      include_appinfo: "true",
      include_played_free_games: "true",
      skip_unvetted_apps: "false",
      language: "brazilian",
    },
    true,
  )) as { response?: { game_count?: unknown; games?: unknown } } | null;
  const response = body?.response;
  // Com os detalhes fechados, a Steam responde vazio e sem erro: não é uma biblioteca vazia.
  if (!Array.isArray(response?.games) && response?.game_count !== 0) {
    throw new SteamError("private");
  }
  const games = readGames(response.games);
  // Quem esconde só o tempo de jogo aparece com tudo zerado: isso é desconhecido, não zero.
  const hidden = games.length > 0 && games.every((game) => !game.minutes && !game.lastPlayedAt);
  return hidden ? games.map((game) => ({ ...game, minutes: null })) : games;
}

/** Jogados nas últimas duas semanas. Pode trazer jogo que não está na conta, como os da família. */
export async function fetchRecentGames(env: Env, steamId: string): Promise<OwnedGame[]> {
  const params = { steamid: steamId, count: 0 };
  const body = (await ask(env, "IPlayerService/GetRecentlyPlayedGames/v1/", params, true)) as {
    response?: { games?: unknown };
  } | null;
  return readGames(body?.response?.games);
}

export type PlayerAchievements = { total: number; unlocked: [name: string, at: number | null][] };

export async function fetchPlayerAchievements(
  env: Env,
  steamId: string,
  appId: number,
): Promise<PlayerAchievements> {
  try {
    const body = (await ask(
      env,
      "ISteamUserStats/GetPlayerAchievements/v1/",
      { steamid: steamId, appid: appId },
      true,
    )) as { playerstats?: { success?: unknown; achievements?: unknown } } | null;
    if (body?.playerstats?.success !== true) throw new SteamError("unavailable");
    const all = list<{ apiname: unknown; achieved: unknown; unlocktime: unknown }>(
      body.playerstats.achievements,
    );
    return {
      total: all.length,
      unlocked: all.flatMap((item) =>
        item.achieved === 1 && typeof item.apiname === "string"
          ? [
              [item.apiname.slice(0, 200), count(item.unlocktime) || null] as [
                string,
                number | null,
              ],
            ]
          : [],
      ),
    };
  } catch (error) {
    if (error instanceof SteamError && error.reason === "no_stats") {
      return { total: 0, unlocked: [] };
    }
    throw error;
  }
}

/** Estatísticas publicadas pelo jogo. Só as que o jogo nomeia: as outras são códigos internos. */
export async function fetchPlayerStats(
  env: Env,
  steamId: string,
  appId: number,
): Promise<[name: string, value: number][]> {
  try {
    const [schema, player] = (await Promise.all([
      ask(env, "ISteamUserStats/GetSchemaForGame/v2/", { appid: appId, l: "brazilian" }, true),
      ask(env, "ISteamUserStats/GetUserStatsForGame/v2/", { steamid: steamId, appid: appId }, true),
    ])) as [
      { game?: { availableGameStats?: { stats?: unknown } } } | null,
      { playerstats?: { stats?: unknown } } | null,
    ];
    const values = new Map(
      list<{ name: unknown; value: unknown }>(player?.playerstats?.stats).map((item) => [
        item.name,
        item.value,
      ]),
    );
    const named = list<{ name: unknown; displayName: unknown }>(
      schema?.game?.availableGameStats?.stats,
    );
    return named
      .flatMap(({ name, displayName }) => {
        const label = text(displayName, 120)?.trim();
        const value = values.get(name);
        if (!label || label === name || typeof value !== "number") return [];
        return [[label, value] as [string, number]];
      })
      .slice(0, 60);
  } catch (error) {
    if (error instanceof SteamError && error.reason === "no_stats") return [];
    throw error;
  }
}

export type AchievementRow = [
  id: string,
  name: string,
  description: string | null,
  icon: string | null,
  iconGray: string | null,
  hidden: 0 | 1,
  percent: number | null,
];

const ICON = /^[0-9a-f]{40}\.jpg$/;

/** Conquistas do jogo com nome em português e raridade. Público, sem chave. */
export async function fetchGameAchievements(env: Env, appId: number): Promise<AchievementRow[]> {
  const body = (await ask(
    env,
    "IPlayerService/GetGameAchievements/v1/",
    { appid: appId, language: "brazilian" },
    false,
  )) as { response?: { achievements?: unknown } } | null;
  if (!body?.response) throw new SteamError("unavailable");
  const icon = (value: unknown) => (typeof value === "string" && ICON.test(value) ? value : null);
  return list<Record<string, unknown>>(body.response.achievements).flatMap((item) => {
    const id = text(item.internal_name, 200);
    if (!id) return [];
    const percent = Number.parseFloat(String(item.player_percent_unlocked));
    const row: AchievementRow = [
      id,
      text(item.localized_name, 200) ?? id,
      text(item.localized_desc, 500),
      icon(item.icon),
      icon(item.icon_gray),
      item.hidden === true ? 1 : 0,
      Number.isFinite(percent) ? percent : null,
    ];
    return [row];
  });
}

/** Nomes internos das conquistas que só saem para quem termina a campanha. Público, sem chave. */
export async function fetchEndings(env: Env, appId: number): Promise<string[]> {
  // Em inglês: é o texto do próprio estúdio, e as traduções variam demais para uma regra só.
  const body = (await ask(
    env,
    "IPlayerService/GetGameAchievements/v1/",
    { appid: appId, language: "english" },
    false,
  )) as { response?: { achievements?: unknown } } | null;
  if (!body?.response) throw new SteamError("unavailable");
  return list<Record<string, unknown>>(body.response.achievements).flatMap((item) => {
    const id = text(item.internal_name, 200);
    return id && endsCampaign(appId, id, text(item.localized_desc, 500) ?? "") ? [id] : [];
  });
}

/** Nomes em português dos marcadores e das categorias da loja. Público, sem chave. */
export async function fetchLabels(env: Env) {
  const params = { language: "brazilian" };
  const [tags, categories] = (await Promise.all([
    ask(env, "IStoreService/GetTagList/v1/", params, false),
    ask(env, "IStoreBrowseService/GetStoreCategories/v1/", params, false),
  ])) as [{ response?: { tags?: unknown } } | null, { response?: { categories?: unknown } } | null];
  const pairs = (items: [unknown, unknown][]) =>
    items.flatMap(([id, name]) => {
      const label = text(name, 100)?.trim();
      // "#category_..." é texto que a própria Steam ainda não traduziu.
      return count(id) && label && !label.startsWith("#") ? [[id as number, label] as const] : [];
    });
  return {
    tags: pairs(
      list<{ tagid: unknown; name: unknown }>(tags?.response?.tags).map((t) => [t.tagid, t.name]),
    ),
    categories: pairs(
      list<{ categoryid: unknown; display_name: unknown }>(categories?.response?.categories).map(
        (c) => [c.categoryid, c.display_name],
      ),
    ),
  };
}

/** Nome e avatar públicos, de até 100 contas por vez. */
export async function fetchProfiles(env: Env, steamIds: string[]) {
  const body = (await ask(
    env,
    "ISteamUser/GetPlayerSummaries/v2/",
    { steamids: steamIds.join(",") },
    true,
  )) as { response?: { players?: unknown } } | null;
  return list<{ steamid: unknown; personaname: unknown; avatarmedium: unknown }>(
    body?.response?.players,
  ).flatMap((player) => {
    const steamId = text(player.steamid, 17);
    const name = text(player.personaname, 100);
    const avatar = text(player.avatarmedium, 300);
    if (!steamId || !name || !steamIds.includes(steamId)) return [];
    const isSafe = avatar && /^https:\/\/[a-z.]+\.steamstatic\.com\//.test(avatar);
    return [{ steamId, name, avatarUrl: isSafe ? avatar : null }];
  });
}

/** Uma lista maior que isto é cortada, da última prioridade para a primeira. */
export const MAX_WISHES = 500;

/**
 * Jogos da lista de desejos, na ordem da pessoa, com a data em que ela pôs cada um. Público e sem
 * chave: só vem o que ela deixa aberto na Steam. Vazia e fechada chegam iguais.
 */
export async function fetchWishes(env: Env, steamId: string) {
  const params = { steamid: steamId };
  const body = (await ask(env, "IWishlistService/GetWishlist/v1/", params, false)) as {
    response?: { items?: unknown };
  } | null;
  if (!body?.response) throw new SteamError("unavailable");
  // Zero é "sem prioridade": fica depois das escolhidas, do mais novo ao mais antigo.
  const rank = (value: unknown) => count(value) || Number.MAX_SAFE_INTEGER;
  return list<{ appid: unknown; priority: unknown; date_added: unknown }>(body.response.items)
    .sort(
      (a, b) =>
        rank(a.priority) - rank(b.priority) ||
        (count(b.date_added) ?? 0) - (count(a.date_added) ?? 0),
    )
    .flatMap(({ appid, date_added }) => {
      const appId = count(appid);
      return appId ? [{ appId, addedAt: count(date_added) || null }] : [];
    })
    .slice(0, MAX_WISHES);
}

export const fetchWishlist = async (env: Env, steamId: string) =>
  (await fetchWishes(env, steamId)).map(({ appId }) => appId);

export type NewsItem = [title: string, url: string, at: number, patch: 0 | 1];

const NEWS_HOSTS = ["steamstore-a.akamaihd.net", "store.steampowered.com", "steamcommunity.com"];
const newsUrl = (value: unknown) => {
  const url = typeof value === "string" ? URL.parse(value) : null;
  return url?.protocol === "https:" && NEWS_HOSTS.includes(url.hostname) ? url.toString() : null;
};

/** Nem todo estúdio marca suas atualizações. */
const isPatch = (tags: unknown) => Array.isArray(tags) && tags.includes("patchnotes");
/** Pedido de voto no prêmio anual da Steam: não diz nada do jogo. */
const isCampaign = (tags: unknown) =>
  Array.isArray(tags) && tags.some((tag) => String(tag).startsWith("steam_award"));

/** Últimos anúncios do próprio estúdio. Público, sem chave. Notícias de outros sites não entram. */
export async function fetchNews(env: Env, appId: number): Promise<NewsItem[]> {
  const params = {
    appid: appId,
    count: 5,
    // Só o título interessa.
    maxlength: 1,
    feeds: "steam_community_announcements",
  };
  const body = (await ask(env, "ISteamNews/GetNewsForApp/v2/", params, false)) as {
    appnews?: { newsitems?: unknown };
  } | null;
  if (!body?.appnews) throw new SteamError("unavailable");
  return list<{ title: unknown; url: unknown; date: unknown; tags: unknown }>(
    body.appnews.newsitems,
  ).flatMap((item): NewsItem[] => {
    const title = text(item.title, 200)?.trim();
    const url = newsUrl(item.url);
    const at = count(item.date);
    if (!title || !url || !at || isCampaign(item.tags)) return [];
    return [[title, url, at, isPatch(item.tags) ? 1 : 0]];
  });
}
