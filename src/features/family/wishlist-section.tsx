"use client";

import { type ReactNode, useMemo, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { LoadError } from "@/features/history/messages";
import { Section } from "@/features/shell/page";
import { ShopShelf } from "@/features/shop/shop-shelf";
import { useSteps } from "@/lib/use-steps";

import { type Member, useWishlist, type WishlistResponse } from "./data";
import type { SharedGame } from "./family";
import { GameRow, storeItems } from "./group-sections";
import { ownersText } from "./owners";
import { chooseWishes, MAX_WISHES, type Wish, wantedText, wishText } from "./wishlist";

const NOTE = "max-w-[70ch] text-sm text-pretty text-muted-foreground";

const Group = ({
  title,
  about,
  children,
}: {
  title: string;
  about?: string;
  children: ReactNode;
}) => (
  <div className="flex min-w-0 flex-col gap-3">
    <div className="flex flex-col gap-1">
      <h3 className="text-lg font-semibold">{title}</h3>
      {about && <p className={NOTE}>{about}</p>}
    </div>
    {children}
  </div>
);

/** De quem é cada lista, e por que alguma não aparece. */
function Missing({ people, members }: { people: WishlistResponse["people"]; members: Member[] }) {
  const totals = new Map(people.map(({ steamId, total }) => [steamId, total]));
  const pick = (test: (total: number | null | undefined) => boolean) =>
    members.filter(({ steamId }) => test(totals.get(steamId)));
  const empty = pick((total) => total === 0);
  const unread = pick((total) => total === null);
  const outside = pick((total) => total === undefined);
  const long = pick((total) => (total ?? 0) >= MAX_WISHES);
  return (
    <>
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
    </>
  );
}

function Lists({
  data,
  members,
  games,
  reading,
}: {
  data: WishlistResponse;
  members: Member[];
  games: SharedGame[];
  reading: boolean;
}) {
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const choice = useMemo(
    () => chooseWishes(data, members, games, now),
    [data, members, games, now],
  );
  const { together, deals, owned, others, hidden } = choice;
  const shelf = (label: string, list: Wish[]) => (
    <ShopShelf label={label} items={storeItems(list, now, (game) => wishText(game as Wish, now))} />
  );
  if (together.length + deals.length + owned.length + others.length === 0) {
    return reading ? (
      <Skeleton className="h-56" />
    ) : (
      <p className="max-w-[70ch] text-pretty text-muted-foreground">
        Nenhum jogo nas listas de desejos da família.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-8">
      {together.length > 0 && (
        <Group title="Mais de uma pessoa quer">{shelf("Mais de uma pessoa quer", together)}</Group>
      )}
      {owned.length > 0 && (
        <Group
          title="A família já tem"
          about="Está na lista de desejos de alguém, mas dá para jogar com a cópia da família, um por vez."
        >
          <GameRow
            label="Desejados que a família já tem"
            games={owned}
            text={(game) => {
              const wish = owned.find(({ appId }) => appId === game.appId);
              return [wantedText(wish?.wantedBy ?? []), `Quem tem: ${ownersText(game.owners)}`];
            }}
          />
        </Group>
      )}
      {deals.length > 0 && (
        <Group title="Em promoção agora">{shelf("Desejados em promoção", deals)}</Group>
      )}
      {others.length > 0 && (
        <Group title="Sem promoção">
          {shelf("Desejados sem promoção", others)}
          {hidden > 0 && (
            <p className={NOTE}>
              {hidden === 1 ? "E mais 1 jogo" : `E mais ${hidden.toLocaleString("pt-BR")} jogos`}{" "}
              sem promoção nas listas da Steam.
            </p>
          )}
        </Group>
      )}
    </div>
  );
}

/** As listas de desejos da Steam de quem usa o site, juntas. */
export function Wishlist({ members, games }: { members: Member[]; games: SharedGame[] }) {
  const { data, status, retry, refresh } = useWishlist();
  const state = useSteps("/family/wishlist", data?.pending ?? 0, refresh);
  return (
    <Section
      id="desejos"
      title="Lista de desejos da família"
      about="O que cada um deixa público na lista de desejos da Steam. O preço é de poucas horas atrás: confira na Steam antes de comprar."
    >
      {status === "error" || status === "out" ? (
        <LoadError title="Não foi possível carregar as listas de desejos" onRetry={retry} />
      ) : !data ? (
        <div role="status">
          <span className="sr-only">Carregando as listas de desejos…</span>
          <Skeleton className="h-56" />
        </div>
      ) : (
        <>
          <p
            role="status"
            className="flex items-center gap-2 text-sm text-muted-foreground empty:hidden"
          >
            {state === "running" && (
              <>
                <Spinner aria-hidden />
                Lendo as listas e os preços na Steam…
              </>
            )}
            {state === "failed" &&
              "A Steam não respondeu a tudo. Abra a página de novo em alguns minutos para completar."}
          </p>
          <Lists data={data} members={members} games={games} reading={state === "running"} />
          {state !== "running" && <Missing people={data.people} members={members} />}
        </>
      )}
    </Section>
  );
}
