import { gameTitle } from "@/components/game-link";

import type { FamilyGame, FamilyResponse, Member } from "./data";

const PROGRAM = 6;

export type SharedGame = Omit<FamilyGame, "owners"> & {
  /** Só membros atuais: quem saiu levou as cópias. */
  owners: Member[];
  mine: boolean;
};

export const memberName = (member: Member) => (member.me ? "Você" : (member.name ?? "Sem nome"));

/** Troca os números dos donos pelas pessoas. Jogo sem dono atual sai da lista. */
export function readGames({ family, games }: FamilyResponse): SharedGame[] {
  const members = new Map(family?.members.map((member) => [member.steamId, member]));
  return games
    .map((game) => {
      const owners = game.owners
        .flatMap((id) => members.get(id) ?? [])
        .sort((a, b) => Number(b.me) - Number(a.me));
      return { ...game, owners, mine: owners.some((owner) => owner.me) };
    })
    .filter((game) => game.owners.length > 0);
}

const isGame = (game: SharedGame) => game.kind !== PROGRAM;
export const isShared = (game: SharedGame) => game.excluded === 0;

/** Por que a Steam não empresta o jogo (docs/RESEARCH.md). */
export const reasonText = (excluded: number) =>
  excluded === 1 || excluded === 10
    ? "A distribuidora não permite compartilhar"
    : excluded === 2 || excluded === 4
      ? "O dono não compartilha este jogo"
      : "A Steam não compartilha este item";

/** Só jogos: programas ficam na Biblioteca, em "Programas". */
export function summarizeFamily(items: SharedGame[]) {
  const all = items.filter(isGame);
  const shared = all.filter(isShared);
  const byOwner = new Map<string, { shared: number; only: number }>();
  for (const game of shared) {
    for (const { steamId } of game.owners) {
      const count = byOwner.get(steamId) ?? { shared: 0, only: 0 };
      count.shared += 1;
      if (game.owners.length === 1) count.only += 1;
      byOwner.set(steamId, count);
    }
  }
  return {
    shared: shared.length,
    /** O que a família acrescenta à conta da pessoa. */
    borrowed: shared.filter((game) => !game.mine).length,
    repeated: shared.filter((game) => game.owners.length > 1).length,
    copies: shared.reduce((sum, game) => sum + game.owners.length, 0),
    blocked: all.length - shared.length,
    byOwner,
  };
}

export const SHOW = {
  todos: "Todos os compartilhados",
  emprestados: "Que eu não tenho",
  meus: "Que eu tenho",
  repetidos: "Com mais de uma cópia",
  jogados: "Que eu já joguei",
  bloqueados: "Não compartilhados",
} as const;
export const ORDERS = {
  nome: "Nome",
  copias: "Mais cópias",
  horas: "Mais jogados por mim",
  recentes: "Jogados por mim por último",
} as const;
export type FamilyView = {
  search: string;
  owner: string;
  show: keyof typeof SHOW;
  order: keyof typeof ORDERS;
};
export const INITIAL_VIEW: FamilyView = { search: "", owner: "", show: "todos", order: "nome" };

const known = <T extends object>(options: T, value: string | null, initial: keyof T) =>
  value !== null && Object.hasOwn(options, value) ? (value as keyof T) : initial;

export const readView = (params: URLSearchParams): FamilyView => ({
  search: params.get("busca") ?? "",
  owner: params.get("dono") ?? "",
  show: known(SHOW, params.get("mostrar"), INITIAL_VIEW.show),
  order: known(ORDERS, params.get("ordem"), INITIAL_VIEW.order),
});
export function writeView(view: FamilyView) {
  const query = new URLSearchParams();
  if (view.search) query.set("busca", view.search);
  if (view.owner) query.set("dono", view.owner);
  if (view.show !== INITIAL_VIEW.show) query.set("mostrar", view.show);
  if (view.order !== INITIAL_VIEW.order) query.set("ordem", view.order);
  return query.toString();
}

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
const byName = (a: SharedGame, b: SharedGame) =>
  gameTitle(a).localeCompare(gameTitle(b), "pt-BR", { ignorePunctuation: true });

const TESTS: Record<FamilyView["show"], (game: SharedGame) => boolean> = {
  todos: isShared,
  emprestados: (game) => isShared(game) && !game.mine,
  meus: (game) => isShared(game) && game.mine,
  repetidos: (game) => isShared(game) && game.owners.length > 1,
  jogados: (game) => isShared(game) && (game.minutes ?? 0) > 0,
  bloqueados: (game) => !isShared(game),
};
const COMPARE: Record<FamilyView["order"], (a: SharedGame, b: SharedGame) => number> = {
  nome: byName,
  copias: (a, b) => b.owners.length - a.owners.length || byName(a, b),
  horas: (a, b) => (b.minutes ?? 0) - (a.minutes ?? 0) || byName(a, b),
  recentes: (a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0) || byName(a, b),
};

export function selectGames(games: SharedGame[], view: FamilyView) {
  const wanted = plain(view.search.trim());
  return games
    .filter(
      (game) =>
        isGame(game) &&
        TESTS[view.show](game) &&
        (!view.owner || game.owners.some((owner) => owner.steamId === view.owner)) &&
        plain(gameTitle(game)).includes(wanted),
    )
    .sort(COMPARE[view.order]);
}
