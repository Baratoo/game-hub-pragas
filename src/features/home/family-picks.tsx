"use client";

import { useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { type FamilyResponse, useFamily } from "@/features/family/data";
import { readGames } from "@/features/family/family";
import { buyText, commonText, copiesText } from "@/features/family/group";
import { GameRow, storeItems, useGroupChoice } from "@/features/family/group-sections";
import { LoadError } from "@/features/history/messages";
import { Section } from "@/features/shell/page";
import { ShopShelf } from "@/features/shop/shop-shelf";

import { GoTo } from "./go-to";
import { Part } from "./part";

const Loading = () => (
  <div role="status" className="flex flex-col gap-8">
    <span className="sr-only">Carregando a família…</span>
    <Skeleton className="h-56" />
    <Skeleton className="h-56" />
  </div>
);

function Picks({ data }: { data: FamilyResponse & { family: object } }) {
  const games = useMemo(() => readGames(data), [data]);
  const { choice, total, failed, retry, now } = useGroupChoice(data.family.members, games);
  if (failed) return <LoadError title="Não foi possível juntar os gostos" onRetry={retry} />;
  if (!choice) return <Loading />;
  const { buy, unplayed, genres } = choice;
  if (buy.length === 0 && unplayed.length === 0) {
    return (
      <p className="max-w-[70ch] text-pretty text-muted-foreground">
        Nada novo para a família agora. Os jogos em comum e os Jogos Bestas estão na aba Família.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-8">
      {buy.length > 0 && (
        <Part
          id="comprar"
          title="Jogos bons para comprar"
          about="Combinam com todos, ninguém tem e a Steam deixa compartilhar."
        >
          <ShopShelf
            label="Jogos bons para comprar"
            items={storeItems(buy, now, (game) => buyText(game, genres))}
          />
        </Part>
      )}
      {unplayed.length > 0 && (
        <Part
          id="parados"
          title="Vocês têm e ainda não jogaram"
          about="Ninguém passou de uma hora, entre quem usa este site."
        >
          <GameRow
            label="Vocês têm e ainda não jogaram"
            games={unplayed}
            text={(game) => [commonText(game, total), copiesText(game)]}
          />
        </Part>
      )}
    </div>
  );
}

/** O que comprar juntos e o que já está parado na família. */
export function FamilyPicks() {
  const { data, status, retry } = useFamily();
  const family = data?.family;
  return (
    <Section
      id="familia"
      title="Na sua Família"
      action={
        <GoTo href="/familia">
          {status === "ready" && !family ? "Conectar a Família" : "Abrir a Família"}
        </GoTo>
      }
    >
      {status === "loading" ? (
        <Loading />
      ) : data && family ? (
        <Picks data={{ ...data, family }} />
      ) : status === "ready" ? (
        <p className="max-w-[70ch] text-pretty text-muted-foreground">
          Com a Família Steam conectada, aparecem aqui os próximos jogos para comprar e os que vocês
          já têm e ainda não jogaram.
        </p>
      ) : (
        <LoadError title="A família não carregou" onRetry={retry} />
      )}
    </Section>
  );
}
