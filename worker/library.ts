import { isAdmin } from "./auth";
import { isKnownGame } from "./db/games";
import * as db from "./db/library";
import type { User } from "./db/queries";
import { HttpError, json, now } from "./http";
import { refreshShop } from "./shop";
import { fetchDlcIds, fetchGames, fetchStorePage } from "./steam";
import * as steam from "./steam-web";

// Biblioteca completa: uma chamada traz todos os jogos. Conquistas só de quem tem tempo novo, em
// pequenos lotes. Dados da loja em lotes de 50, com cache. Uma falha nunca apaga o que já existe.

const HOUR = 60 * 60;
const DAY = 24 * HOUR;
/** Espera mínima entre as leituras pedidas pela página. */
const MANUAL_WAIT = 5 * 60;
const PERIODIC_WAIT = HOUR;
// O plano gratuito dá 10 ms de processamento por pedido. Biblioteca, conquistas e loja nunca vão
// juntas, e os lotes são pequenos: 50 jogos da loja de uma vez já mediram 12 ms.
const PROGRESS_PER_RUN = 8;
const GAMES_PER_CHECK = 25;
const ENDINGS_PER_RUN = 4;
const ENDINGS_AGE = 90 * DAY;
const ENDINGS_RETRY = DAY / 4;
const PAGE_AGE = 7 * DAY;
const DLCS_SHOWN = 40;

const reasonOf = (error: unknown): steam.SteamFailure =>
  error instanceof steam.SteamError ? error.reason : "unavailable";
const warn = (what: string, error: unknown) =>
  console.warn(what, error instanceof Error ? error.message : "");

// ---- Sincronização da pessoa

async function syncLibrary(env: Env, user: User) {
  try {
    const [owned, recent] = await Promise.all([
      steam.fetchOwnedGames(env, user.steamId),
      steam.fetchRecentGames(env, user.steamId).catch(() => null),
    ]);
    await db.saveLibrary(env.DB, user.id, owned, recent, now());
    return true;
  } catch (error) {
    if (!(error instanceof steam.SteamError)) throw error;
    warn("Biblioteca da Steam indisponível", error);
    await db.saveSyncFailure(env.DB, user.id, error.reason);
    return false;
  }
}

/** Consulta as conquistas de alguns jogos com tempo novo. Devolve quantos ficaram prontos. */
async function syncProgress(env: Env, user: User) {
  const time = now();
  const pending = await db.listPendingProgress(env.DB, user.id, time - DAY, PROGRESS_PER_RUN);
  if (pending.length === 0) return 0;
  const answers = await Promise.all(
    pending.map(async (game) => {
      try {
        const found = await steam.fetchPlayerAchievements(env, user.steamId, game.appId);
        return { ...game, found, reason: null };
      } catch (error) {
        return { ...game, found: null, reason: reasonOf(error) };
      }
    }),
  );
  // A Steam também diz "não é público" para um jogo só, como o emprestado. O perfil só está fechado
  // quando nenhum dos vários jogos da própria conta respondeu.
  const mine = answers.filter(({ owned }) => owned);
  const closed = mine.length > 1 && mine.every(({ reason }) => reason === "private");
  // Problema da conta ou da chave vale para todos os jogos: eles continuam na fila.
  const stopped = closed
    ? "private"
    : answers.find(({ reason }) => reason === "rejected" || reason === "limited")?.reason;
  const done = answers.filter(({ found, reason }) => found || (!stopped && reason));
  await db.saveProgress(env.DB, user.id, done, time);
  // Há jogos que a Steam nunca responde, e eles são tentados de novo todo dia: só avisa quando vários
  // jogos novos falham juntos.
  const fresh = done.filter(({ retry }) => !retry);
  const failed = fresh.length > 1 && fresh.every(({ reason }) => reason === "unavailable");
  await db.saveAchievementsState(env.DB, user.id, stopped ?? (failed ? "unavailable" : "ok"));
  return done.length;
}

export async function readSyncStatus(env: Env, user: User) {
  const configured = steam.isConfigured(env);
  return { configured, ...(await db.readSync(env.DB, user.id, now() - DAY, now() - ENDINGS_AGE)) };
}

/** Pedida pela página ao abrir, no máximo uma vez a cada cinco minutos. */
export async function requestSync(env: Env, user: User) {
  if (!steam.isConfigured(env)) throw new HttpError(503, "not_configured");
  if (!(await db.claimSync(env.DB, user.id, now(), MANUAL_WAIT))) {
    throw new HttpError(429, "too_soon");
  }
  await syncLibrary(env, user);
  return json(await readSyncStatus(env, user));
}

/** Mais alguns jogos da fila de conquistas ou de finais. A página repete enquanto a fila diminui. */
export async function requestProgress(env: Env, user: User) {
  if (!steam.isConfigured(env)) throw new HttpError(503, "not_configured");
  const done = await syncProgress(env, user);
  // Uma coisa por pedido, para caber no plano gratuito: sem conquistas a ler, adianta os finais.
  if (done === 0) await findEndings(env, user);
  return json(await readSyncStatus(env, user));
}

/**
 * Uma passagem da tarefa periódica faz um só tipo de trabalho: jogos sem dados da loja, a biblioteca
 * de uma pessoa, algumas conquistas, o fim da campanha de alguns jogos ou, sem nada disso na fila, um
 * pedaço das listas da aba Loja.
 */
export async function syncPeriodically(env: Env) {
  if (await completeGames(env)) return;
  if (steam.isConfigured(env) && (await syncSomeone(env))) return;
  if (await findEndings(env)) return;
  await refreshShop(env);
}

/** Biblioteca de uma pessoa ou algumas conquistas. Devolve se havia o que fazer. */
async function syncSomeone(env: Env) {
  const time = now();
  const people = (await db.listDueUsers(env.DB, time - PERIODIC_WAIT)).filter(
    (user) => user.invited || isAdmin(env, user.steamId),
  );
  const due = people.find((user) => user.due);
  if (due && (await db.claimSync(env.DB, due.id, time, PERIODIC_WAIT))) {
    await syncLibrary(env, due);
    return true;
  }
  for (const user of people) {
    // Conta fechada ou chave recusada: só tenta de novo junto da biblioteca.
    if (user.libraryState !== "ok" || user.achievementsState === "rejected") continue;
    if ((await syncProgress(env, user)) > 0) return true;
  }
  return false;
}

/**
 * Descobre quais conquistas encerram a campanha de alguns jogos, de todos ou só de uma pessoa. Devolve
 * se havia o que fazer.
 */
async function findEndings(env: Env, user?: User) {
  const time = now();
  const before = time - ENDINGS_AGE;
  const pending = await db.gamesWithoutEndings(env.DB, before, ENDINGS_PER_RUN, user?.id);
  if (pending.length === 0) return false;
  const results = await Promise.all(
    pending.map(async (appId) => {
      const endings = await steam.fetchEndings(env, appId).catch((error: unknown) => {
        warn("Fim da campanha indisponível", error);
        return null;
      });
      // Um jogo com falha volta à fila em algumas horas, sem travar os outros.
      return { appId, endings, checkedAt: endings ? time : time - ENDINGS_AGE + ENDINGS_RETRY };
    }),
  );
  await db.saveEndings(env.DB, results);
  return true;
}

// ---- Dados públicos da loja

/** Completa nome, capa e marcadores de alguns jogos, com uma só consulta. Devolve se completou. */
export async function completeGames(env: Env) {
  const time = now();
  const pending = await db.gamesToCheck(env.DB, time, GAMES_PER_CHECK);
  if (pending.length === 0) return false;
  try {
    await db.saveCatalog(env.DB, pending, await fetchGames(env.STEAM_STORE_URL, pending), time);
    return true;
  } catch (error) {
    warn("Loja da Steam indisponível", error);
    return false;
  }
}

async function getLabels(env: Env) {
  const saved = await db.readLabels(env.DB);
  if (saved && saved.checkedAt > now() - 30 * DAY) return saved.labels;
  try {
    const labels = await steam.fetchLabels(env);
    await db.saveLabels(env.DB, labels, now());
    return labels;
  } catch (error) {
    warn("Nomes dos marcadores indisponíveis", error);
    return saved?.labels ?? null;
  }
}

type Dlc = { appId: number; name: string; imageUrl: string | null };
type StorePage = NonNullable<Awaited<ReturnType<typeof fetchStorePage>>>["about"] & {
  tags: string[];
  /** Um jogador, cooperativo, on-line... */
  modes: string[];
  features: string[];
  /** null quando a loja não respondeu. */
  dlcs: { total: number; items: Dlc[] } | null;
};

async function fetchDlcs(env: Env, appId: number): Promise<StorePage["dlcs"]> {
  try {
    const ids = await fetchDlcIds(env.STEAM_APP_URL, appId);
    const shown = ids.slice(0, DLCS_SHOWN);
    const found = shown.length > 0 ? await fetchGames(env.STEAM_STORE_URL, shown) : null;
    return {
      total: ids.length,
      items: shown.flatMap((id) => {
        const dlc = found?.get(id);
        return dlc ? [{ appId: id, name: dlc.name, imageUrl: dlc.imageUrl }] : [];
      }),
    };
  } catch (error) {
    warn("DLCs indisponíveis", error);
    return null;
  }
}

async function requireKnownGame(env: Env, user: User, appId: number) {
  if (!(await isKnownGame(env.DB, user, appId))) throw new HttpError(404, "not_found");
}

/** O que a loja diz do jogo. Busca só quando alguém abre a página e guarda por uma semana. */
export async function getGamePage(env: Env, user: User, appId: number) {
  await requireKnownGame(env, user, appId);
  const saved = await db.readPage(env.DB, appId);
  const old = saved?.page ? (JSON.parse(saved.page) as StorePage) : null;
  const time = now();
  if (saved?.checkedAt && saved.checkedAt > time - PAGE_AGE) {
    return json({ page: old, checkedAt: saved.checkedAt, stale: false });
  }
  try {
    const [found, dlcs, labels] = await Promise.all([
      fetchStorePage(env.STEAM_STORE_URL, appId),
      fetchDlcs(env, appId),
      getLabels(env),
    ]);
    await db.saveCatalog(env.DB, [appId], new Map(found ? [[appId, found.game]] : []), time);
    if (!found) {
      if (old) return json({ page: old, checkedAt: saved?.checkedAt ?? null, stale: true });
      await db.savePage(env.DB, appId, "null", time);
      return json({ page: null, checkedAt: time, stale: false });
    }
    const named = (pairs: readonly (readonly [number, string])[] | undefined, ids: number[]) => {
      const names = new Map(pairs);
      return ids.flatMap((id) => names.get(id) ?? []);
    };
    const page: StorePage = {
      ...found.about,
      tags: named(labels?.tags, found.game.tags),
      modes: [...new Set(named(labels?.categories, found.modeIds))],
      features: [...new Set(named(labels?.categories, found.featureIds))],
      dlcs: dlcs ?? old?.dlcs ?? null,
    };
    // Faltou uma parte: volta a tentar em uma hora, e não em uma semana.
    const checkedAt = dlcs && labels ? time : time - PAGE_AGE + HOUR;
    await db.savePage(env.DB, appId, JSON.stringify(page), checkedAt);
    return json({ page, checkedAt: time, stale: false });
  } catch (error) {
    warn("Loja da Steam indisponível", error);
    if (!old) throw new HttpError(502, "steam_unavailable");
    return json({ page: old, checkedAt: saved?.checkedAt ?? null, stale: true });
  }
}

/** Conquistas do jogo e da pessoa. Só consulta a Steam quando falta algo ou há tempo novo. */
export async function getGameAchievements(env: Env, user: User, appId: number) {
  await requireKnownGame(env, user, appId);
  const time = now();
  const saved = await db.readAchievements(env.DB, user.id, appId);
  if (!saved) throw new HttpError(404, "not_found");
  let list = saved.list ? (JSON.parse(saved.list) as steam.AchievementRow[]) : null;
  let player =
    saved.items === null
      ? null
      : {
          total: saved.total ?? 0,
          unlocked: JSON.parse(saved.items) as steam.PlayerAchievements["unlocked"],
        };
  // Depois de uma falha, a data guardada é a da tentativa, e não a da leitura mostrada.
  let playerCheckedAt = player && saved.minutesSeen !== null ? saved.checkedAt : null;
  let stats = saved.stats ? (JSON.parse(saved.stats) as [string, number][]) : null;
  let problem: steam.SteamFailure | "not_owned" | null = null;

  const loadList = async () => {
    if (list && (saved.listCheckedAt ?? 0) > time - 7 * DAY) return;
    try {
      list = await steam.fetchGameAchievements(env, appId);
      await db.saveAchievementList(env.DB, appId, list, time);
    } catch (error) {
      if (!list) throw error;
    }
  };
  const loadPlayer = async () => {
    // Nunca jogado: não há o que perguntar, e a tela mostra só a lista.
    if (!saved.minutes) return;
    try {
      const fresh =
        player && saved.minutesSeen === saved.minutes && (saved.checkedAt ?? 0) > time - DAY;
      if (!fresh) {
        player = await steam.fetchPlayerAchievements(env, user.steamId, appId);
        playerCheckedAt = time;
        const result = { appId, minutes: saved.minutes, found: player };
        await db.saveProgress(env.DB, user.id, [result], time);
      }
      // A tarefa periódica lê só as conquistas: as estatísticas vêm quando alguém abre a página.
      if (!fresh || (saved.statsCheckedAt ?? 0) < (saved.checkedAt ?? 0)) {
        stats = await steam.fetchPlayerStats(env, user.steamId, appId);
        await db.saveStats(env.DB, user.id, appId, stats, time);
      }
    } catch (error) {
      problem = reasonOf(error);
      // Jogo emprestado: abrir o perfil não resolve.
      if (problem === "private" && !saved.owned) problem = "not_owned";
    }
  };
  const [listed] = await Promise.allSettled([loadList(), loadPlayer()]);
  if (listed.status === "rejected") {
    warn("Conquistas indisponíveis", listed.reason);
    if (!player) throw new HttpError(502, "steam_unavailable");
  }
  const endings = JSON.parse(saved.endings ?? "[]") as string[];
  return json({ list, player, playerCheckedAt, stats, endings, problem });
}
