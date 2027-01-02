import { rarityIn } from "@/features/shop/taste";

import type { Member } from "./data";
import { isGame, isShared, type SharedGame } from "./family";
import { fitOf, type Person } from "./group";

// O que os escolhidos conseguem jogar juntos com as cópias que a família já tem. Uma cópia serve a
// uma pessoa por vez, salvo quando o jogo divide a tela ou usa o Remote Play Together.

const LIMITS = { ready: 18, almost: 12 };
// Categorias da loja: tela dividida, disputa e cooperativo na mesma tela.
const SAME_SCREEN = [24, 37, 39];
const REMOTE_PLAY = 44;

export type Way =
  /** Há cópia para cada um. */
  | { kind: "copies"; copies: number }
  /** Uma cópia serve a todos. */
  | { kind: "screen"; remote: boolean; local: boolean }
  | { kind: "missing"; copies: number; missing: number };
type Play = SharedGame & { way: Way };

const missingIn = ({ way }: Play) => (way.kind === "missing" ? way.missing : 0);

/** Como os escolhidos jogariam. null quando o jogo é de uma pessoa só ou ainda não se sabe. */
export function wayToPlay(game: SharedGame, members: Member[]): Way | null {
  const { modes, owners } = game;
  if (!modes || modes.length === 0) return null;
  // Jogo bloqueado não empresta: só vale a cópia de quem vai jogar.
  const copies = isShared(game)
    ? owners.length
    : owners.filter((owner) => members.some(({ steamId }) => steamId === owner.steamId)).length;
  if (copies === 0) return null;
  const local = modes.some((mode) => SAME_SCREEN.includes(mode));
  const remote = modes.includes(REMOTE_PLAY);
  const separate = modes.some((mode) => mode !== REMOTE_PLAY && !SAME_SCREEN.includes(mode));
  if (separate && copies >= members.length) return { kind: "copies", copies };
  if (local || remote) return { kind: "screen", remote, local };
  return { kind: "missing", copies, missing: members.length - copies };
}

/** Os que mais combinam com os escolhidos primeiro. Sem gosto conhecido, mantém a ordem da lista. */
export function choosePlays(people: Person[], games: SharedGame[]) {
  const members = people.map(({ member }) => member);
  const real = games.filter((game) => isGame(game) && !game.removed && game.status !== "dropped");
  const fit = fitOf(people, rarityIn(games));
  const ranked = real
    .flatMap((game): Play[] => {
      const way = wayToPlay(game, members);
      return way ? [{ ...game, way }] : [];
    })
    .map((game) => ({ game, value: fit(game) }))
    .sort((a, b) => b.value - a.value)
    .map(({ game }) => game);
  return {
    ready: ranked.filter(({ way }) => way.kind !== "missing").slice(0, LIMITS.ready),
    /** Os que pedem menos cópias primeiro. Bloqueado fica de fora: não bastaria qualquer um comprar. */
    almost: ranked
      .filter((game) => isShared(game) && game.way.kind === "missing")
      .sort((a, b) => missingIn(a) - missingIn(b))
      .slice(0, LIMITS.almost),
    /** Jogos cujas formas de jogar a loja ainda não informou. */
    unread: real.filter(({ modes }) => modes === null).length,
  };
}

export function wayText(way: Way) {
  if (way.kind === "copies") return `${way.copies} cópias: uma para cada um`;
  if (way.kind === "missing") {
    return way.missing === 1
      ? "Falta 1 cópia para todos jogarem ao mesmo tempo"
      : `Faltam ${way.missing} cópias para todos jogarem ao mesmo tempo`;
  }
  if (way.local && way.remote) {
    return "Uma cópia basta: na mesma tela ou pelo Remote Play Together";
  }
  return way.local
    ? "Uma cópia basta, na mesma tela"
    : "Uma cópia basta, pelo Remote Play Together";
}
