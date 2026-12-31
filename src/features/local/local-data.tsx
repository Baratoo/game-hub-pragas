"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useState } from "react";

import { Mascot } from "@/components/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatDate, formatDuration } from "@/features/history/format";
import { api, ApiError } from "@/lib/api";

import type { LocalEvent, LocalGame, LocalResponse } from "./types";

const FIRST_ROWS = 15;

const title = (game: { appId: number; name: string | null }) => game.name ?? `Jogo ${game.appId}`;

function formatSize(bytes: number): string {
  const gigabytes = bytes / 1024 ** 3;
  return gigabytes >= 1
    ? `${gigabytes.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} GB`
    : `${Math.max(1, Math.round(bytes / 1024 ** 2))} MB`;
}

function Section({
  id,
  name,
  about,
  children,
}: Record<"id" | "name" | "about", string> & { children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 border-b border-gold/50 pb-3">
        <h2 id={id} className="text-2xl font-bold tracking-tight">
          {name}
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">{about}</p>
      </div>
      {children}
    </section>
  );
}

function Installed({ games }: { games: LocalGame[] }) {
  const several =
    new Set(games.flatMap((game) => game.installed.map((item) => item.computer))).size > 1;
  return (
    <ul className="divide-y divide-border">
      {games.map((game) => (
        <li key={game.appId} className="flex flex-wrap items-baseline justify-between gap-x-4 py-3">
          <div className="min-w-0 flex-1 basis-52">
            <h3 className="font-semibold wrap-anywhere">{title(game)}</h3>
            {game.installed.map((item) => (
              <p key={item.computer} className="text-sm text-muted-foreground">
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
              <p className="text-sm text-muted-foreground">
                {game.workshop.items === 1
                  ? "1 item da Oficina instalado"
                  : `${game.workshop.items} itens da Oficina instalados`}
              </p>
            )}
          </div>
          <p className="text-muted-foreground tabular-nums">
            {formatSize(Math.max(...game.installed.map((item) => item.sizeBytes)))}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Times({ games }: { games: LocalGame[] }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className="divide-y divide-border">
        {(all ? games : games.slice(0, FIRST_ROWS)).map((game) => (
          <li key={game.appId} className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[1fr_9rem_9rem]">
            <div className="min-w-0">
              <h3 className="font-semibold wrap-anywhere">{title(game)}</h3>
              {game.steamLocal?.lastPlayedAt && (
                <p className="text-sm text-muted-foreground">
                  Última vez em {formatDate(game.steamLocal.lastPlayedAt)}
                </p>
              )}
            </div>
            <p className="flex justify-between gap-3 text-sm text-muted-foreground sm:block">
              Total da Steam{" "}
              <span className="font-semibold text-foreground tabular-nums sm:block sm:text-base">
                {typeof game.steamLocal?.minutes === "number"
                  ? game.steamLocal.minutes === 0
                    ? "0 min"
                    : formatDuration(game.steamLocal.minutes * 60)
                  : "Não informado"}
              </span>
            </p>
            <p className="flex justify-between gap-3 text-sm text-muted-foreground sm:block">
              Em sessões{" "}
              <span className="font-semibold text-gold tabular-nums sm:block sm:text-base">
                {game.collector ? formatDuration(game.collector.seconds) : "Sem registro"}
              </span>
            </p>
          </li>
        ))}
      </ul>
      {!all && games.length > FIRST_ROWS && (
        <Button variant="secondary" size="lg" className="self-start" onClick={() => setAll(true)}>
          Mostrar os {games.length} jogos
        </Button>
      )}
    </>
  );
}

function Events({ events }: { events: LocalEvent[] }) {
  return (
    <ul className="divide-y divide-border">
      {events.map((event) => (
        <li
          key={`${event.at}-${event.appId}-${event.kind}`}
          className="flex flex-wrap items-baseline justify-between gap-x-4 py-3"
        >
          <p className="wrap-anywhere">
            <span className="text-muted-foreground">
              {event.kind === "installed" ? "Instalou" : "Desinstalou"}
            </span>{" "}
            <span className="font-semibold">{title(event)}</span>
          </p>
          <p className="text-sm text-muted-foreground tabular-nums">{formatDate(event.at)}</p>
        </li>
      ))}
    </ul>
  );
}

function Content({ data }: { data: LocalResponse }) {
  const installed = data.games.filter((game) => game.installed.length > 0);
  const times = data.games.filter((game) => game.steamLocal);
  const family = data.games.filter((game) => game.family);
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
          name="Instalados agora"
          about="Lido das bibliotecas da Steam no computador. Item da Oficina instalado não significa que foi usado."
        >
          <Installed games={installed} />
        </Section>
      )}
      {times.length > 0 && (
        <Section
          id="tempo"
          name="Tempo de jogo"
          about="O total é o que a Steam guarda no computador. O tempo em sessões é o que tem data e hora no seu histórico. Um já inclui o outro, por isso não se somam."
        >
          <Times games={times} />
        </Section>
      )}
      {family.length > 0 && (
        <Section
          id="familia"
          name="Jogados pela família Steam"
          about="Jogos que você abriu com a licença de outra pessoa da família."
        >
          <ul className="divide-y divide-border">
            {family.map((game) => (
              <li key={game.appId} className="flex flex-wrap justify-between gap-x-4 py-3">
                <h3 className="font-semibold wrap-anywhere">{title(game)}</h3>
                <p className="text-sm text-muted-foreground tabular-nums">
                  Último uso em {formatDate(game.family!.lastUsedAt)}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {data.events.length > 0 && (
        <Section
          id="movimentacoes"
          name="Instalações recentes"
          about="As 30 últimas instalações e desinstalações anotadas pela Steam no computador."
        >
          <Events events={data.events} />
        </Section>
      )}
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
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-6 py-8 sm:py-12">
      <header className="flex flex-col gap-8">
        <Link
          href="/"
          prefetch={false}
          className="flex items-center gap-3 self-start font-extrabold tracking-tight"
        >
          <Mascot className="size-12" />
          Voltar ao histórico
        </Link>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Dados do computador</h1>
      </header>
      {typeof data === "object" ? (
        <Content data={data} />
      ) : (
        <div role="status" className="flex flex-col items-start gap-4">
          {data === "loading" && <p className="text-muted-foreground">Carregando dados…</p>}
          {data === "out" && (
            <>
              <p>Entre com a Steam para ver seus dados.</p>
              <Link className={buttonVariants({ size: "lg" })} href="/" prefetch={false}>
                Ir para a entrada
              </Link>
            </>
          )}
          {data === "error" && (
            <>
              <p>Não foi possível carregar os dados. Confira a internet e tente de novo.</p>
              <Button
                onClick={() => {
                  setData("loading");
                  void load();
                }}
              >
                Tentar de novo
              </Button>
            </>
          )}
        </div>
      )}
    </main>
  );
}
