"use client";

import { PlayIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { GameCapsule } from "@/components/game-capsule";
import { GameLink, gameTitle } from "@/components/game-link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccount } from "@/features/account/account";
import { CollectorNotice } from "@/features/account/collector-notice";
import { Fact } from "@/features/games/fact";
import { SELECT_CLASS } from "@/features/games/game-card";
import { formatDate, formatHours } from "@/features/history/format";
import { LoadError, SignedOut } from "@/features/history/messages";
import { Page, Section } from "@/features/shell/page";
import { collectorState } from "@/lib/collector";
import { playUrl } from "@/lib/links";
import { cn } from "@/lib/utils";

import { type FamilyResponse, type Member, useFamily } from "./data";
import {
  type FamilyView,
  INITIAL_VIEW,
  isShared,
  memberName,
  ORDERS,
  readGames,
  readView,
  reasonText,
  selectGames,
  type SharedGame,
  SHOW,
  summarizeFamily,
  writeView,
} from "./family";
import { Avatar, Owners } from "./owners";

const GAMES_PER_STEP = 60;
const FIRST_COVERS = 8;
/** O coletor confirma a leitura uma vez por dia. Mais que isto é sinal de que parou. */
const STALE = 4 * 24 * 60 * 60;
const GRID =
  "grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 xl:gap-x-5 2xl:grid-cols-7 3xl:grid-cols-9 4xl:grid-cols-12 5xl:grid-cols-14";

const number = (value: number) => value.toLocaleString("pt-BR");
const plural = (count: number, one: string, many: string) =>
  `${number(count)} ${count === 1 ? one : many}`;

/** Como conectar. O QR Code só existe no coletor: o site nunca vê a sessão da Steam. */
function HowToConnect() {
  const ready = collectorState(useAccount().me.devices, "family") === "ready";
  return (
    <Section id="conectar" title="Falta conectar a família">
      <CollectorNotice need="family" />
      <div className="flex max-w-prose flex-col gap-4 text-muted-foreground">
        <p>
          Se alguém da sua família Steam já conectou, os jogos aparecem aqui sozinhos. Senão, basta
          uma pessoa fazer isto uma vez:
        </p>
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-foreground">
          {!ready && <li>Instale ou atualize o coletor, como no aviso acima.</li>}
          <li>
            Clique com o botão direito no ícone do coletor, perto do relógio, e escolha “Conectar a
            Família Steam”.
          </li>
          <li>No celular, abra o aplicativo da Steam, toque no escudo e leia o QR Code.</li>
        </ol>
        <p>A sessão fica só no seu computador. Este site recebe apenas a lista de jogos.</p>
      </div>
    </Section>
  );
}

function Members({
  members,
  total,
  selected,
  onSelect,
}: {
  members: Member[];
  total: ReturnType<typeof summarizeFamily>;
  selected: string;
  onSelect: (steamId: string) => void;
}) {
  return (
    <Section
      id="membros"
      title="Membros"
      about="Escolha uma pessoa para ver só os jogos que ela tem. Exclusivo é o que ninguém mais da família tem."
    >
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {members.map((member) => {
          const count = total.byOwner.get(member.steamId) ?? { shared: 0, only: 0 };
          const active = selected === member.steamId;
          return (
            <li key={member.steamId}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(active ? "" : member.steamId)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border border-transparent bg-card p-3 text-left transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring pointer-fine:hover:bg-secondary",
                  active && "border-brand-text bg-secondary",
                )}
              >
                <Avatar member={member} className="size-12 rounded-md text-lg" />
                <span className="min-w-0 text-sm text-muted-foreground">
                  <span className="block truncate text-base font-semibold text-foreground">
                    {member.name ?? "Sem nome"}
                    {member.me && (
                      <span className="font-normal text-muted-foreground"> (você)</span>
                    )}
                  </span>
                  <span className="block truncate">
                    {plural(count.shared, "jogo", "jogos")},{" "}
                    {plural(count.only, "exclusivo", "exclusivos")}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function FamilyCard({ game, priority }: { game: SharedGame; priority: boolean }) {
  const title = gameTitle(game);
  return (
    <li className="group/game relative flex min-w-0 flex-col gap-2">
      <GameCapsule game={game} priority={priority} className="w-full" />
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm text-muted-foreground">
          <h3 className="truncate text-base font-semibold text-foreground" title={title}>
            <GameLink game={game} />
          </h3>
          {game.minutes !== null && (
            <p className="truncate">
              {game.minutes > 0 ? `${formatHours(game.minutes * 60)} jogadas` : "Nunca jogado"}
            </p>
          )}
        </div>
        {(isShared(game) || game.mine) && (
          <a
            href={playUrl(game.appId)}
            aria-label={`Jogar ${title}`}
            title="Jogar pela Steam"
            className={buttonVariants({
              variant: "secondary",
              size: "icon-lg",
              className: "relative z-10",
            })}
          >
            <PlayIcon aria-hidden />
          </a>
        )}
      </div>
      <div className="flex flex-col gap-1 text-sm text-muted-foreground">
        {game.lastPlayedAt && <p className="truncate">Última: {formatDate(game.lastPlayedAt)}</p>}
        <Owners owners={game.owners} />
        {!isShared(game) && <p>{reasonText(game.excluded)}</p>}
      </div>
    </li>
  );
}

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value as T)}
      className={cn(SELECT_CLASS, "h-10 max-sm:flex-1")}
    >
      {(Object.entries(options) as [T, string][]).map(([key, text]) => (
        <option key={key} value={key}>
          {text}
        </option>
      ))}
    </select>
  );
}

function Loaded({ data }: { data: FamilyResponse & { family: object } }) {
  const params = useSearchParams();
  const [view, setView] = useState<FamilyView>(() => readView(new URLSearchParams(params)));
  const [limit, setLimit] = useState(GAMES_PER_STEP);
  const [now] = useState(() => Date.now() / 1000);
  const games = useMemo(() => readGames(data), [data]);
  const total = useMemo(() => summarizeFamily(games), [games]);
  const found = useMemo(() => selectGames(games, view), [games, view]);
  const { members, observedAt } = data.family;
  const owner = members.find((member) => member.steamId === view.owner);

  /** Fica no endereço: voltar da página de um jogo mostra a mesma lista. */
  function change(part: Partial<FamilyView>) {
    const next = { ...view, ...part };
    setView(next);
    setLimit(GAMES_PER_STEP);
    const query = writeView(next);
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }

  return (
    <>
      {now - observedAt > STALE && (
        <Alert>
          <AlertDescription className="text-base">
            A última leitura foi em {formatDate(observedAt)}. Abra o coletor no computador onde a
            família foi conectada; se ele pedir, leia um novo QR Code.
          </AlertDescription>
        </Alert>
      )}
      <dl className="grid grid-cols-2 gap-x-5 gap-y-6 lg:grid-cols-4 lg:gap-x-8">
        <Fact
          label="Jogos compartilhados"
          value={number(total.shared)}
          note={plural(total.copies, "cópia somando todos", "cópias somando todos")}
        />
        <Fact
          label="Que você não tem"
          value={number(total.borrowed)}
          note="Dá para jogar pela família"
        />
        <Fact
          label="Com mais de uma cópia"
          value={number(total.repeated)}
          note="Dá para jogar ao mesmo tempo"
        />
        <Fact
          label="Não compartilhados"
          value={number(total.blocked)}
          note="A distribuidora ou a Steam não permite"
        />
      </dl>
      <Members
        members={members}
        total={total}
        selected={view.owner}
        onSelect={(steamId) => change({ owner: steamId })}
      />
      <Section
        id="jogos-da-familia"
        title={owner ? `Jogos de ${memberName(owner)}` : "Biblioteca da família"}
        about="Quem pode jogar agora depende da Steam: uma cópia em uso só fica livre quando a pessoa fecha o jogo."
      >
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="search"
            name="busca"
            aria-label="Buscar jogo da família"
            placeholder="Buscar jogo…"
            autoComplete="off"
            spellCheck={false}
            value={view.search}
            onChange={(event) => change({ search: event.target.value })}
            className="h-10 sm:w-80"
          />
          <Choice
            label="Mostrar"
            options={SHOW}
            value={view.show}
            onChange={(show) => change({ show })}
          />
          <Choice
            label="Ordenar por"
            options={ORDERS}
            value={view.order}
            onChange={(order) => change({ order })}
          />
          {writeView({ ...view, order: INITIAL_VIEW.order }) !== "" && (
            <Button
              variant="ghost"
              size="lg"
              onClick={() => change({ ...INITIAL_VIEW, order: view.order })}
            >
              Limpar filtros
            </Button>
          )}
          <p role="status" className="ml-auto text-sm text-muted-foreground tabular-nums">
            {plural(found.length, "jogo", "jogos")}
          </p>
        </div>
        {found.length === 0 ? (
          <p className="text-muted-foreground">
            Nenhum jogo encontrado. Mude a busca ou os filtros.
          </p>
        ) : (
          <ul aria-label="Jogos da família" className={GRID}>
            {found.slice(0, limit).map((game, index) => (
              <FamilyCard key={game.appId} game={game} priority={index < FIRST_COVERS} />
            ))}
          </ul>
        )}
        {found.length > limit && (
          <Button
            variant="secondary"
            size="lg"
            className="self-start"
            onClick={() => setLimit((current) => current + GAMES_PER_STEP)}
          >
            Mostrar mais jogos
          </Button>
        )}
      </Section>
    </>
  );
}

export function FamilyPage() {
  const { data, status, retry } = useFamily();
  const family = data?.family;
  return (
    <Page title="Família Steam" about={family?.name}>
      {status === "out" && <SignedOut />}
      {status === "error" && (
        <LoadError title="Não foi possível carregar a família" onRetry={retry} />
      )}
      {status === "loading" && (
        <div role="status" className="flex flex-col gap-8">
          <span className="sr-only">Carregando a família…</span>
          <Skeleton className="h-24" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-18.5 rounded-lg" />
            ))}
          </div>
          <div className={GRID}>
            {Array.from({ length: 7 }, (_, index) => (
              <Skeleton key={index} className="aspect-2/3 rounded-sm" />
            ))}
          </div>
        </div>
      )}
      {status === "ready" &&
        (data && family ? <Loaded data={{ ...data, family }} /> : <HowToConnect />)}
    </Page>
  );
}
