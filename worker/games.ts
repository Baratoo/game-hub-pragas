import { type GameStatus, listKnownIds, listPlayed, saveUserGame, STATUSES } from "./db/games";
import type { User } from "./db/queries";
import { HttpError, json, now, readJson, strictObject } from "./http";
import { fetchDetails, fetchShowcase, type StoreGame, searchStore } from "./steam";

const RECENT = 12;
const FAVORED = 8;
const SEEDS = 3;
const PER_SEED = 10;
const POPULAR = 12;

/** Favorito e estado, escolhidos pela pessoa no site. */
export async function updateGame(request: Request, env: Env, user: User, appId: number) {
  const { favorite, status } = strictObject(await readJson(request, 200), ["favorite", "status"]);
  if (
    typeof favorite !== "boolean" ||
    (status !== null && !STATUSES.includes(status as GameStatus))
  ) {
    throw new HttpError(400, "invalid_fields");
  }
  const choice = { favorite, status: status as GameStatus | null };
  if (!(await saveUserGame(env.DB, user.id, appId, choice, now()))) {
    throw new HttpError(404, "not_found");
  }
  return new Response(null, { status: 204 });
}

/** Detalhes públicos de um jogo na loja, para a capa que se expande. */
export async function getShowcase(env: Env, appId: number) {
  const details = await fetchShowcase(env.STEAM_STORE_URL, env.STEAM_TAGS_URL, appId).catch(
    (error: unknown) => {
      console.warn("Loja da Steam indisponível", error instanceof Error ? error.message : "");
      throw new HttpError(502, "steam_unavailable");
    },
  );
  if (!details) throw new HttpError(404, "not_found");
  return json(details);
}

/**
 * Banners e sugestões da loja da Steam. As recomendações partem dos jogos em que a pessoa mais
 * gastou tempo há pouco: a loja devolve os mais procurados com os mesmos dois gêneros principais.
 * Só os números dos jogos saem daqui; nada identifica a pessoa.
 */
export async function getDiscover(env: Env, user: User) {
  const [played, known] = await Promise.all([
    listPlayed(env.DB, user.id, now()),
    listKnownIds(env.DB, user.id),
  ]);
  const recent = played.slice(0, RECENT);
  const favored = played
    .filter((game) => game.status !== "dropped")
    .sort((a, b) => b.weight - a.weight)
    .slice(0, FAVORED);
  const ids = [...new Set([...recent, ...favored].map((game) => game.appId))];

  try {
    const details = await fetchDetails(env.STEAM_STORE_URL, ids);
    const seeds = favored
      .flatMap(({ appId }) => details.get(appId) ?? [])
      .filter((game) => game.isGame && game.tags.length === 2)
      .slice(0, SEEDS);
    const [popular, ...similar] = await Promise.all([
      searchStore(env.STEAM_QUERY_URL, [], 40),
      ...seeds.map((seed) => searchStore(env.STEAM_QUERY_URL, seed.tags, 25)),
    ]);

    // Um jogo aparece uma vez só, e nunca se a pessoa já o conhece.
    const shown = new Set(known);
    const pick = (games: StoreGame[], limit: number) => {
      const fresh = games.filter((game) => !shown.has(game.appId)).slice(0, limit);
      for (const game of fresh) shown.add(game.appId);
      return fresh;
    };
    const recommended = seeds
      .map(({ appId, name }, index) => ({
        because: { appId, name },
        games: pick(similar[index] ?? [], PER_SEED),
      }))
      .filter((group) => group.games.length > 0);
    return json({
      banners: [...details.values()].flatMap(({ appId, bannerUrl }) =>
        bannerUrl ? [{ appId, imageUrl: bannerUrl }] : [],
      ),
      notGames: [...details.values()].filter((game) => !game.isGame).map((game) => game.appId),
      recommended,
      popular: pick(popular ?? [], POPULAR),
    });
  } catch (error) {
    console.warn("Loja da Steam indisponível", error instanceof Error ? error.message : "");
    throw new HttpError(502, "steam_unavailable");
  }
}
