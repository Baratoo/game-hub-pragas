"use client";

import { GameLink } from "@/components/game-link";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadError } from "@/features/history/messages";
import { useDiscover } from "@/features/home/discover";
import { Shelf, StoreCard } from "@/features/home/shelf";
import { Section } from "@/features/shell/page";

/** Uma fileira para cada jogo que a pessoa zerou ou jogou há pouco. */
export function Similar() {
  const { data, status, retry } = useDiscover();
  if (status === "loading") {
    return (
      <div role="status">
        <span className="sr-only">Carregando jogos parecidos…</span>
        <Skeleton className="h-52" />
      </div>
    );
  }
  if (!data) return <LoadError title="Os jogos parecidos não carregaram" onRetry={retry} />;
  if (data.recommended.length === 0) return null;
  return (
    <Section
      id="parecidos"
      title="Parecidos com os seus jogos"
      about={
        data.recommended.some(({ because }) => because.finished)
          ? "Os mesmos gêneros dos jogos que você zerou."
          : "Os mesmos gêneros do que você mais joga ultimamente."
      }
    >
      <div className="flex flex-col gap-6">
        {data.recommended.map(({ because, games }) => (
          <div key={because.appId} className="flex min-w-0 flex-col gap-3">
            <h3 className="text-muted-foreground">
              Porque você {because.finished ? "zerou" : "jogou"}{" "}
              <span className="relative inline-block font-semibold text-foreground">
                <GameLink game={because} />
              </span>
            </h3>
            <Shelf label={`Parecidos com ${because.name}`}>
              {games.map((game) => (
                <StoreCard key={game.appId} game={game}>
                  <span className="text-muted-foreground">
                    {game.positive}% de avaliações positivas
                  </span>
                </StoreCard>
              ))}
            </Shelf>
          </div>
        ))}
      </div>
    </Section>
  );
}
