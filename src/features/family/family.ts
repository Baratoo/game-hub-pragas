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

export const isGame = (game: SharedGame) => game.kind !== PROGRAM;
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
