import { GENRES } from "@/features/games/catalog";
import type { ShopGame } from "@/features/shop/data";
import {
  baseName,
  hasDeal,
  isWellRated,
  rarityIn,
  similarity,
  unit,
  vectorOf,
} from "@/features/shop/taste";

import type { GroupResponse, Member } from "./data";
import { isGame, isShared, type SharedGame } from "./family";

// O gosto do grupo, calculado no navegador com os marcadores que cada membro mais joga. O histórico
// de cada um continua só dele: aqui chegam somas, sem horas, datas nem sessões (D-036).

/** Com menos jogos que isto, a pessoa não entra na conta: seria adivinhar. */
const MIN_GAMES = 3;
const COMMON_GENRES = 6;
const LIMITS = { common: 18, next: 12, buy: 12, silly: 18, unplayed: 12 };

/** Multijogador, cooperativo (local e pela internet), tela dividida e campanha cooperativa. */
const TOGETHER = new Set([3859, 1685, 3843, 3841, 7368, 4508, 10816]);
/** Engraçado, memes, jogo de festa, festa, minijogos, dedução social e paródia. */
const LIGHT = new Set([4136, 10397, 7178, 7108, 8093, 745697, 4878]);
/** A loja ordena os marcadores por importância: no fim da lista, "Engraçado" é só um detalhe. */
const MAIN_TAGS = 8;

export type Person = { member: Member; tags: Map<number, number> | null };
/** Jogo da biblioteca da família, com quem tem e quem já jogou. */
export type GroupGame = {
  appId: number;
  name: string | null;
  imageUrl: string | null;
  tags: number[];
  owners: Member[];
  players: Member[];
  finished: Member[];
};

export const playsTogether = ({ tags }: { tags: number[] }) =>
  tags.some((tag) => TOGETHER.has(tag));
/** Jogo descontraído para jogar em grupo. */
export const isSilly = (game: { tags: number[] }) =>
  playsTogether(game) && game.tags.slice(0, MAIN_TAGS).some((tag) => LIGHT.has(tag));

/** Quanto mais no começo da lista o marcador está, mais besta é o jogo. De 0 a 1. */
const silliness = ({ tags }: { tags: number[] }) => {
  const place = tags.findIndex((tag) => LIGHT.has(tag));
  return place < 0 ? 0 : Math.max(0, 1 - place / MAIN_TAGS);
};

/** Todos os membros atuais. "tags" é null para quem não usa o site ou ainda jogou pouco. */
export function readPeople({ people }: GroupResponse, members: Member[]): Person[] {
  const known = new Map(people.map((person) => [person.steamId, person]));
  return members.map((member) => {
    const person = known.get(member.steamId);
    const enough = person && person.games >= MIN_GAMES && person.tags.length > 0;
    return { member, tags: enough ? new Map(person.tags) : null };
  });
}

/** Gêneros que pesam para todos, do mais forte ao mais fraco. Vale o gosto de quem menos gosta. */
export function commonGenres(people: Person[]): number[] {
  const tastes = people.flatMap(({ tags }) => tags ?? []);
  if (tastes.length < 2) return [];
  const genres = Object.keys(GENRES).map(Number);
  const shares = tastes.map((tags) => {
    const top = Math.max(...genres.map((genre) => tags.get(genre) ?? 0));
    return (genre: number) => (top > 0 ? (tags.get(genre) ?? 0) / top : 0);
  });
  return genres
    .map((genre) => ({ genre, value: Math.min(...shares.map((share) => share(genre))) }))
    .filter(({ value }) => value >= 0.2)
    .sort((a, b) => b.value - a.value)
    .slice(0, COMMON_GENRES)
    .map(({ genre }) => genre);
}

/** O que procurar na loja: os dois gêneros mais fortes juntos, e o primeiro deles em cooperativo. */
export function groupSearches(people: Person[]): number[][] {
  const coop = 1685;
  const [first, second] = commonGenres(people).filter((genre) => genre !== coop);
  if (!first) return [];
  return [...(second ? [[first, second]] : []), [first, coop]].map((pair) =>
    pair.sort((a, b) => a - b),
  );
}

/** Metade é a média do grupo; metade, quem menos gosta: ninguém fica de fora da escolha. */
export function fitOf(people: Person[], rarity: (tag: number) => number) {
  const tastes = people
    .flatMap(({ tags }) => tags ?? [])
    .map((tags) => unit(new Map([...tags].map(([tag, value]) => [tag, value * rarity(tag)]))));
  return ({ tags }: { tags: number[] }) => {
    if (tastes.length === 0) return 0;
    const vector = vectorOf(tags, rarity);
    const values = tastes.map((taste) => similarity(vector, taste));
    return (
      (values.reduce((sum, value) => sum + value, 0) / values.length + Math.min(...values)) / 2
    );
  };
}

type Input = {
  group: GroupResponse;
  people: Person[];
  games: SharedGame[];
  /** Listas da loja, já juntas. */
  store: ShopGame[];
  silly: ShopGame[];
  /** O que não se sugere: a biblioteca de quem usa e o que essa pessoa removeu. */
  known: { appId: number; name: string | null }[];
  removed: number[];
  now: number;
};

export function chooseForGroup(input: Input) {
  const { group, people, games, known, now } = input;
  const members = new Map(people.map(({ member }) => [member.steamId, member]));
  const membersOf = (ids: string[]) =>
    ids.flatMap((id) => members.get(id) ?? []).sort((a, b) => Number(b.me) - Number(a.me));
  const inGroup = new Map(group.games.map((game) => [game.appId, game]));
  const inFamily = new Map(games.map((game) => [game.appId, game]));

  const rowOf = (appId: number): GroupGame | null => {
    const shared = inFamily.get(appId);
    const played = inGroup.get(appId);
    const game = shared ?? played;
    if (!game) return null;
    const owners = new Set([
      ...(shared?.owners.map(({ steamId }) => steamId) ?? []),
      ...(played?.owners ?? []),
    ]);
    return {
      appId,
      name: game.name,
      imageUrl: game.imageUrl,
      tags: game.tags,
      owners: membersOf([...owners]),
      players: membersOf(played?.players ?? []),
      finished: membersOf(played?.finished ?? []),
    };
  };

  const active = people.flatMap(({ tags }) => tags ?? []);
  const fit = fitOf(people, rarityIn([...games, ...input.store, ...input.silly]));
  const rank = <T extends { tags: number[] }>(list: T[], bonus: (game: T) => number) =>
    list
      .map((game) => ({ game, fit: fit(game), value: fit(game) * (1 + bonus(game)) }))
      .sort((a, b) => b.value - a.value);
  /** Só os que combinam de verdade, em comparação com o melhor da lista. */
  const matching = <T extends { tags: number[] }>(list: T[], bonus: (game: T) => number) => {
    const ranked = rank(list, bonus);
    const best = Math.max(0, ...ranked.map((item) => item.fit));
    return ranked.filter((item) => item.fit > 0 && item.fit >= best * 0.4).map(({ game }) => game);
  };

  const common = [...new Set([...inGroup.keys(), ...inFamily.keys()])]
    .filter((appId) => {
      const shared = inFamily.get(appId);
      return !shared || isGame(shared);
    })
    .flatMap((appId) => rowOf(appId) ?? [])
    .filter((game) => game.players.length > 1 || game.owners.length > 1)
    .sort(
      (a, b) =>
        b.players.length - a.players.length ||
        b.owners.length - a.owners.length ||
        fit(b) - fit(a) ||
        a.appId - b.appId,
    );

  /** Dá para jogar agora, sem comprar. Quem já jogou não impede: pode mostrar o caminho. */
  const available = games
    .filter((game) => isShared(game) && isGame(game) && !game.removed)
    .flatMap((game) => rowOf(game.appId) ?? []);
  const everyone = group.people.length;
  const copies = (game: GroupGame) =>
    (playsTogether(game) ? 0.2 : 0) + (playsTogether(game) && game.owners.length > 1 ? 0.3 : 0);
  const next =
    active.length < 2
      ? []
      : matching(
          available.filter((game) => !isSilly(game) && game.players.length < everyone),
          copies,
        );

  /** Já dá para jogar e ninguém passou de uma hora. Com mais de uma cópia, vem antes. */
  const waiting = rank(
    available.filter(
      (game) =>
        !isSilly(game) &&
        game.players.length === 0 &&
        game.finished.length === 0 &&
        (inFamily.get(game.appId)?.minutes ?? 0) < 60,
    ),
    copies,
  ).map(({ game }) => game);
  const unplayed = [
    ...waiting.filter(({ owners }) => owners.length > 1),
    ...waiting.filter(({ owners }) => owners.length <= 1),
  ];

  const ids = new Set([
    ...known.map(({ appId }) => appId),
    ...input.removed,
    ...inGroup.keys(),
    ...inFamily.keys(),
  ]);
  const names = new Set(
    [...known, ...games, ...group.games].flatMap(({ name }) => (name ? [baseName(name)] : [])),
  );
  /** Cada jogo uma vez só, mesmo com outra edição na lista, e nada que alguém já tenha. */
  const fresh = (list: ShopGame[]) => {
    const seen = new Set(names);
    return list.filter((game) => {
      const name = baseName(game.name);
      if (ids.has(game.appId) || seen.has(name) || !isWellRated(game)) return false;
      seen.add(name);
      return true;
    });
  };
  const deal = (game: ShopGame) => (hasDeal(game, now) ? (game.price?.percent ?? 0) / 400 : 0);
  /** Uma cópia serve à família: a loja marca o jogo, ele é pago e tem preço no Brasil. */
  const isForFamily = (game: ShopGame) =>
    game.familySharing === true && !game.free && game.price !== null;
  const buy =
    active.length < 2
      ? []
      : matching(
          fresh(input.store).filter((game) => !isSilly(game) && isForFamily(game)),
          (game) => deal(game) + (playsTogether(game) ? 0.15 : 0),
        );

  // Sem gosto conhecido, a lista da loja já vem dos mais procurados: a ordem dela é mantida.
  const silly = rank(
    fresh([...input.silly, ...input.store]).filter(isSilly),
    (game) => 2 * silliness(game) + deal(game),
  ).map(({ game }) => game);
  return {
    /** Quantos há ao todo, e não só os que cabem na página. */
    totals: {
      common: common.length,
      finished: group.games.filter(({ finished }) => finished.length > 0).length,
      unplayed: unplayed.length,
    },
    genres: commonGenres(people),
    common: common.slice(0, LIMITS.common),
    next: next.slice(0, LIMITS.next),
    unplayed: unplayed.slice(0, LIMITS.unplayed),
    buy: buy.slice(0, LIMITS.buy),
    silly: {
      ours: rank(available.filter(isSilly), (game) => 2 * silliness(game) + copies(game))
        .map(({ game }) => game)
        .slice(0, LIMITS.silly),
      buy: silly.filter(isForFamily).slice(0, LIMITS.silly),
      free: silly.filter((game) => game.free).slice(0, LIMITS.buy),
    },
  };
}
export type GroupChoice = ReturnType<typeof chooseForGroup>;

const list = new Intl.ListFormat("pt-BR");
const nameOf = (member: Member) => (member.me ? "Você" : (member.name ?? "Sem nome"));
const some = (members: Member[], one: string, many: string) =>
  `${list.format(members.map(nameOf))} ${members.length === 1 ? one : many}`;

/** Quem joga ou tem. "total" é quantos membros usam o site. */
export function commonText({ players, owners }: GroupGame, total: number) {
  if (players.length > 1) {
    return players.length === total ? "Todos já jogaram" : some(players, "já jogou", "já jogaram");
  }
  return some(owners, "tem", "têm");
}

/** Uma cópia serve a uma pessoa por vez: é o que a Steam permite. */
export function copiesText(game: GroupGame) {
  const total = game.owners.length;
  if (total === 1) return "1 cópia: joga um por vez";
  return playsTogether(game) ? `${total} cópias: até ${total} jogam juntos` : `${total} cópias`;
}

export function experienceText({ players, finished }: GroupGame) {
  if (finished.length > 0) return some(finished, "já zerou", "já zeraram");
  if (players.length > 0) return some(players, "já jogou", "já jogaram");
  return "Ninguém da família passou de 1 hora";
}

/** Só cita gênero que o jogo tem e de que todos gostam. */
export function buyText(game: ShopGame, genres: number[]) {
  const shared = genres.filter((genre) => game.tags.includes(genre)).slice(0, 2);
  const names = shared.map((genre) => GENRES[genre] ?? "");
  const why = names.length > 0 ? `${list.format(names)}, que todos jogam` : "Perto do que a família joga"; // prettier-ignore
  return playsTogether(game) ? `${why}. Dá para jogar junto` : why;
}
