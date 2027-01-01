"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { Section } from "@/features/shell/page";
import { cn } from "@/lib/utils";

import { memberName, type SharedGame } from "./family";
import type { Person } from "./group";
import { GameRow } from "./group-sections";
import { Avatar } from "./owners";
import { choosePlays, wayText } from "./together";

const NOTE = "max-w-[70ch] text-sm text-pretty text-muted-foreground";

/** Escolhe quem vai jogar e mostra o que dá para jogar junto com as cópias da família. */
export function PlayTogether({ people, games }: { people: Person[]; games: SharedGame[] }) {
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
      {plays.ready.length > 0 ? (
        <GameRow label="Para jogar juntos" games={plays.ready} text={({ way }) => [wayText(way)]} />
      ) : (
        <p className="max-w-[70ch] text-pretty text-muted-foreground">
          Nenhum jogo da família dá para todos os escolhidos ao mesmo tempo.
        </p>
      )}
      {plays.almost.length > 0 && (
        <div className="flex min-w-0 flex-col gap-3">
          <h3 className="text-lg font-semibold">Falta só uma cópia</h3>
          <GameRow
            label="Falta só uma cópia"
            games={plays.almost}
            text={({ way }) => [wayText(way)]}
          />
        </div>
      )}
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
