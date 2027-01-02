"use client";

import Link from "next/link";
import { type ReactNode, useMemo, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { LoadError } from "@/features/history/messages";
import { Section } from "@/features/shell/page";
import type { ShopGame } from "@/features/shop/data";
import { useSteps } from "@/lib/use-steps";

import { type Member, useWishlist, type WishlistResponse } from "./data";
import type { SharedGame } from "./family";
import { buyText } from "./group";
import { GameTile } from "./group-sections";
import { ownersText } from "./owners";
import { StoreTile, Tiles } from "./tiles";
import {
  choosePurchases,
  copiesToBuy,
  MAX_WISHES,
  type Purchase,
  PURCHASE_FILTERS,
  type PurchaseFilter,
  wantedText,
} from "./wishlist";

const NOTE = "max-w-[70ch] text-sm text-pretty text-muted-foreground";

/** De quem é cada lista, e por que alguma não aparece. Fechado: só interessa a quem procura. */
function Lists({ people, members }: { people: WishlistResponse["people"]; members: Member[] }) {
  const totals = new Map(people.map(({ steamId, total }) => [steamId, total]));
  const pick = (test: (total: number | null | undefined) => boolean) =>
    members.filter(({ steamId }) => test(totals.get(steamId)));
  const empty = pick((total) => total === 0);
  const unread = pick((total) => total === null);
  const outside = pick((total) => total === undefined);
  const long = pick((total) => (total ?? 0) >= MAX_WISHES);
  return (
    <details className="text-sm text-muted-foreground">
      <summary className="w-fit cursor-pointer rounded-sm outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring">
        De onde vêm os desejos
      </summary>
      <div className="flex flex-col gap-2 pt-3">
        <p className={NOTE}>
          Da lista que cada um deixa pública na Steam e, de quem aceitou mostrar, da lista deste
          site. O preço é de poucas horas atrás: confira na Steam antes de comprar.
        </p>
        {empty.length > 0 && (
          <p className={NOTE}>
            Nenhum jogo visível: {ownersText(empty)}. A lista está vazia ou fechada. Para abrir, no
            perfil da Steam, vá em Editar perfil, Configurações de privacidade, e deixe Detalhes do
            jogo como Público.
          </p>
        )}
        {unread.length > 0 && <p className={NOTE}>Lista ainda não lida: {ownersText(unread)}.</p>}
        {outside.length > 0 && (
          <p className={NOTE}>Fora da conta, por não usar este site: {ownersText(outside)}.</p>
        )}
        {long.length > 0 && (
          <p className={NOTE}>
            Só os {MAX_WISHES} primeiros jogos da lista: {ownersText(long)}.
          </p>
        )}
      </div>
    </details>
  );
}

/**
 * Tudo o que vale comprar, em uma lista só: os desejos de cada um e, misturadas a eles, as sugestões
 * da loja. Jogo que a família já tem fica à parte, para ninguém comprar à toa.
 */
export function Purchases({
  members,
  games,
  suggestions,
  genres,
  failed,
  now,
}: {
  members: Member[];
  games: SharedGame[];
  suggestions: ShopGame[];
  genres: number[];
  /** O que dizer quando a loja não respondeu. */
  failed: ReactNode;
  now: number;
}) {
  const { data, status, retry, refresh } = useWishlist();
  const state = useSteps("/family/wishlist", data?.pending ?? 0, refresh);
  const [filter, setFilter] = useState<PurchaseFilter | "owned">("all");
  const { items, owned, hidden } = useMemo(
    () => choosePurchases(data?.games ?? [], members, games, suggestions, now),
    [data, members, games, suggestions, now],
  );
  const counts = Object.entries(PURCHASE_FILTERS).map(([id, { label, test }]) => ({
    id: id as PurchaseFilter,
    label,
    count: items.filter((item) => test(item, now)).length,
  }));
  const chips = [
    ...counts.filter(({ id, count }) => id === "all" || count > 0),
    ...(owned.length > 0
      ? [{ id: "owned" as const, label: "A família já tem", count: owned.length }]
      : []),
  ];
  // Uma leitura nova pode esvaziar o grupo escolhido.
  const active = chips.some(({ id }) => id === filter) ? filter : "all";
  const why = (game: Purchase) =>
    game.wantedBy.length > 0 ? wantedText(game.wantedBy) : buyText(game, genres);
  const waiting = !data && status === "loading";
  const reading = state === "running";

  return (
    <Section
      id="compras"
      title="Próximas compras"
      about="Primeiro o que mais de uma pessoa quer, depois as promoções e o que combina com a família."
      action={
        <Link href="/desejos" prefetch={false} className={buttonVariants({ variant: "secondary" })}>
          Abrir a minha lista
        </Link>
      }
    >
      {(status === "error" || status === "out") && (
        <LoadError title="Não foi possível carregar as listas de desejos" onRetry={retry} />
      )}
      <p
        role="status"
        className="flex items-center gap-2 text-sm text-muted-foreground empty:hidden"
      >
        {reading && (
          <>
            <Spinner aria-hidden />
            Lendo as listas e os preços na Steam…
          </>
        )}
        {state === "failed" &&
          "A Steam não respondeu a tudo. Abra a página de novo em alguns minutos para completar."}
      </p>
      {chips.length > 1 && (
        <div role="group" aria-label="Mostrar nas compras" className="flex flex-wrap gap-2">
          {chips.map(({ id, label, count }) => (
            <Button
              key={id}
              variant={active === id ? "default" : "secondary"}
              aria-pressed={active === id}
              onClick={() => setFilter(id)}
            >
              {label}
              <span className="tabular-nums opacity-80">{count}</span>
            </Button>
          ))}
        </div>
      )}
      {active === "owned" ? (
        <Tiles key={active} label="Desejados que a família já tem">
          {owned.map((game) => (
            <GameTile
              key={game.appId}
              game={game}
              text={[wantedText(game.wantedBy), `Quem tem: ${ownersText(game.owners)}`]}
            />
          ))}
        </Tiles>
      ) : items.length > 0 ? (
        <Tiles key={active} label="Próximas compras">
          {items
            .filter((game) => PURCHASE_FILTERS[active].test(game, now))
            .map((game) => (
              <StoreTile
                key={game.appId}
                game={game}
                now={now}
                text={[why(game), copiesToBuy(game, now)]}
              />
            ))}
        </Tiles>
      ) : waiting || reading ? (
        <Skeleton className="h-44" />
      ) : (
        (failed ?? (
          <p className="max-w-[70ch] text-pretty text-muted-foreground">
            Nada para comprar agora: nenhum desejo visível, e nada na loja combina com todos.
          </p>
        ))
      )}
      {hidden > 0 && (
        <p className={NOTE}>
          {hidden === 1 ? "E mais 1 jogo" : `E mais ${hidden.toLocaleString("pt-BR")} jogos`} nas
          listas de desejos.
        </p>
      )}
      {data && !reading && <Lists people={data.people} members={members} />}
    </Section>
  );
}
