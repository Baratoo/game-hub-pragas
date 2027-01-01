"use client";

import { useMemo } from "react";

import { useFamily } from "@/features/family/data";
import { summarizeFamily } from "@/features/family/family";
import { Avatar } from "@/features/family/owners";
import { StaleFamily } from "@/features/family/stale-family";
import { LoadError } from "@/features/history/messages";
import { Section } from "@/features/shell/page";
import { cn } from "@/lib/utils";

import type { Game } from "./catalog";

const plural = (count: number, one: string, many: string) =>
  `${count.toLocaleString("pt-BR")} ${count === 1 ? one : many}`;

/** Números e membros da Família Steam. Escolher uma pessoa filtra a lista da Biblioteca. */
export function LibraryFamily({
  games,
  selected,
  onSelect,
}: {
  games: Game[];
  selected: string;
  onSelect: (steamId: string) => void;
}) {
  const { data, status, retry } = useFamily();
  const total = useMemo(
    () => summarizeFamily(games.flatMap(({ program, shared }) => (!program && shared) || [])),
    [games],
  );
  if (status === "error") return <LoadError title="A família não carregou" onRetry={retry} />;
  // Sem família conectada, a aba Família explica como conectar.
  if (!data?.family) return null;
  const { members, observedAt } = data.family;
  return (
    <Section
      id="da-familia"
      title="Na sua família"
      about={`${plural(total.shared, "jogo compartilhado", "jogos compartilhados")}, com ${plural(total.copies, "cópia", "cópias")} somando todos: ${total.borrowed.toLocaleString("pt-BR")} que você não tem e ${total.repeated.toLocaleString("pt-BR")} com mais de uma cópia.${total.blocked > 0 ? ` Fora dessa conta, ${plural(total.blocked, "não é compartilhado", "não são compartilhados")}.` : ""} Uma cópia em uso só fica livre quando a pessoa fecha o jogo.`}
    >
      <StaleFamily observedAt={observedAt} />
      <ul
        aria-label="Membros da família"
        className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]"
      >
        {members.map((member) => {
          const count = total.byOwner.get(member.steamId) ?? { shared: 0, only: 0 };
          const active = selected === member.steamId;
          return (
            <li key={member.steamId} className="min-w-0">
              <button
                type="button"
                aria-pressed={active}
                title="Mostrar só os jogos que esta pessoa tem. Exclusivo é o que ninguém mais da família tem."
                onClick={() => onSelect(active ? "" : member.steamId)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border border-transparent bg-card p-3 text-left transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring pointer-fine:hover:bg-secondary",
                  active && "border-brand-text bg-secondary",
                )}
              >
                <Avatar member={member} className="size-9 rounded-md sm:size-12 sm:text-lg" />
                <span className="min-w-0 text-sm text-muted-foreground">
                  <span className="block truncate text-base font-semibold text-foreground">
                    {member.name ?? "Sem nome"}
                    {member.me && (
                      <span className="font-normal text-muted-foreground"> (você)</span>
                    )}
                  </span>
                  <span className="block truncate">{plural(count.shared, "jogo", "jogos")}</span>
                  <span className="block truncate">
                    {plural(count.only, "exclusivo", "exclusivos")}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
