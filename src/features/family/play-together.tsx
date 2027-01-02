"use client";

import { useSearchParams } from "next/navigation";
import { type ReactNode, useMemo, useState } from "react";

import { Section } from "@/features/shell/page";
import type { ShopGame } from "@/features/shop/data";
import { cn } from "@/lib/utils";

import { memberName, type SharedGame } from "./family";
import { copiesText, experienceText, type GroupGame, type Person } from "./group";
import { GameTile } from "./group-sections";
import { Avatar } from "./owners";
import { GroupTabs, StoreTile, Tiles } from "./tiles";
import { choosePlays, wayText } from "./together";
import { copiesToBuy } from "./wishlist";

const NOTE = "max-w-[70ch] text-sm text-pretty text-muted-foreground";

const Empty = ({ children }: { children: ReactNode }) => (
  <p className="max-w-[70ch] text-pretty text-muted-foreground">{children}</p>
);

/** O que já está em outra parte da página vai para o fim: a primeira linha traz novidade. */
const freshFirst = <T extends { appId: number }>(list: T[], shown: Set<number>) => [
  ...list.filter(({ appId }) => !shown.has(appId)),
  ...list.filter(({ appId }) => shown.has(appId)),
];

/**
 * Escolhe quem vai jogar e separa o que dá para jogar com as cópias da família, o que pede mais
 * cópias e o que ninguém tem ainda.
 */
export function PlayTogether({
  people,
  games,
  shown,
  turns,
  buy,
  why,
  failed,
  now,
}: {
  people: Person[];
  games: SharedGame[];
  /** Jogos à vista em outras seções. */
  shown: Set<number>;
  /** Combinam com todos, mas não são de jogar ao mesmo tempo. */
  turns: GroupGame[];
  buy: ShopGame[];
  why: (game: ShopGame) => string;
  /** O que dizer quando a loja não respondeu. */
  failed: ReactNode;
  now: number;
}) {
  const params = useSearchParams();
  const all = people.map(({ member }) => member.steamId);
  const [ids, setIds] = useState<string[]>(() => {
    const asked = params.get("grupo")?.split(",") ?? [];
    const valid = all.filter((id) => asked.includes(id));
    return valid.length >= 2 ? valid : all;
  });
  const plays = useMemo(
    () =>
      choosePlays(
        people.filter(({ member }) => ids.includes(member.steamId)),
        games,
      ),
    [people, games, ids],
  );
  // Os que dão para jogar ao mesmo tempo já estão nas outras abas.
  const listed = new Set([...plays.ready, ...plays.almost].map(({ appId }) => appId));
  const alone = turns.filter(({ appId }) => !listed.has(appId));
  if (people.length < 2) return null;

  /** Fica no endereço: voltar da página de um jogo mostra o mesmo grupo. */
  function toggle(steamId: string) {
    const next = all.filter((id) => (id === steamId ? !ids.includes(id) : ids.includes(id)));
    setIds(next);
    const query = next.length < all.length ? `?grupo=${next.join(",")}` : "";
    window.history.replaceState(null, "", `${window.location.pathname}${query}`);
  }

  return (
    <Section
      id="juntos"
      title="Para jogar juntos"
      about="Escolha quem vai jogar, pelo menos duas pessoas. A Steam não informa quantos cabem em cada partida nem se uma cópia está em uso: confira antes."
    >
      <ul aria-label="Quem vai jogar" className="flex flex-wrap gap-2">
        {people.map(({ member }) => {
          const active = ids.includes(member.steamId);
          // Com duas pessoas, ninguém mais pode sair.
          const locked = active && ids.length <= 2;
          return (
            <li key={member.steamId}>
              <button
                type="button"
                aria-pressed={active}
                aria-disabled={locked}
                onClick={() => !locked && toggle(member.steamId)}
                className={cn(
                  "flex h-11 items-center gap-2 rounded-lg border border-transparent bg-card px-3 text-muted-foreground transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring pointer-fine:hover:bg-secondary",
                  active && "border-brand-text bg-secondary text-foreground",
                )}
              >
                <Avatar member={member} />
                {memberName(member)}
              </button>
            </li>
          );
        })}
      </ul>
      <GroupTabs
        label="O que jogar juntos"
        items={[
          {
            id: "ready",
            label: "A família já tem",
            count: plays.ready.length,
            content:
              plays.ready.length > 0 ? (
                <Tiles label="Para jogar juntos">
                  {freshFirst(plays.ready, shown).map((game) => (
                    <GameTile key={game.appId} game={game} text={[wayText(game.way)]} />
                  ))}
                </Tiles>
              ) : (
                <Empty>Nenhum jogo da família dá para todos os escolhidos ao mesmo tempo.</Empty>
              ),
          },
          {
            id: "copies",
            label: "Faltam cópias",
            count: plays.almost.length,
            content:
              plays.almost.length > 0 ? (
                <Tiles label="Faltam cópias">
                  {freshFirst(plays.almost, shown).map((game) => (
                    <GameTile key={game.appId} game={game} text={[wayText(game.way)]} />
                  ))}
                </Tiles>
              ) : (
                <Empty>Nenhum jogo da família precisa de mais cópias para este grupo.</Empty>
              ),
          },
          {
            id: "buy",
            label: "Para comprar",
            count: buy.length,
            content:
              buy.length > 0 ? (
                <Tiles label="Para comprar e jogar juntos">
                  {buy.map((game) => (
                    <StoreTile
                      key={game.appId}
                      game={game}
                      now={now}
                      text={[why(game), copiesToBuy(game, now, ids.length)]}
                    />
                  ))}
                </Tiles>
              ) : (
                (failed ?? <Empty>Nada na loja para jogar junto combina com todos agora.</Empty>)
              ),
          },
          ...(alone.length > 0
            ? [
                {
                  id: "turns",
                  label: "Para revezar",
                  count: alone.length,
                  content: (
                    <Tiles label="Para revezar">
                      {alone.map((game) => (
                        <GameTile
                          key={game.appId}
                          game={game}
                          text={[copiesText(game), experienceText(game)]}
                        />
                      ))}
                    </Tiles>
                  ),
                },
              ]
            : []),
        ]}
      />
      {plays.unread > 0 && (
        <p className={NOTE}>
          {plays.unread === 1
            ? "Falta saber se 1 jogo tem modo para grupo."
            : `Falta saber se ${plays.unread.toLocaleString("pt-BR")} jogos têm modo para grupo.`}{" "}
          A loja é consultada aos poucos.
        </p>
      )}
    </Section>
  );
}
