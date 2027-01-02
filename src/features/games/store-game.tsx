"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { GameBanner } from "@/components/game-banner";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadError } from "@/features/history/messages";
import { Tags, useStoreDetails } from "@/features/home/showcase";
import { Page } from "@/features/shell/page";
import type { ShopGame } from "@/features/shop/data";
import { PriceTag } from "@/features/shop/price";
import { SteamLink } from "@/features/shop/steam-link";
import { useWishes } from "@/features/wishes/data";
import { WishMark } from "@/features/wishes/wish-mark";
import { lowestText, offerText } from "@/features/wishes/wishes";
import { api, ApiError } from "@/lib/api";

import { GameMenu, MenuButton } from "./game-menu";

const BANNER = "aspect-460/215 w-full sm:aspect-1920/520 3xl:aspect-1920/420 4xl:aspect-1920/320";

const Missing = () => (
  <Page
    title="Jogo não encontrado"
    about="Não há registro deste jogo na sua conta, na sua família nem na loja da Steam."
  >
    <Link
      href="/biblioteca"
      prefetch={false}
      className={buttonVariants({ size: "lg", className: "self-start" })}
    >
      Ver a biblioteca
    </Link>
  </Page>
);

function Sold({ game }: { game: ShopGame }) {
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const details = useStoreDetails(game.appId);
  const wish = useWishes().byId.get(game.appId);
  useEffect(() => {
    document.title = `${game.name} | Game Hub Pragas`;
  }, [game.name]);
  const facts = [
    details?.developer,
    game.reviews &&
      `${game.reviews.positive}% positivas em ${game.reviews.count.toLocaleString("pt-BR")} avaliações`,
  ].filter(Boolean);
  const lowest = wish && lowestText(wish, now);
  return (
    <Page
      title={
        <GameMenu
          game={game}
          details={false}
          button={null}
          render={<div />}
          className="overflow-hidden rounded-lg bg-card"
        >
          <GameBanner game={game} sources={[game.bannerUrl]} className={BANNER} />
          <div className="flex flex-col gap-4 p-4 sm:p-6 lg:px-8">
            <h1 className="text-2xl leading-none type-title wrap-break-word sm:text-3xl xl:text-5xl">
              {game.name}
            </h1>
            {facts.length > 0 && <p className="text-muted-foreground">{facts.join(", ")}</p>}
            <PriceTag game={game} now={now} large />
            {wish && (
              <p className="text-sm text-muted-foreground">
                {offerText(wish, now)}
                {lowest && <span className="block">{lowest}</span>}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <SteamLink game={game} large />
              <MenuButton always game={game} className="bg-secondary" />
              <WishMark appId={game.appId} className="px-0 text-sm" />
            </div>
          </div>
        </GameMenu>
      }
    >
      {details === undefined ? (
        <Skeleton className="h-24 max-w-[70ch]" />
      ) : (
        details && (
          <div className="flex flex-col gap-4">
            <Tags tags={details.tags} />
            {details.about && <p className="max-w-[70ch] text-pretty">{details.about}</p>}
          </div>
        )
      )}
    </Page>
  );
}

/** Página de um jogo que a pessoa ainda não tem: o que é, quanto custa e a lista de desejos. */
export function StoreGame({ appId }: { appId: number }) {
  const [state, setState] = useState<ShopGame | "loading" | "missing" | "error">(
    Number.isInteger(appId) && appId > 0 ? "loading" : "missing",
  );
  const load = useCallback(
    () =>
      api<ShopGame>(`/shop/game/${appId}`).then(setState, (error: unknown) =>
        setState(error instanceof ApiError && error.status === 404 ? "missing" : "error"),
      ),
    [appId],
  );
  const wanted = state === "loading";
  useEffect(() => {
    if (wanted) void load();
  }, [wanted, load]);

  if (state === "missing") return <Missing />;
  if (state === "loading") {
    return (
      <Page title="Jogo" hideTitle>
        <div role="status">
          <span className="sr-only">Carregando jogo…</span>
          <Skeleton className="h-96" />
        </div>
      </Page>
    );
  }
  if (state === "error") {
    return (
      <Page title="Jogo">
        <LoadError title="A loja da Steam não respondeu" onRetry={() => setState("loading")} />
      </Page>
    );
  }
  return <Sold game={state} />;
}
