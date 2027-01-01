"use client";

import { LockIcon, TrophyIcon } from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";

import { useFirstImage } from "@/components/use-first-image";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatDate } from "@/features/history/format";
import { LoadError } from "@/features/history/messages";
import { Section } from "@/features/shell/page";
import { cn } from "@/lib/utils";

import { type Game, isNeverPlayed } from "./catalog";
import { ProgressBar } from "./progress-bar";
import { problemText } from "./steam-sync";
import type { AchievementsResponse } from "./types";
import type { GameData } from "./use-game-data";

const ICONS = "https://cdn.akamai.steamstatic.com/steamcommunity/public/images/apps";
const PER_STEP = 60;
const SHOW = { todas: "Todas", sim: "Desbloqueadas", nao: "Pendentes" } as const;

export type Achievement = {
  id: string;
  name: string;
  description: string | null;
  iconUrl: string | null;
  secret: boolean;
  /** % dos jogadores que têm. */
  percent: number | null;
  /** null quando não se sabe se a pessoa tem. */
  unlocked: boolean | null;
  unlockedAt: number | null;
  /** Só sai para quem termina a campanha. */
  ending: boolean;
};

/** Junta a lista do jogo com o que a pessoa desbloqueou. Primeiro as mais novas, depois as comuns. */
export function mergeAchievements(appId: number, data: AchievementsResponse): Achievement[] {
  const mine = new Map(data.player?.unlocked);
  const endings = new Set(data.endings);
  return (data.list ?? [])
    .map(([id, name, description, icon, iconGray, hidden, percent]) => {
      const unlocked = data.player ? mine.has(id) : null;
      const file = unlocked === false ? (iconGray ?? icon) : icon;
      return {
        id,
        name,
        description,
        iconUrl: file && `${ICONS}/${appId}/${file}`,
        secret: hidden === 1 && !unlocked,
        percent,
        unlocked,
        unlockedAt: mine.get(id) ?? null,
        // Da secreta ainda não desbloqueada, nem isto se conta.
        ending: endings.has(id) && !(hidden === 1 && !unlocked),
      };
    })
    .sort(
      (a, b) =>
        Number(b.unlocked) - Number(a.unlocked) ||
        (b.unlockedAt ?? 0) - (a.unlockedAt ?? 0) ||
        (b.percent ?? 0) - (a.percent ?? 0),
    );
}

const percentText = (value: number) =>
  `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

function Icon({ item }: { item: Achievement }) {
  const Missing = item.unlocked === false ? LockIcon : TrophyIcon;
  const [src, next] = useFirstImage([item.iconUrl]);
  return src ? (
    <Image
      src={src}
      alt=""
      width={64}
      height={64}
      unoptimized
      onError={next}
      className="size-14 shrink-0 rounded-sm bg-muted"
    />
  ) : (
    <div className="flex size-14 shrink-0 items-center justify-center rounded-sm bg-muted">
      <Missing aria-hidden className="size-5 text-muted-foreground" />
    </div>
  );
}

export function AchievementRow({ item }: { item: Achievement }) {
  return (
    <li className="flex items-start gap-4 border-t py-4">
      <Icon item={item} />
      <div className="min-w-0 flex-1 text-sm">
        <h3 className="text-base font-semibold wrap-anywhere">{item.name}</h3>
        <p className="text-muted-foreground">
          {item.secret
            ? "Conquista secreta: a descrição aparece quando você desbloquear."
            : (item.description ?? "Sem descrição")}
        </p>
        <p className="flex flex-wrap gap-x-4 pt-1">
          {item.ending && <span className="font-semibold">Fim da campanha</span>}
          {item.unlocked && (
            <span className="text-brand-text">
              {item.unlockedAt
                ? `Desbloqueada em ${formatDate(item.unlockedAt)}`
                : "Desbloqueada, sem data informada"}
            </span>
          )}
          {item.percent !== null && (
            <span className="text-muted-foreground tabular-nums">
              {percentText(item.percent)} dos jogadores têm
            </span>
          )}
        </p>
      </div>
    </li>
  );
}

/** Progresso em palavras e barra. Nada aparece quando a Steam não informou. */
export function AchievementProgress({
  unlocked,
  total,
  className,
}: {
  unlocked: number;
  total: number;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <p>
        <span className="text-2xl type-title">
          {unlocked} de {total}
        </span>{" "}
        <span className="text-muted-foreground">
          desbloqueadas ({Math.floor((unlocked / total) * 100)}%)
        </span>
      </p>
      <ProgressBar value={unlocked / total} className="h-2" />
    </div>
  );
}

function Stats({ stats }: { stats: [string, number][] }) {
  return (
    <Section
      id="numeros"
      title="Números do jogo"
      about="Estatísticas que o próprio jogo publica na Steam."
    >
      <dl className="grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map(([name, value], index) => (
          <div key={index} className="flex justify-between gap-4 border-t py-2.5 text-sm">
            <dt className="wrap-anywhere text-muted-foreground">{name}</dt>
            <dd className="font-semibold tabular-nums">
              {value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function List({ items, known }: { items: Achievement[]; known: boolean }) {
  const [show, setShow] = useState<keyof typeof SHOW>("todas");
  const [limit, setLimit] = useState(PER_STEP);
  const visible = items.filter((item) => show === "todas" || item.unlocked === (show === "sim"));
  return (
    <div className="flex flex-col gap-5">
      {known && (
        <ToggleGroup
          aria-label="Mostrar conquistas"
          variant="outline"
          spacing={0}
          value={[show]}
          onValueChange={([next]) => {
            if (!next) return;
            setShow(next as keyof typeof SHOW);
            setLimit(PER_STEP);
          }}
        >
          {Object.entries(SHOW).map(([key, text]) => (
            <ToggleGroupItem key={key} value={key} className="h-10 px-3.5!">
              {text}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
      {visible.length === 0 ? (
        <p className="text-muted-foreground">
          {show === "sim"
            ? "Nenhuma conquista desbloqueada ainda."
            : "Não falta nenhuma conquista."}
        </p>
      ) : (
        <ul
          aria-label="Conquistas"
          className="grid gap-x-10 xl:grid-cols-2 3xl:grid-cols-3 5xl:grid-cols-4"
        >
          {visible.slice(0, limit).map((item) => (
            <AchievementRow key={item.id} item={item} />
          ))}
        </ul>
      )}
      {visible.length > limit && (
        <Button
          variant="secondary"
          size="lg"
          className="self-start"
          onClick={() => setLimit((current) => current + PER_STEP)}
        >
          Mostrar mais conquistas
        </Button>
      )}
    </div>
  );
}

export function GameAchievements({
  game,
  source,
}: {
  game: Game;
  source: GameData<AchievementsResponse>;
}) {
  const { data, status, retry } = source;
  const items = useMemo(() => (data ? mergeAchievements(game.appId, data) : []), [data, game]);
  if (status === "error") {
    return <LoadError title="Não foi possível carregar as conquistas" onRetry={retry} />;
  }
  if (!data) {
    return (
      <div role="status">
        <span className="sr-only">Carregando conquistas…</span>
        <Skeleton className="h-72" />
      </div>
    );
  }
  const { player } = data;
  const problem = problemText(
    data.problem,
    data.problem === "not_owned" ? "suas conquistas deste jogo" : "suas conquistas neste jogo",
  );
  const total = player?.total ?? 0;
  return (
    <>
      <Section id="conquistas" title="Conquistas">
        {player && total > 0 && (
          <AchievementProgress
            unlocked={player.unlocked.length}
            total={total}
            className="max-w-xl"
          />
        )}
        {problem ? (
          <Alert>
            <AlertDescription className="text-base">
              {problem}
              {player && data.playerCheckedAt
                ? ` Mostrando o que foi lido em ${formatDate(data.playerCheckedAt)}.`
                : ""}
            </AlertDescription>
          </Alert>
        ) : (
          !player &&
          items.length > 0 && (
            <p className="max-w-prose text-muted-foreground">
              {isNeverPlayed(game)
                ? "Você ainda não abriu este jogo. Estas são as conquistas que ele tem."
                : "A Steam não informa tempo seu neste jogo, então não dá para saber quais você tem."}
            </p>
          )
        )}
        {items.length > 0 ? (
          <List items={items} known={player !== null} />
        ) : (
          <p className="text-muted-foreground">
            {data.list ? "Este jogo não tem conquistas na Steam." : "A Steam não enviou a lista."}
          </p>
        )}
      </Section>
      {data.stats && data.stats.length > 0 && <Stats stats={data.stats} />}
    </>
  );
}
