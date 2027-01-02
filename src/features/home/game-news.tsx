"use client";

import { useState } from "react";

import { GameCover } from "@/components/game-cover";
import { gameTitle } from "@/components/game-link";
import { Skeleton } from "@/components/ui/skeleton";
import { GameMenu } from "@/features/games/game-menu";
import { formatAgo } from "@/features/games/steam-sync";
import { LoadError } from "@/features/history/messages";
import { Section } from "@/features/shell/page";
import { createResource } from "@/lib/resource";
import { useSteps } from "@/lib/use-steps";

// Resposta de GET /api/news. Espelha worker/news.ts.
type News = {
  items: {
    appId: number;
    name: string | null;
    imageUrl: string | null;
    title: string;
    url: string;
    at: number;
    /** O estúdio marcou como atualização do jogo. */
    patch: boolean;
  }[];
  pending: number;
};
const [NewsProvider, useNews] = createResource<News>("/news");

function NewsList() {
  const { data, status, retry, refresh } = useNews();
  const state = useSteps("/news", data?.pending ?? 0, refresh);
  const [now] = useState(() => Date.now() / 1000);
  if (status === "error" || status === "out") {
    return <LoadError title="As novidades dos jogos não carregaram" onRetry={retry} />;
  }
  if (!data || (data.items.length === 0 && state === "running")) {
    return (
      <div role="status">
        <span className="sr-only">Carregando as novidades dos seus jogos…</span>
        <Skeleton className="h-56" />
      </div>
    );
  }
  if (data.items.length === 0) {
    return (
      <p className="max-w-[70ch] text-pretty text-muted-foreground">
        {state === "failed"
          ? "A Steam não respondeu. Abra a página de novo em alguns minutos."
          : "Nenhum anúncio dos seus jogos nas últimas semanas."}
      </p>
    );
  }
  return (
    <ul aria-label="Novidades dos seus jogos" className="grid gap-x-10 gap-y-5 lg:grid-cols-2">
      {data.items.map((item) => (
        <GameMenu
          game={item}
          button="absolute top-1 left-1 z-10 size-8"
          key={item.url}
          className="group/game relative flex min-w-0 items-center gap-4"
        >
          <GameCover src={item.imageUrl} small className="w-28 shrink-0 sm:w-36" />
          <div className="min-w-0">
            <h3 className="line-clamp-2 font-semibold wrap-anywhere">
              <a
                data-game-link
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="outline-none after:absolute after:inset-0 after:rounded-sm hover:underline hover:underline-offset-4 focus-visible:after:ring-3 focus-visible:after:ring-ring"
              >
                {item.title}
                <span className="sr-only">. Abre a Steam em outra aba</span>
              </a>
            </h3>
            <p className="truncate text-sm text-muted-foreground" title={gameTitle(item)}>
              {gameTitle(item)}
            </p>
            <p className="text-sm text-muted-foreground">
              {item.patch ? "Atualização" : "Anúncio"}, {formatAgo(item.at, now)}
            </p>
          </div>
        </GameMenu>
      ))}
    </ul>
  );
}

/** O que os estúdios publicaram sobre os jogos que a pessoa está jogando. */
export const GameNews = () => (
  <NewsProvider>
    <Section
      id="novidades-jogos"
      title="Novidades dos seus jogos"
      about="Anúncios dos estúdios na Steam, dos jogos que você jogou nos últimos dois meses, deixou em andamento ou pausou. Muitos só existem em inglês."
    >
      <NewsList />
    </Section>
  </NewsProvider>
);
