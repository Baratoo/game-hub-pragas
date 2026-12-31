"use client";

import { ArrowLeftIcon, PlayIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { gameTitle } from "@/components/game-link";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatDuration, formatHours } from "@/features/history/format";
import { LoadError, SignedOut } from "@/features/history/messages";
import { SessionMonths } from "@/features/history/session-months";
import { PeriodActivity, PeriodToggle } from "@/features/history/period-activity";
import { inPeriod, type Period, summarize } from "@/features/history/stats";
import { Page, Section } from "@/features/shell/page";
import type { PlaySession } from "@/lib/api";
import { playUrl } from "@/lib/links";
import { cn } from "@/lib/utils";

import type { Game } from "./catalog";
import { eventKey, EventText } from "./events";
import { formatSize } from "./format-size";
import { GameChoices } from "./game-card";
import type { LocalEvent } from "./types";
import { useCatalog } from "./use-catalog";

const LICENSE = {
  own: "Licença sua",
  family: "Licença da família",
  unknown: "Dono da licença não comprovado",
};
const lengthOf = (session: PlaySession) => session.endedAt - session.startedAt;

/** Com uma casa decimal: arredondar 1 h 38 min para 2 h enganaria. */
const averageOf = (seconds: number) =>
  seconds < 3600
    ? formatDuration(seconds)
    : `${(seconds / 3600).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h`;

function BackLink() {
  return (
    <Link
      href="/jogos"
      prefetch={false}
      className={buttonVariants({ variant: "ghost", className: "-ml-3.5 self-start" })}
    >
      <ArrowLeftIcon aria-hidden data-icon="inline-start" />
      Todos os jogos
    </Link>
  );
}

function Hero({ game }: { game: Game }) {
  return (
    <div className="flex flex-col gap-3">
      <BackLink />
      <div className="flex flex-col overflow-hidden rounded-lg bg-card lg:flex-row lg:items-center">
        <GameCover
          src={game.imageUrl}
          priority
          className="w-full rounded-none lg:w-2/5 xl:w-[28.75rem]"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-5 sm:p-6 xl:px-10">
          <h1 className="text-3xl leading-none type-title wrap-break-word xl:text-5xl">
            {gameTitle(game)}
          </h1>
          <p className="text-muted-foreground lg:text-lg">
            {game.lastPlayedAt
              ? `Última vez em ${formatDate(game.lastPlayedAt)}`
              : "Sem data da última vez"}
          </p>
          <div className="flex flex-wrap items-start gap-3 pt-2">
            <a href={playUrl(game.appId)} className={buttonVariants({ size: "lg" })}>
              <PlayIcon aria-hidden />
              Jogar<span className="sr-only"> {gameTitle(game)} pela Steam</span>
            </a>
            {game.canChoose && <GameChoices game={game} className="w-56" />}
          </div>
        </div>
      </div>
    </div>
  );
}

function Fact({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="flex flex-col gap-1 border-t pt-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl leading-tight type-title">{value}</dd>
      <dd className="text-sm text-muted-foreground">{note}</dd>
    </div>
  );
}

function Facts({ game, sessions }: { game: Game; sessions: PlaySession[] }) {
  const first = sessions.at(-1);
  const longest = sessions.reduce<PlaySession | undefined>(
    (best, session) => (!best || lengthOf(session) > lengthOf(best) ? session : best),
    undefined,
  );
  return (
    <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-3">
      <Fact
        label="Total na Steam"
        value={
          game.steamSeconds === null
            ? "Não informado"
            : game.steamSeconds === 0
              ? "0 min"
              : formatDuration(game.steamSeconds)
        }
        note={
          game.steamSeconds === null
            ? "A Steam não guardou o total no computador"
            : sessions.length > 0
              ? "Já inclui o tempo das sessões"
              : "Lido da Steam no seu computador"
        }
      />
      {first && (
        <Fact
          label="Primeira sessão registrada"
          value={formatDate(first.startedAt)}
          note="Pode ter havido outras antes, sem registro"
        />
      )}
      {longest && (
        <Fact
          label="Maior sessão"
          value={formatDuration(lengthOf(longest))}
          note={`Em ${formatDate(longest.startedAt)}`}
        />
      )}
    </dl>
  );
}

function Activity({ sessions }: { sessions: PlaySession[] }) {
  const [period, setPeriod] = useState<Period>("all");
  const [now] = useState(() => new Date());
  const selected = useMemo(() => inPeriod(sessions, period, now), [sessions, period, now]);
  const total = summarize(selected);
  return (
    <Section
      id="atividade"
      title="Atividade"
      action={
        <PeriodToggle
          label="Período dos números e do gráfico"
          period={period}
          onChange={setPeriod}
        />
      }
    >
      <PeriodActivity
        sessions={selected}
        period={period}
        now={now}
        indicators={[
          [formatHours(total.seconds), "em sessões"],
          [total.sessions.toLocaleString("pt-BR"), total.sessions === 1 ? "sessão" : "sessões"],
          [averageOf(total.seconds / Math.max(1, total.sessions)), "por sessão, em média"],
        ]}
      />
    </Section>
  );
}

function SideList({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Section id={id} title={title} className="gap-3">
      <ul className="flex flex-col gap-4">{children}</ul>
    </Section>
  );
}

function Computer({ game, events }: { game: Game; events: LocalEvent[] }) {
  const { installed, workshop, family } = game;
  return (
    <>
      <SideList id="instalacao" title="No computador">
        {installed.length === 0 && (
          <li className="text-sm text-muted-foreground">Não está instalado agora.</li>
        )}
        {installed.map((item) => (
          <li key={item.computer} className="text-sm">
            <p className="font-semibold wrap-anywhere">
              Instalado em {item.computer}, {formatSize(item.sizeBytes)}
            </p>
            <p className="text-muted-foreground">{LICENSE[item.license ?? "unknown"]}</p>
          </li>
        ))}
        {workshop && (
          <li className="text-sm">
            <p className="font-semibold">
              {workshop.items === 1
                ? "1 item da Oficina instalado"
                : `${workshop.items} itens da Oficina instalados`}
            </p>
            <p className="text-muted-foreground">Instalado não significa que foi usado</p>
          </li>
        )}
        {family && (
          <li className="text-sm">
            <p className="font-semibold">Aberto com a licença da família</p>
            <p className="text-muted-foreground">Último uso em {formatDate(family.lastUsedAt)}</p>
          </li>
        )}
      </SideList>
      {events.length > 0 && (
        <SideList id="instalacoes" title="Instalações">
          {events.map((event) => (
            <li key={eventKey(event)}>
              <EventText event={event} />
            </li>
          ))}
        </SideList>
      )}
    </>
  );
}

function Loaded({
  game,
  sessions,
  events,
}: {
  game: Game;
  sessions: PlaySession[];
  events: LocalEvent[];
}) {
  const name = gameTitle(game);
  useEffect(() => {
    document.title = `${name} | Game Hub Pragas`;
  }, [name]);
  const played = sessions.length > 0;
  return (
    <Page title={<Hero game={game} />}>
      <Facts game={game} sessions={sessions} />
      {played && <Activity sessions={sessions} />}
      <div
        className={cn(
          "grid items-start gap-10",
          played && "xl:grid-cols-[minmax(0,1fr)_18rem] xl:gap-14",
        )}
      >
        {played ? (
          <Section id="sessoes" title="Sessões">
            <SessionMonths sessions={sessions} showGame={false} />
          </Section>
        ) : (
          <p className="max-w-prose text-muted-foreground">
            Nenhuma sessão com data e hora deste jogo. A Steam só guarda as mais recentes; as
            próximas serão registradas pelo coletor.
          </p>
        )}
        <div className="flex min-w-0 flex-col gap-10 max-xl:order-first">
          <Computer game={game} events={events} />
        </div>
      </div>
    </Page>
  );
}

export function GameDetails() {
  const appId = Number(useSearchParams().get("id"));
  const { games, events, sessions, signedOut, failed, retry } = useCatalog();
  const game = games?.find((item) => item.appId === appId);
  const own = useMemo(
    () => sessions.filter((session) => session.appId === appId),
    [sessions, appId],
  );

  if (signedOut) {
    return (
      <Page title="Jogo">
        <SignedOut />
      </Page>
    );
  }
  if (failed) {
    return (
      <Page title="Jogo">
        <LoadError title="Não foi possível carregar o jogo" onRetry={retry} />
      </Page>
    );
  }
  if (!games) {
    return (
      <Page title={<BackLink />}>
        <div role="status" className="flex flex-col gap-8">
          <span className="sr-only">Carregando jogo…</span>
          <Skeleton className="h-52" />
          <Skeleton className="h-24" />
          <Skeleton className="h-72" />
        </div>
      </Page>
    );
  }
  if (!game) {
    return (
      <Page title="Jogo não encontrado" about="Não há registro deste jogo na sua conta.">
        <Link
          href="/jogos"
          prefetch={false}
          className={buttonVariants({ size: "lg", className: "self-start" })}
        >
          Ver todos os jogos
        </Link>
      </Page>
    );
  }
  return (
    <Loaded
      key={appId}
      game={game}
      sessions={own}
      events={events.filter((event) => event.appId === appId)}
    />
  );
}
