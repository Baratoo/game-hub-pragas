import { gameTitle } from "@/components/game-link";
import { isShared, type SharedGame } from "@/features/family/family";
import type { PlaySession } from "@/lib/api";

import { lastPlayedAt, type Situation, situationOf, statusOf, steamMinutes } from "./library";
import type { GameStatus, LocalEvent, LocalGame } from "./types";

export type Game = LocalGame & {
  /** Total da Steam, da conta ou do computador. null quando ela não informa. */
  steamSeconds: number | null;
  /** Soma das sessões. Já faz parte do total da Steam: nunca somar os dois. */
  sessionSeconds: number;
  sessions: number;
  lastPlayedAt: number | null;
  /** Falso quando o jogo só aparece em instalações antigas: o servidor não guarda estado dele. */
  canChoose: boolean;
  /** O que a Família Steam diz do jogo. null quando ele não está nela. */
  shared: SharedGame | null;
  /** Tem página, mas fica fora da Biblioteca: retirado pela pessoa ou bloqueado para ela. */
  hidden: boolean;
};

/** Jogo sobre o qual ainda não se sabe nada. */
const EMPTY: Omit<Game, "appId" | "name" | "imageUrl"> = {
  capsuleUrl: null,
  owned: null,
  addedAt: null,
  program: false,
  tags: [],
  achievements: null,
  steamApi: null,
  steamLocal: null,
  collector: null,
  family: null,
  installed: [],
  workshop: null,
  favorite: false,
  status: null,
  steamSeconds: null,
  sessionSeconds: 0,
  sessions: 0,
  lastPlayedAt: null,
  canChoose: false,
  shared: null,
  hidden: false,
};

const latest = (...times: (number | null | undefined)[]) =>
  Math.max(...times.map((time) => time ?? 0)) || null;

/** Junta a biblioteca com os jogos da família e os que só aparecem em sessões ou instalações. */
export function buildCatalog(
  local: LocalGame[],
  sessions: PlaySession[],
  events: LocalEvent[] = [],
  shared: SharedGame[] = [],
): Game[] {
  const games = new Map<number, Game>();
  for (const game of local) {
    const minutes = steamMinutes(game);
    games.set(game.appId, {
      ...game,
      steamSeconds: minutes === null ? null : minutes * 60,
      sessionSeconds: 0,
      sessions: 0,
      lastPlayedAt: lastPlayedAt(game) || null,
      canChoose: true,
      shared: null,
      hidden: false,
    });
  }
  for (const game of shared) {
    // O tempo é o mesmo número da Steam, visto de outro lugar: vale o maior, nunca a soma.
    const seconds = game.minutes === null ? null : game.minutes * 60;
    const known = games.get(game.appId);
    if (known) {
      known.shared = game;
      // A lista oficial deixa de fora alguns jogos da própria pessoa.
      if (game.mine) known.owned = true;
      if (seconds !== null) known.steamSeconds = Math.max(known.steamSeconds ?? 0, seconds);
      known.lastPlayedAt = latest(known.lastPlayedAt, game.lastPlayedAt);
      continue;
    }
    games.set(game.appId, {
      ...EMPTY,
      appId: game.appId,
      name: game.name,
      imageUrl: game.imageUrl,
      capsuleUrl: game.capsuleUrl,
      tags: game.tags,
      favorite: game.favorite,
      status: game.status,
      program: game.kind === 6,
      owned: game.mine,
      steamSeconds: seconds,
      lastPlayedAt: game.lastPlayedAt,
      canChoose: true,
      shared: game,
      hidden: game.removed || (!isShared(game) && !game.mine),
    });
  }
  const find = ({ appId, name, imageUrl }: PlaySession | LocalEvent) => {
    const known = games.get(appId);
    if (known) return known;
    const game: Game = { ...EMPTY, appId, name, imageUrl };
    games.set(appId, game);
    return game;
  };
  events.forEach(find);
  for (const session of sessions) {
    const game = find(session);
    game.sessionSeconds += session.endedAt - session.startedAt;
    game.sessions += 1;
    game.lastPlayedAt = latest(game.lastPlayedAt, session.endedAt);
    // Sem resumo do servidor, o tempo do cartão vem das próprias sessões.
    if (!game.canChoose) {
      const { sessions: count, sessionSeconds: seconds } = game;
      game.collector = { sessions: count, seconds, lastPlayedAt: game.lastPlayedAt! };
    }
  }
  return [...games.values()];
}

export const STATUS_LABEL: Record<GameStatus, string> = {
  want: "Quero jogar",
  playing: "Em andamento",
  finished: "Finalizado",
  paused: "Pausado",
  dropped: "Abandonado",
};

const SITUATION_LABEL: Record<Situation, string> = {
  finished: "Zerado",
  playing: "Falta terminar",
  unconfirmed: "Sem confirmação",
};

/** Tempo que vale para mostrar e comparar: o maior entre a Steam e as sessões. */
export const knownSeconds = (game: Game) => Math.max(game.steamSeconds ?? 0, game.sessionSeconds);

export const isPlayed = (game: Game) => knownSeconds(game) > 0 || game.lastPlayedAt !== null;
/** Só afirma "nunca jogado" quando a Steam informou zero. Sem informação, não dá para dizer. */
export const isNeverPlayed = (game: Game) => game.steamSeconds === 0 && !isPlayed(game);

/** Dá para jogar com a cópia de outra pessoa da família. */
export const isBorrowable = (game: Game) =>
  game.owned !== true && game.shared !== null && isShared(game.shared);

/**
 * Está na família, mas a Steam não empresta e a pessoa não tem. Só aparece em "Não compartilhados":
 * misturado aos outros, pareceria um jogo que dá para abrir.
 */
export const isLocked = (game: Game) =>
  game.hidden && game.shared !== null && !game.shared.removed && !isShared(game.shared);

/** De 0 a 1. null quando o jogo não tem conquistas ou ainda não se sabe. */
export const progressOf = ({ achievements }: Game) =>
  achievements && achievements.total > 0 ? achievements.unlocked / achievements.total : null;

/** Marcadores da loja usados como gênero, com o nome que a Steam dá em português. */
export const GENRES: Record<number, string> = {
  19: "Ação",
  21: "Aventura",
  176981: "Battle Royale",
  597: "Casual",
  1643: "Construção",
  1685: "Cooperativo",
  699: "Corrida",
  701: "Esportes",
  9: "Estratégia",
  1687: "Furtivo",
  492: "Indie",
  1743: "Luta",
  1718: "MOBA",
  1695: "Mundo Aberto",
  128: "Multijogador Massivo",
  1625: "Plataforma",
  1664: "Quebra-Cabeça",
  1716: "Roguelike",
  122: "RPG",
  599: "Simulação",
  1662: "Sobrevivência",
  29482: "Soulslike",
  1667: "Terror",
  1774: "Tiro",
};

type Test = (game: Game) => boolean;
type Option = { label: string; test: Test };

/** Tempo desconhecido não entra em faixa nenhuma: não é zero. */
const isTimeKnown = (game: Game) => game.steamSeconds !== null || game.sessionSeconds > 0;
const between =
  (from: number, to = Infinity): Test =>
  (game) => {
    const hours = knownSeconds(game) / 3600;
    return isTimeKnown(game) && hours >= from && hours < to;
  };
const inProgress =
  (test: (value: number) => boolean): Test =>
  (game) => {
    const value = progressOf(game);
    return value !== null && test(value);
  };
const mapValues = <T, R>(items: Record<string, T>, change: (value: T, key: string) => R) =>
  Object.fromEntries(Object.entries(items).map(([key, value]) => [key, change(value, key)]));

/**
 * Categorias do painel de filtros. Dentro de uma categoria basta atender a uma das opções marcadas;
 * com "every", a todas. Entre categorias, o jogo precisa atender a cada uma.
 */
export const GROUPS = {
  genre: {
    title: "Gêneros",
    param: "genero",
    every: false,
    options: mapValues<string, Option>(GENRES, (label, tag) => ({
      label,
      test: (game) => game.tags.includes(Number(tag)),
    })),
  },
  status: {
    title: "Estado do jogo",
    param: "estado",
    every: false,
    options: {
      nunca: { label: "Não iniciado", test: isNeverPlayed },
      jogados: { label: "Já jogado", test: isPlayed },
      ...mapValues<string, Option>(STATUS_LABEL, (label, status) => ({
        label,
        test: (game) => statusOf(game) === status,
      })),
      nenhum: { label: "Sem estado", test: (game) => !statusOf(game) },
    },
  },
  campaign: {
    title: "Campanha",
    param: "campanha",
    every: false,
    options: mapValues<string, Option>(SITUATION_LABEL, (label, situation) => ({
      label,
      test: (game) => situationOf(game) === situation,
    })),
  },
  hours: {
    title: "Tempo de jogo",
    param: "horas",
    every: false,
    options: {
      ate10: { label: "Menos de 10 h", test: between(0, 10) },
      ate50: { label: "De 10 a 50 h", test: between(10, 50) },
      ate100: { label: "De 50 a 100 h", test: between(50, 100) },
      mais100: { label: "100 h ou mais", test: between(100) },
    },
  },
  progress: {
    title: "Conquistas",
    param: "conquistas",
    every: false,
    options: {
      completas: { label: "100% de conquistas", test: inProgress((value) => value === 1) },
      metade: {
        label: "Metade ou mais",
        test: inProgress((value) => value >= 0.5 && value < 1),
      },
      comecadas: {
        label: "Menos da metade",
        test: inProgress((value) => value > 0 && value < 0.5),
      },
      zeradas: { label: "Nenhuma ainda", test: inProgress((value) => value === 0) },
      sem: { label: "Sem conquistas", test: (game) => game.achievements?.total === 0 },
    },
  },
  only: {
    title: "Mostrar só",
    param: "filtro",
    every: true,
    options: {
      instalados: { label: "Instalados", test: (game) => game.installed.length > 0 },
      favoritos: { label: "Favoritos", test: (game) => game.favorite },
    },
  },
  origin: {
    title: "Origem",
    param: "origem",
    every: false,
    options: {
      conta: {
        label: "Na minha conta",
        test: (game) => !game.program && game.owned === true,
      },
      familia: {
        label: "Da família",
        test: (game) => !game.program && (isBorrowable(game) || !!game.family),
      },
      fora: {
        label: "Fora da conta e da família",
        test: (game) => !game.program && game.owned === false && !isBorrowable(game),
      },
      programas: { label: "Programas", test: (game) => game.program },
    },
  },
  family: {
    title: "Família Steam",
    param: "familia",
    every: false,
    options: {
      compartilhados: {
        label: "Compartilhados",
        test: (game) => !game.program && game.shared !== null && isShared(game.shared),
      },
      repetidos: {
        label: "Mais de uma cópia",
        test: (game) =>
          !game.program &&
          game.shared !== null &&
          isShared(game.shared) &&
          game.shared.owners.length > 1,
      },
      bloqueados: {
        label: "Não compartilhados",
        test: (game) => !game.program && game.shared !== null && !isShared(game.shared),
      },
    },
  },
} satisfies Record<
  string,
  { title: string; param: string; every: boolean; options: Record<string, Option> }
>;
export type GroupKey = keyof typeof GROUPS;
export const GROUP_KEYS = Object.keys(GROUPS) as GroupKey[];
export const optionsOf = (group: GroupKey): Record<string, Option> => GROUPS[group].options;

export const ORDERS = {
  recentes: "Jogados por último",
  nome: "Nome",
  horas: "Mais jogados",
  menos: "Menos jogados",
  adicionados: "Adicionados recentemente",
  quinzena: "Mais horas em 2 semanas",
  conquistas: "Mais conquistas",
  copias: "Mais cópias na família",
} as const;
export type Order = keyof typeof ORDERS;

/**
 * Em cada categoria, as opções marcadas. Lista vazia não filtra. "owner" é o número Steam de quem tem
 * a cópia, ou vazio.
 */
export type View = { search: string; order: Order; owner: string } & Record<GroupKey, string[]>;
export const INITIAL_VIEW: View = {
  search: "",
  owner: "",
  order: "recentes",
  genre: [],
  status: [],
  campaign: [],
  hours: [],
  progress: [],
  only: [],
  origin: [],
  family: [],
};

/** Escolhas de links antigos que mudaram de nome ou de categoria. */
const OLD_HOURS: Record<string, string[]> = { ate2: ["ate10"], mais50: ["ate100", "mais100"] };
const OLD_FILTERS: Record<string, GroupKey> = {
  jogados: "status",
  nunca: "status",
  familia: "origin",
};

/** Lê as escolhas do endereço. Valor desconhecido é ignorado. */
export function readView(params: URLSearchParams): View {
  const valuesOf = (param: string) => params.get(param)?.split(",") ?? [];
  const order = params.get("ordem") ?? "";
  const view: View = {
    ...INITIAL_VIEW,
    search: params.get("busca") ?? "",
    owner: params.get("dono") ?? "",
    order: Object.hasOwn(ORDERS, order) ? (order as Order) : INITIAL_VIEW.order,
  };
  for (const key of GROUP_KEYS) {
    const values = valuesOf(GROUPS[key].param).flatMap((value) =>
      key === "hours" && Object.hasOwn(OLD_HOURS, value) ? OLD_HOURS[value]! : value,
    );
    const moved = valuesOf("filtro").filter(
      (value) => Object.hasOwn(OLD_FILTERS, value) && OLD_FILTERS[value] === key,
    );
    view[key] = [...new Set([...values, ...moved])].filter((value) =>
      Object.hasOwn(optionsOf(key), value),
    );
  }
  return view;
}

/** Só o que difere do inicial vai para o endereço. */
export function writeView(view: View): string {
  const query = new URLSearchParams();
  if (view.search) query.set("busca", view.search);
  if (view.owner) query.set("dono", view.owner);
  for (const key of GROUP_KEYS) {
    if (view[key].length > 0) query.set(GROUPS[key].param, view[key].join(","));
  }
  if (view.order !== INITIAL_VIEW.order) query.set("ordem", view.order);
  // A vírgula é válida no endereço e fica mais legível que "%2C".
  return query.toString().replaceAll("%2C", ",");
}

/** O que "mostrar" queria dizer quando a lista da família ficava na aba Família. */
const OLD_FAMILY: Record<string, Partial<View>> = {
  todos: { family: ["compartilhados"] },
  emprestados: { origin: ["familia"] },
  meus: { family: ["compartilhados"], origin: ["conta"] },
  repetidos: { family: ["repetidos"] },
  jogados: { family: ["compartilhados"], status: ["jogados"] },
  bloqueados: { family: ["bloqueados"] },
};

/** Endereço na Biblioteca de um link antigo da lista da família. null quando o link é da própria aba. */
export function fromFamilyLink(params: URLSearchParams): string | null {
  const show = params.get("mostrar") ?? "";
  const { search, owner, order } = readView(params);
  const ordered = Object.hasOwn(ORDERS, params.get("ordem") ?? "");
  const asked = Object.hasOwn(OLD_FAMILY, show);
  if (!search && !owner && !ordered && !asked && params.get("aba") !== "biblioteca") return null;
  const view: View = {
    ...INITIAL_VIEW,
    ...OLD_FAMILY[asked ? show : "todos"],
    search,
    owner,
    // Lá, a ordem inicial era pelo nome.
    order: ordered ? order : "nome",
  };
  return `/biblioteca?${writeView(view)}`;
}

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
const byName = (a: Game, b: Game) => gameTitle(a).localeCompare(gameTitle(b), "pt-BR");

const COMPARE: Record<Order, (a: Game, b: Game) => number> = {
  recentes: (a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0) || byName(a, b),
  nome: byName,
  horas: (a, b) => knownSeconds(b) - knownSeconds(a) || byName(a, b),
  // Tempo desconhecido vai para o fim: não é "menos jogado".
  menos: (a, b) =>
    Number(isTimeKnown(b)) - Number(isTimeKnown(a)) ||
    knownSeconds(a) - knownSeconds(b) ||
    byName(a, b),
  adicionados: (a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0) || byName(a, b),
  quinzena: (a, b) =>
    (b.steamApi?.recentMinutes ?? 0) - (a.steamApi?.recentMinutes ?? 0) || byName(a, b),
  conquistas: (a, b) => (progressOf(b) ?? -1) - (progressOf(a) ?? -1) || byName(a, b),
  copias: (a, b) => (b.shared?.owners.length ?? 0) - (a.shared?.owners.length ?? 0) || byName(a, b),
};

/** Busca sem diferenciar acentos nem maiúsculas. Programas só aparecem na busca ou no filtro deles. */
export function selectGames(games: Game[], view: View): Game[] {
  const wanted = plain(view.search.trim());
  const checks = GROUP_KEYS.filter((key) => view[key].length > 0).map((key) => {
    const options = optionsOf(key);
    const tests = view[key].flatMap((value) => options[value]?.test ?? []);
    return (game: Game) =>
      GROUPS[key].every ? tests.every((test) => test(game)) : tests.some((test) => test(game));
  });
  const showPrograms = wanted !== "" || view.origin.includes("programas");
  const showLocked = view.family.includes("bloqueados");
  /** Os mesmos jogos da conta mostrada ao lado do nome da pessoa. */
  const isFrom = ({ shared }: Game) =>
    shared !== null &&
    (showLocked || isShared(shared)) &&
    shared.owners.some(({ steamId }) => steamId === view.owner);
  return games
    .filter(
      (game) =>
        (showPrograms || !game.program) &&
        (!game.hidden || (showLocked && isLocked(game))) &&
        (!view.owner || isFrom(game)) &&
        plain(gameTitle(game)).includes(wanted) &&
        checks.every((check) => check(game)),
    )
    .sort(COMPARE[view.order]);
}

/** Números da biblioteca inteira. Programas não contam como jogos. */
export function summarizeLibrary(all: Game[]) {
  // Jogo da família nunca aberto não é "seu e nunca jogado": entra só na contagem própria.
  const games = all.filter((game) => !game.program && (!isBorrowable(game) || isPlayed(game)));
  const withProgress = games.filter((game) => progressOf(game) !== null);
  return {
    games: games.length,
    borrowable: all.filter((game) => !game.program && isBorrowable(game)).length,
    outside: games.filter((game) => !game.owned && !isBorrowable(game)).length,
    owned: games.filter((game) => game.owned).length,
    played: games.filter(isPlayed).length,
    finished: games.filter((game) => statusOf(game) === "finished").length,
    never: games.filter(isNeverPlayed).length,
    seconds: games.reduce((sum, game) => sum + knownSeconds(game), 0),
    unlocked: withProgress.reduce((sum, game) => sum + game.achievements!.unlocked, 0),
    complete: withProgress.filter((game) => progressOf(game) === 1).length,
    gamesWithProgress: withProgress.length,
  };
}
