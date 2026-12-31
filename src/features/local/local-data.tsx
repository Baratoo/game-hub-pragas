"use client";

import { useCallback, useEffect, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatDuration } from "@/features/history/format";
import { LoadError } from "@/features/history/messages";
import { Page, Section } from "@/features/shell/page";
import { api, ApiError, loginPath } from "@/lib/api";

import type { LocalEvent, LocalGame, LocalResponse } from "./types";

const FIRST_ROWS = 15;

const title = (game: { appId: number; name: string | null }) => game.name ?? `Jogo ${game.appId}`;

function formatSize(bytes: number): string {
  const gigabytes = bytes / 1024 ** 3;
  return gigabytes >= 1
    ? `${gigabytes.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} GB`
    : `${Math.max(1, Math.round(bytes / 1024 ** 2))} MB`;
}

function Installed({ games }: { games: LocalGame[] }) {
  const several =
    new Set(games.flatMap((game) => game.installed.map((item) => item.computer))).size > 1;
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6">
      {games.map((game) => (
        <li key={game.appId} className="flex min-w-0 flex-col gap-2">
          <GameCover src={game.imageUrl} className="w-full" />
          <div className="text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="truncate font-semibold" title={title(game)}>
                {title(game)}
              </h3>
              <p className="shrink-0 text-muted-foreground tabular-nums">
                {formatSize(Math.max(...game.installed.map((item) => item.sizeBytes)))}
              </p>
            </div>
            {game.installed.map((item) => (
              <p key={item.computer} className="text-muted-foreground">
                {[
                  several && item.computer,
                  item.license === "family" && "Licença da família",
                  item.license === null && "Dono da licença não comprovado",
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            ))}
            {game.workshop && (
              <p className="text-muted-foreground">
                {game.workshop.items === 1
                  ? "1 item da Oficina instalado"
                  : `${game.workshop.items} itens da Oficina instalados`}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function steamTotal(game: LocalGame): string {
  const minutes = game.steamLocal?.minutes;
  if (typeof minutes !== "number") return "Não informado";
  return minutes === 0 ? "0 min" : formatDuration(minutes * 60);
}

function Times({ games }: { games: LocalGame[] }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <table className="w-full text-left max-sm:text-sm">
        <thead className="text-sm text-muted-foreground">
          <tr className="border-b">
            <th scope="col" className="w-full pb-2 font-normal">
              Jogo
            </th>
            <th scope="col" className="pb-2 pl-3 text-right font-normal whitespace-nowrap">
              Total da Steam
            </th>
            <th scope="col" className="pb-2 pl-3 text-right font-normal whitespace-nowrap">
              Em sessões
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {(all ? games : games.slice(0, FIRST_ROWS)).map((game) => (
            <tr key={game.appId}>
              <th scope="row" className="py-2.5 font-normal">
                <div className="flex items-center gap-4">
                  <GameCover src={game.imageUrl} className="w-24 max-sm:hidden" />
                  <div className="min-w-0">
                    <p className="line-clamp-2 font-semibold wrap-anywhere">{title(game)}</p>
                    {game.steamLocal?.lastPlayedAt && (
                      <p className="text-sm text-muted-foreground">
                        <span className="max-sm:hidden">Última vez em </span>
                        {formatDate(game.steamLocal.lastPlayedAt)}
                      </p>
                    )}
                  </div>
                </div>
              </th>
              <td className="py-2.5 pl-3 text-right font-semibold whitespace-nowrap tabular-nums">
                {steamTotal(game)}
              </td>
              <td className="py-2.5 pl-3 text-right whitespace-nowrap text-muted-foreground tabular-nums">
                {game.collector ? formatDuration(game.collector.seconds) : "Sem registro"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!all && games.length > FIRST_ROWS && (
        <Button variant="secondary" size="lg" className="self-start" onClick={() => setAll(true)}>
          Mostrar os {games.length} jogos
        </Button>
      )}
    </>
  );
}

function Events({ events, covers }: { events: LocalEvent[]; covers: Map<number, string | null> }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul>
        {(all ? events : events.slice(0, 8)).map((event) => (
          <li
            key={`${event.at}-${event.appId}-${event.kind}`}
            className="flex items-center gap-3 py-2"
          >
            <GameCover src={covers.get(event.appId) ?? null} className="w-20" />
            <div className="min-w-0 text-sm">
              <p className="line-clamp-2 wrap-anywhere">
                {event.kind === "installed" ? "Instalou" : "Desinstalou"}{" "}
                <span className="font-semibold">{title(event)}</span>
              </p>
              <p className="text-muted-foreground">{formatDate(event.at)}</p>
            </div>
          </li>
        ))}
      </ul>
      {!all && events.length > 8 && (
        <Button variant="secondary" className="self-start" onClick={() => setAll(true)}>
          Mostrar as {events.length} instalações
        </Button>
      )}
    </>
  );
}

function Content({ data }: { data: LocalResponse }) {
  const installed = data.games.filter((game) => game.installed.length > 0);
  const times = data.games.filter((game) => game.steamLocal);
  const family = data.games.filter((game) => game.family);
  const covers = new Map(data.games.map((game) => [game.appId, game.imageUrl]));
  if (data.games.length === 0 && data.events.length === 0) {
    return (
      <p className="max-w-prose text-muted-foreground">
        Nada recebido ainda. Estes dados chegam pelo coletor a partir da versão 0.2.0, alguns
        minutos depois de conectar o computador.
      </p>
    );
  }
  return (
    <>
      {installed.length > 0 && (
        <Section
          id="instalados"
          title="Instalados agora"
          about="Lido das bibliotecas da Steam no computador. Item da Oficina instalado não significa que foi usado."
        >
          <Installed games={installed} />
        </Section>
      )}
      <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-14">
        {times.length > 0 && (
          <Section
            id="tempo"
            title="Tempo de jogo"
            about="O total é o que a Steam guarda no computador. O tempo em sessões é o que tem data e hora no seu histórico. Um já inclui o outro, por isso não se somam."
          >
            <Times games={times} />
          </Section>
        )}
        <div className="flex min-w-0 flex-col gap-10">
          {data.events.length > 0 && (
            <Section
              id="movimentacoes"
              title="Instalações recentes"
              about="As 30 últimas instalações e desinstalações anotadas pela Steam no computador."
            >
              <Events events={data.events} covers={covers} />
            </Section>
          )}
          {family.length > 0 && (
            <Section
              id="familia"
              title="Jogados pela família Steam"
              about="Jogos que você abriu com a licença de outra pessoa da família."
            >
              <ul>
                {family.map((game) => (
                  <li key={game.appId} className="flex items-center gap-3 py-2">
                    <GameCover src={game.imageUrl} className="w-20" />
                    <div className="min-w-0 text-sm">
                      <p className="line-clamp-2 font-semibold wrap-anywhere">{title(game)}</p>
                      <p className="text-muted-foreground">
                        Último uso em {formatDate(game.family!.lastUsedAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      </div>
    </>
  );
}

export function LocalData() {
  const [data, setData] = useState<LocalResponse | "loading" | "error" | "out">("loading");
  const load = useCallback(
    () =>
      api<LocalResponse>("/local").then(setData, (error: unknown) =>
        setData(error instanceof ApiError && error.status === 401 ? "out" : "error"),
      ),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Page title="Biblioteca">
      {typeof data === "object" && <Content data={data} />}
      {data === "loading" && (
        <div role="status" className="flex flex-col gap-8">
          <span className="sr-only">Carregando dados…</span>
          <Skeleton className="h-64" />
          <Skeleton className="h-96" />
        </div>
      )}
      {data === "out" && (
        <div role="status" className="flex flex-col items-start gap-4">
          <p>Sua entrada venceu. Entre com a Steam para ver seus dados.</p>
          <a className={buttonVariants({ size: "lg" })} href={loginPath()}>
            Entrar com a Steam
          </a>
        </div>
      )}
      {data === "error" && (
        <LoadError
          title="Não foi possível carregar os dados"
          onRetry={() => {
            setData("loading");
            void load();
          }}
        />
      )}
    </Page>
  );
}
