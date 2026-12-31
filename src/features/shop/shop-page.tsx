"use client";

import Link from "next/link";
import { type ReactNode, useMemo, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useFamily } from "@/features/family/data";
import { isShared, readGames } from "@/features/family/family";
import { useLibrary } from "@/features/games/library";
import { toDate } from "@/features/history/format";
import { LoadError, SignedOut } from "@/features/history/messages";
import { Page, Section } from "@/features/shell/page";

import {
  DealsProvider,
  NewProvider,
  type ShopGame,
  TopProvider,
  useDeals,
  useNew,
  useSearches,
  useTop,
} from "./data";
import { Highlights } from "./highlights";
import { PriceTag } from "./price";
import { type ShelfItem, ShopShelf } from "./shop-shelf";
import { chooseGames, type Pick, readTaste, reasonText, searchesFor } from "./taste";

const TRENDING = 12;
const TOP = 10;

const Loading = ({ label, className }: { label: string; className: string }) => (
  <div role="status">
    <span className="sr-only">{label}</span>
    <Skeleton className={className} />
  </div>
);
const ShelfLoading = () => <Loading label="Carregando jogos…" className="h-60" />;

const Note = ({ children }: { children: ReactNode }) => (
  <span className="text-muted-foreground">{children}</span>
);
const Rating = ({ game }: { game: ShopGame }) =>
  game.reviews && <Note>{game.reviews.positive}% de avaliações positivas</Note>;

/** Espera tudo o que muda a escolha: os destaques não podem trocar diante da pessoa. */
function usePersonal(now: number) {
  const library = useLibrary();
  const family = useFamily();
  const fresh = useNew();
  const deals = useDeals();
  const top = useTop();

  const waiting = [library, family, fresh, deals, top].some(({ status }) => status === "loading");
  const lists = useMemo(
    () => ({
      new: fresh.data?.games ?? [],
      deals: deals.data?.games ?? [],
      top: top.data?.games ?? [],
    }),
    [fresh.data, deals.data, top.data],
  );
  const known = useMemo(
    () => ({
      library: library.data?.games ?? [],
      removed: library.data?.removed ?? [],
      shared: family.data ? readGames(family.data).filter(isShared) : [],
    }),
    [library.data, family.data],
  );
  const taste = useMemo(
    () =>
      waiting ? null : readTaste(known.library, [...lists.deals, ...lists.new, ...lists.top], now),
    [waiting, known, lists, now],
  );
  const pairs = useMemo(() => (waiting ? null : taste ? searchesFor(taste) : []), [waiting, taste]);
  const found = useSearches(pairs);
  const choice = useMemo(
    () => (waiting || !found ? null : chooseGames(taste, { ...lists, found }, known, now)),
    [waiting, found, taste, lists, known, now],
  );
  return { library, known, choice, personal: taste !== null, playing: (taste?.nowShare ?? 0) > 0 };
}

/** Jogo escolhido para a pessoa, com o motivo. */
function pickItem({ game, because }: Pick, now: number): ShelfItem {
  const reason = because && reasonText(because, now);
  return {
    game,
    price: <PriceTag game={game} now={now} />,
    note: reason && (
      <span className="line-clamp-2 text-muted-foreground" title={reason}>
        {reason}
      </span>
    ),
  };
}

function Shop() {
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const { library, known, choice, personal, playing } = usePersonal(now);
  const fresh = useNew();
  const deals = useDeals();
  const top = useTop();

  const mine = useMemo(
    () => ({
      owned: new Set(known.library.filter((game) => game.owned).map(({ appId }) => appId)),
      shared: new Set(known.shared.map(({ appId }) => appId)),
    }),
    [known],
  );
  /** As listas gerais mostram tudo, e avisam o que a pessoa já pode jogar. */
  const status = (game: ShopGame) =>
    mine.owned.has(game.appId) ? (
      <span className="font-semibold">Na sua biblioteca</span>
    ) : mine.shared.has(game.appId) ? (
      <span className="font-semibold">Na sua família</span>
    ) : (
      <PriceTag game={game} now={now} />
    );

  const publicItem = (game: ShopGame): ShelfItem => ({
    game,
    price: status(game),
    note: <Rating game={game} />,
  });

  const lists = [fresh, deals, top];
  const retry = () => lists.filter((list) => list.status === "error").forEach((l) => l.retry());
  const checkedAt = Math.min(...lists.flatMap(({ data }) => data?.checkedAt ?? []));
  const unique = (games: ShopGame[]) => [
    ...new Map(games.map((game) => [game.appId, game])).values(),
  ];

  if (library.status === "out") {
    return (
      <Page title="Loja">
        <SignedOut />
      </Page>
    );
  }
  if (lists.every((list) => list.status === "error")) {
    return (
      <Page title="Loja">
        <LoadError title="A loja da Steam não respondeu" onRetry={retry}>
          Espere alguns minutos e tente de novo. O resto do site continua funcionando.
        </LoadError>
      </Page>
    );
  }
  return (
    <Page title="Loja" hideTitle>
      {!choice ? (
        <Loading label="Escolhendo os destaques…" className="h-96 lg:h-140" />
      ) : (
        choice.banners.length > 0 && (
          <section aria-labelledby="destaques" className="min-w-0">
            <h2 id="destaques" className="sr-only">
              {personal ? "Destaques para você" : "Destaques da Steam"}
            </h2>
            <Highlights banners={choice.banners} now={now} />
          </section>
        )
      )}

      {library.status === "error" ? (
        <LoadError title="Não foi possível carregar seus jogos" onRetry={library.retry}>
          Sem eles, a Loja mostra só o que é igual para todos.
        </LoadError>
      ) : (
        <Section
          id="recomendados"
          title="Recomendados para você"
          about={
            !personal
              ? undefined
              : playing
                ? "Parte vem do que você joga agora, parte do que você sempre gostou."
                : "A partir dos jogos em que você passou mais tempo."
          }
        >
          {!choice ? (
            <ShelfLoading />
          ) : !personal ? (
            <div className="flex flex-col items-start gap-4">
              <p className="max-w-[70ch] text-pretty">
                Ainda não dá para conhecer seu gosto. As sugestões aparecem quando houver pelo menos
                três jogos com uma hora jogada, favoritos ou marcados como “Quero jogar”.
              </p>
              <Link
                href="/biblioteca"
                prefetch={false}
                className={buttonVariants({ variant: "secondary" })}
              >
                Ver a biblioteca
              </Link>
            </div>
          ) : choice.recommended.length > 0 ? (
            <ShopShelf
              label="Recomendados para você"
              items={choice.recommended.map((pick) => pickItem(pick, now))}
            />
          ) : (
            <p>Nenhum jogo novo combina com você agora. Tente de novo mais tarde.</p>
          )}
        </Section>
      )}

      {choice && choice.deals.length > 0 && (
        <Section
          id="ofertas"
          title="Ofertas que combinam com você"
          about="Descontos de agora na Steam, em jogos que você ainda não tem."
        >
          <ShopShelf
            label="Ofertas que combinam com você"
            items={choice.deals.map((pick) => pickItem(pick, now))}
          />
        </Section>
      )}
      {choice && choice.deals.length === 0 && deals.data && deals.data.games.length > 0 && (
        <Section
          id="ofertas"
          title="Ofertas da Steam"
          about="As mais procuradas por todos, sem relação com o seu gosto."
        >
          <ShopShelf
            label="Ofertas da Steam"
            items={unique(deals.data.games).slice(0, TRENDING).map(publicItem)}
          />
        </Section>
      )}

      <Section
        id="em-alta"
        title="Em alta na Steam"
        about="Lançamentos dos últimos três meses mais procurados. A lista é igual para todos."
      >
        {fresh.status === "loading" && <ShelfLoading />}
        {fresh.status === "error" && (
          <LoadError title="A lista não carregou" onRetry={fresh.retry} />
        )}
        {fresh.data && (
          <ShopShelf
            label="Em alta na Steam"
            items={unique(fresh.data.games).slice(0, TRENDING).map(publicItem)}
          />
        )}
      </Section>

      {choice && choice.discoveries.length > 0 && (
        <Section
          id="descobertas"
          title="Descobertas"
          about="Fora dos gêneros que você costuma jogar, com pelo menos 85% de avaliações positivas."
        >
          <ShopShelf label="Descobertas" items={choice.discoveries.map(publicItem)} />
        </Section>
      )}

      <Section
        id="mais-vendidos"
        title="Mais vendidos"
        about="Ranking da semana na Steam do Brasil."
      >
        {top.status === "loading" && <ShelfLoading />}
        {top.status === "error" && <LoadError title="A lista não carregou" onRetry={top.retry} />}
        {top.data && (
          <ShopShelf
            label="Mais vendidos"
            items={unique(top.data.games)
              .slice(0, TOP)
              .map((game, index) => ({ game, price: status(game), rank: index + 1 }))}
          />
        )}
      </Section>

      {Number.isFinite(checkedAt) && (
        <p className="text-sm text-muted-foreground">
          Preços em reais, lidos da Steam a partir de{" "}
          {toDate(checkedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}. O
          valor final é o da loja da Steam. Este site não tem vínculo com a Valve.
        </p>
      )}
    </Page>
  );
}

/** O que jogar em seguida: escolhas para a pessoa e o que está em alta para todos. */
export const ShopPage = () => (
  <NewProvider>
    <DealsProvider>
      <TopProvider>
        <Shop />
      </TopProvider>
    </DealsProvider>
  </NewProvider>
);
