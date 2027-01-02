"use client";

import { ArrowLeftIcon, ExternalLinkIcon, PlayIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useState } from "react";

import { GameBanner } from "@/components/game-banner";
import { GameCapsule } from "@/components/game-capsule";
import { gameTitle } from "@/components/game-link";
import { heroImage } from "@/components/steam-image";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { memberName, reasonText } from "@/features/family/family";
import { Avatar, ownersText } from "@/features/family/owners";
import { formatDate, formatDuration, formatHours } from "@/features/history/format";
import { LoadError, SignedOut } from "@/features/history/messages";
import { SessionMonths } from "@/features/history/session-months";
import { PeriodActivity, PeriodToggle } from "@/features/history/period-activity";
import { inPeriod, type Period, summarize } from "@/features/history/stats";
import { Page, Section } from "@/features/shell/page";
import { useFreshSessions } from "@/features/history/use-fresh";
import { useSessions } from "@/features/history/sessions";
import { WishMark } from "@/features/wishes/wish-mark";
import type { PlaySession } from "@/lib/api";
import { playUrl, storeUrl } from "@/lib/links";
import { cn } from "@/lib/utils";

import { type Game, isBorrowable, isNeverPlayed } from "./catalog";
import { eventKey, EventText } from "./events";
import { Fact } from "./fact";
import { formatSize } from "./format-size";
import { GameAbout } from "./game-about";
import {
  AchievementProgress,
  AchievementRow,
  GameAchievements,
  mergeAchievements,
} from "./game-achievements";
import { CampaignNote } from "./finished-question";
import { GameChoices } from "./game-card";
import { placeHref, returnToPlace } from "./library-place";
import { GameMenu, MenuButton } from "./game-menu";
import { StoreGame } from "./store-game";
import type { AchievementsResponse, LocalEvent, StoreResponse } from "./types";
import { useCatalog } from "./use-catalog";
import { type GameData, useGameData } from "./use-game-data";

const TABS = {
  resumo: "Resumo",
  conquistas: "Conquistas",
  sessoes: "Sessões",
  sobre: "Sobre o jogo",
} as const;
type Tab = keyof typeof TABS;
const BANNER = "aspect-460/215 w-full sm:aspect-1920/520 3xl:aspect-1920/420 4xl:aspect-1920/320";
const RECENT_ACHIEVEMENTS = 4;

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

/** Volta aos mesmos filtros e à mesma altura, quando a pessoa veio da Biblioteca. */
function BackLink() {
  const [place] = useState(placeHref);
  return (
    <Link
      href={place ?? "/biblioteca"}
      prefetch={false}
      scroll={place === null}
      onClick={returnToPlace}
      className={buttonVariants({ variant: "ghost", className: "-ml-3.5 self-start" })}
    >
      <ArrowLeftIcon aria-hidden data-icon="inline-start" />
      Biblioteca
    </Link>
  );
}

/** De onde vem o jogo, quando não é da conta ou quando ainda não dá para afirmar. */
function originOf(game: Game) {
  if (game.owned === true) return "Na sua conta Steam";
  if (isBorrowable(game))
    return `Compartilhado pela família, por ${ownersText(game.shared!.owners)}`;
  if (game.family) return "Aberto com a licença da família";
  return game.owned === false ? "Fora da sua conta Steam" : null;
}

function Hero({ game, store }: { game: Game; store: GameData<StoreResponse> }) {
  const banner = store.data?.page?.bannerUrl;
  const origin = originOf(game);
  return (
    <div className="flex flex-col gap-3">
      <BackLink />
      <GameMenu
        game={game}
        details={false}
        button={null}
        render={<div />}
        className="overflow-hidden rounded-lg bg-card"
      >
        {/* O espaço fica reservado enquanto a loja responde: a página não pula. */}
        {store.status === "loading" && <Skeleton className={cn("rounded-none", BANNER)} />}
        {store.status !== "loading" && (
          <GameBanner game={game} sources={[banner, heroImage(game.appId)]} className={BANNER} />
        )}
        <div className="flex gap-4 p-4 sm:gap-6 sm:p-6 lg:px-8">
          <GameCapsule
            game={game}
            priority
            // No computador, a capa sobe sobre o banner: as abas cabem na primeira tela.
            className="relative w-24 self-start sm:w-36 lg:-mt-28 xl:-mt-36 xl:w-44"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <h1 className="text-2xl leading-none type-title wrap-break-word sm:text-3xl xl:text-5xl">
              {gameTitle(game)}
            </h1>
            <p className="text-muted-foreground lg:text-lg">
              {game.lastPlayedAt
                ? `Última vez em ${formatDate(game.lastPlayedAt)}`
                : isNeverPlayed(game)
                  ? "Nunca jogado"
                  : "Sem data da última vez"}
              {origin && <span className="block text-sm lg:text-base">{origin}</span>}
            </p>
            <div className="flex flex-wrap items-start gap-3 pt-1">
              <a href={playUrl(game.appId)} className={buttonVariants({ size: "lg" })}>
                <PlayIcon aria-hidden />
                Jogar<span className="sr-only"> {gameTitle(game)} pela Steam</span>
              </a>
              <a
                href={storeUrl(game.appId)}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: "secondary", size: "lg" })}
              >
                <ExternalLinkIcon aria-hidden data-icon="inline-start" />
                Ver na loja
              </a>
              {game.canChoose && <GameChoices game={game} className="w-56" />}
              <MenuButton always game={game} className="bg-secondary" />
              <WishMark appId={game.appId} className="self-center px-0 text-sm" />
            </div>
            {game.canChoose && <CampaignNote game={game} />}
          </div>
        </div>
      </GameMenu>
    </div>
  );
}

function totalNote(game: Game) {
  if (game.steamSeconds === null) return "Nem a conta nem o computador informam o total";
  if (game.sessions > 0) return "Já inclui o tempo das sessões";
  if (game.steamApi?.minutes == null && game.steamLocal?.minutes == null) {
    return "Lido da Família Steam";
  }
  return game.steamApi?.minutes != null
    ? "Lido da sua conta Steam"
    : "Lido da Steam no seu computador";
}

function Facts({ game, sessions }: { game: Game; sessions: GameSessions }) {
  // Com parte das sessões, a primeira e a maior sairiam erradas.
  const known = sessions.status === "ready" ? sessions.items : [];
  const first = known.at(-1);
  const longest = known.reduce<PlaySession | undefined>(
    (best, session) => (!best || lengthOf(session) > lengthOf(best) ? session : best),
    undefined,
  );
  const recent = game.steamApi?.recentMinutes;
  return (
    <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
      <Fact
        label="Total na Steam"
        value={
          game.steamSeconds === null
            ? "Não informado"
            : game.steamSeconds === 0
              ? "0 min"
              : formatDuration(game.steamSeconds)
        }
        note={totalNote(game)}
      />
      {recent != null && recent > 0 && (
        <Fact
          label="Últimas duas semanas"
          value={formatDuration(recent * 60)}
          note="Contado pela Steam"
        />
      )}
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

/** Progresso e as últimas desbloqueadas. Some quando não há o que afirmar. */
function AchievementSummary({
  game,
  source,
  onOpen,
}: {
  game: Game;
  source: GameData<AchievementsResponse>;
  onOpen: () => void;
}) {
  const player = source.data?.player;
  const progress = player
    ? { unlocked: player.unlocked.length, total: player.total }
    : game.achievements;
  if (!progress || progress.total === 0) return null;
  const recent = (source.data ? mergeAchievements(game.appId, source.data) : [])
    .filter((item) => item.unlockedAt)
    .slice(0, RECENT_ACHIEVEMENTS);
  return (
    <Section
      id="resumo-conquistas"
      title="Conquistas"
      action={
        <Button variant="secondary" onClick={onOpen}>
          Ver todas
        </Button>
      }
    >
      <AchievementProgress {...progress} />
      {recent.length > 0 && (
        <ul aria-label="Últimas conquistas" className="grid gap-x-10 lg:grid-cols-2">
          {recent.map((item) => (
            <AchievementRow key={item.id} item={item} />
          ))}
        </ul>
      )}
    </Section>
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

/** Donos e cópias. Não diz quem está jogando: a Steam não informa isso. */
function FamilyCopies({ shared }: { shared: NonNullable<Game["shared"]> }) {
  const { owners, excluded } = shared;
  return (
    <SideList id="familia" title="Família Steam">
      {owners.map((owner) => (
        <li key={owner.steamId} className="flex items-center gap-3 text-sm">
          <Avatar member={owner} className="size-8" />
          <span className="min-w-0 truncate font-semibold">{memberName(owner)}</span>
        </li>
      ))}
      <li className="text-sm text-muted-foreground">
        {excluded
          ? `${reasonText(excluded)}.`
          : owners.length === 1
            ? "Uma cópia: só uma pessoa joga por vez."
            : `${owners.length} cópias: até ${owners.length} pessoas jogam ao mesmo tempo.`}
      </li>
    </SideList>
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

/** Sessões de um jogo. Chegam depois da página, que não precisa esperar por elas. */
type GameSessions = Omit<ReturnType<typeof useSessions>, "refresh">;

function Sessions({ items, status, retry }: GameSessions) {
  if (status === "out") return <SignedOut />;
  if (status === "error") {
    return (
      <LoadError title="Não foi possível carregar todas as sessões" onRetry={retry}>
        Sem o histórico completo, os números sairiam errados. Confira a internet e tente de novo.
      </LoadError>
    );
  }
  if (status === "loading") {
    return (
      <div role="status">
        <span className="sr-only">Carregando sessões…</span>
        <Skeleton className="h-72" />
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <p className="max-w-prose text-muted-foreground">
        Nenhuma sessão com data e hora deste jogo. A Steam só guarda as mais recentes; as próximas
        serão registradas pelo coletor.
      </p>
    );
  }
  return (
    <>
      <Activity sessions={items} />
      <Section id="sessoes" title="Sessões">
        <SessionMonths sessions={items} />
      </Section>
    </>
  );
}

function Loaded({
  game,
  sessions,
  events,
}: {
  game: Game;
  sessions: GameSessions;
  events: LocalEvent[];
}) {
  const name = gameTitle(game);
  useEffect(() => {
    document.title = `${name} | Game Hub Pragas`;
  }, [name]);
  const params = useSearchParams();
  const asked = params.get("aba") ?? "";
  const [tab, setTab] = useState<Tab>(Object.hasOwn(TABS, asked) ? (asked as Tab) : "resumo");
  const store = useGameData<StoreResponse>(`/games/${game.appId}`);
  const achievements = useGameData<AchievementsResponse>(`/games/${game.appId}/achievements`);

  /** A aba fica no endereço: recarregar ou mandar o link abre no mesmo lugar. */
  function open(next: Tab) {
    setTab(next);
    const query = new URLSearchParams({ id: String(game.appId) });
    if (next !== "resumo") query.set("aba", next);
    window.history.replaceState(null, "", `?${query}`);
  }

  return (
    <Page title={<Hero game={game} store={store} />}>
      <Tabs value={tab} onValueChange={(value) => open(value as Tab)}>
        <TabsList aria-label="Partes da página">
          {Object.entries(TABS).map(([value, label]) => (
            <TabsTrigger key={value} value={value}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="resumo">
          <Facts game={game} sessions={sessions} />
          <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_18rem] xl:gap-14">
            <div className="flex min-w-0 flex-col gap-10 empty:hidden">
              <AchievementSummary
                game={game}
                source={achievements}
                onOpen={() => open("conquistas")}
              />
              {store.data?.page?.description && (
                <Section id="resumo-descricao" title="Sobre o jogo">
                  <p className="max-w-[70ch] text-pretty">{store.data.page.description}</p>
                </Section>
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-10">
              {game.shared && <FamilyCopies shared={game.shared} />}
              <Computer game={game} events={events} />
            </div>
          </div>
        </TabsContent>
        <TabsContent value="conquistas">
          <GameAchievements game={game} source={achievements} />
        </TabsContent>
        <TabsContent value="sessoes">
          <Sessions {...sessions} />
        </TabsContent>
        <TabsContent value="sobre">
          <GameAbout source={store} />
        </TabsContent>
      </Tabs>
    </Page>
  );
}

export function GameDetails() {
  const appId = Number(useSearchParams().get("id"));
  const { games, waiting, events, signedOut, failed, retry } = useCatalog();
  const sessions = useSessions();
  useFreshSessions();
  const game = games?.find((item) => item.appId === appId);
  const own = useMemo(
    () => sessions.items.filter((session) => session.appId === appId),
    [sessions.items, appId],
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
  if (!games || (!game && waiting)) {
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
  // Nem da conta nem da família: pode ser um jogo à venda.
  if (!game) return <StoreGame key={appId} appId={appId} />;
  return (
    <Loaded
      key={appId}
      game={game}
      sessions={{ items: own, status: sessions.status, retry: sessions.retry }}
      events={events.filter((event) => event.appId === appId)}
    />
  );
}
