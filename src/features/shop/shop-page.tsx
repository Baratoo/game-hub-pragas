"use client";

import Link from "next/link";
import { type ReactNode, useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useFamily } from "@/features/family/data";
import { isShared, readGames } from "@/features/family/family";
import { useLibrary } from "@/features/games/library";
import { toDate } from "@/features/history/format";
import { LoadError, SignedOut } from "@/features/history/messages";
import { Shelf, StoreCard, StoreShowcase } from "@/features/home/shelf";
import { Page, Section } from "@/features/shell/page";
import { storeUrl } from "@/lib/links";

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
const PickCard = ({ pick, now }: { pick: Pick; now: number }) => {
  const reason = pick.because && reasonText(pick.because, now);
  return (
    <StoreCard game={pick.game} price={<PriceTag game={pick.game} now={now} />}>
      {reason && (
        <span className="line-clamp-2 text-muted-foreground" title={reason}>
          {reason}
        </span>
      )}
    </StoreCard>
  );
};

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
            <Shelf label="Recomendados para você">
              {choice.recommended.map((pick) => (
                <PickCard key={pick.game.appId} pick={pick} now={now} />
              ))}
            </Shelf>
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
          <Shelf label="Ofertas que combinam com você">
            {choice.deals.map((pick) => (
              <PickCard key={pick.game.appId} pick={pick} now={now} />
            ))}
          </Shelf>
        </Section>
      )}
      {choice && choice.deals.length === 0 && deals.data && deals.data.games.length > 0 && (
        <Section
          id="ofertas"
          title="Ofertas da Steam"
          about="As mais procuradas por todos, sem relação com o seu gosto."
        >
          <Shelf label="Ofertas da Steam">
            {unique(deals.data.games)
              .slice(0, TRENDING)
              .map((game) => (
                <StoreCard key={game.appId} game={game} price={status(game)}>
                  <Rating game={game} />
                </StoreCard>
              ))}
          </Shelf>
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
          <Shelf label="Em alta na Steam">
            {unique(fresh.data.games)
              .slice(0, TRENDING)
              .map((game) => (
                <StoreCard key={game.appId} game={game} price={status(game)}>
                  <Rating game={game} />
                </StoreCard>
              ))}
          </Shelf>
        )}
      </Section>

      {choice && choice.discoveries.length > 0 && (
        <Section
          id="descobertas"
          title="Descobertas"
          about="Fora dos gêneros que você costuma jogar, com pelo menos 85% de avaliações positivas."
        >
          <Shelf label="Descobertas">
            {choice.discoveries.map((game) => (
              <StoreCard key={game.appId} game={game} price={<PriceTag game={game} now={now} />}>
                <Rating game={game} />
              </StoreCard>
            ))}
          </Shelf>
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
          <ol className="grid grid-flow-row gap-x-10 gap-y-1 lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-5">
            {unique(top.data.games)
              .slice(0, TOP)
              .map((game, index) => (
                <li
                  key={game.appId}
                  className="group/game relative flex min-w-0 items-center gap-3 py-2 sm:gap-5"
                >
                  <span className="w-8 shrink-0 text-right text-2xl type-title text-muted-foreground tabular-nums">
                    {index + 1}
                  </span>
                  <GameCover src={game.imageUrl} small className="w-28 sm:w-36" />
                  <span className="flex min-w-0 flex-col gap-0.5 text-sm">
                    <StoreShowcase game={game} price={status(game)}>
                      <a
                        data-game-link
                        href={storeUrl(game.appId)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-base font-semibold outline-none after:absolute after:inset-0 after:rounded-sm hover:underline focus-visible:after:ring-3 focus-visible:after:ring-ring"
                      >
                        <span className="block truncate" title={game.name}>
                          {game.name}
                        </span>
                        <span className="sr-only">, abre a loja da Steam em outra aba</span>
                      </a>
                    </StoreShowcase>
                    {status(game)}
                  </span>
                </li>
              ))}
          </ol>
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
