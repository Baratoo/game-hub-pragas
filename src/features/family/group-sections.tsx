"use client";

import { PlayIcon } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { GameLink, gamePath, gameTitle } from "@/components/game-link";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GENRES } from "@/features/games/catalog";
import { GameMenu } from "@/features/games/game-menu";
import { useLibrary } from "@/features/games/library";
import { LoadError } from "@/features/history/messages";
import { Shelf, SHELF_ITEM } from "@/features/home/shelf";
import { Showcase, Tags } from "@/features/home/showcase";
import { Section } from "@/features/shell/page";
import {
  type ShopGame,
  useDeals,
  useNew,
  useSearches,
  useSilly,
  useTop,
} from "@/features/shop/data";
import { PriceTag } from "@/features/shop/price";
import type { ShelfItem } from "@/features/shop/shop-shelf";
import { WishMark } from "@/features/wishes/wish-mark";
import { playUrl } from "@/lib/links";
import { cn } from "@/lib/utils";

import { type Member, useGroup, useWishlist } from "./data";
import { memberName, type SharedGame, summarizeFamily } from "./family";
import {
  buyText,
  chooseForGroup,
  commonText,
  copiesText,
  experienceText,
  type GroupChoice,
  groupSearches,
  type Person,
  playsTogether,
  readPeople,
} from "./group";
import { Avatar, ownersText } from "./owners";
import { PlayTogether } from "./play-together";
import { Purchases } from "./purchases";
import { GroupTabs, StoreTile, Tiles } from "./tiles";

/** Espera o que muda a escolha: as fileiras não podem trocar diante da pessoa. */
export function useGroupChoice(members: Member[], games: SharedGame[]) {
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const group = useGroup();
  const library = useLibrary();
  const deals = useDeals();
  const fresh = useNew();
  const top = useTop();
  const silly = useSilly();

  const people = useMemo(() => readPeople(group.data ?? { people: [], games: [] }, members), [
    group.data,
    members,
  ]); // prettier-ignore
  const pairs = useMemo(() => (group.data ? groupSearches(people) : null), [group.data, people]);
  const found = useSearches(pairs);
  const waiting = [library, deals, fresh, top, silly].some(({ status }) => status === "loading");
  const choice = useMemo(
    () =>
      !group.data || waiting || !found
        ? null
        : chooseForGroup({
            group: group.data,
            people,
            games,
            store: [
              ...found,
              ...(deals.data?.games ?? []),
              ...(fresh.data?.games ?? []),
              ...(top.data?.games ?? []),
            ],
            silly: silly.data?.games ?? [],
            known: library.data?.games ?? [],
            removed: library.data?.removed ?? [],
            now,
          }),
    [group.data, waiting, found, people, games, deals, fresh, top, silly, library, now],
  );
  return {
    choice,
    people,
    /** Membros com conta no site. */
    total: group.data?.people.length ?? 0,
    failed: group.status === "error" || group.status === "out",
    retry: group.retry,
    /** Sem nenhuma lista da loja, a falta de sugestões é falha, e não gosto. */
    storeFailed: [deals, fresh, top].every(({ data }) => !data),
    sillyFailed: !silly.data,
    now,
  };
}

const Waiting = () => (
  <div role="status" className="flex flex-col gap-10">
    <span className="sr-only">Juntando os gostos da família…</span>
    <Skeleton className="h-16 max-w-xl" />
    <Skeleton className="h-56" />
    <Skeleton className="h-56" />
  </div>
);
const Empty = ({ children }: { children: ReactNode }) => (
  <p className="max-w-[70ch] text-pretty text-muted-foreground">{children}</p>
);

type Tile = { appId: number; name: string | null; imageUrl: string | null };

/** Jogo que a família já tem: abre a página dele, e a capa se expande com o mouse. */
export const GameTile = ({
  game,
  text,
  className,
}: {
  game: Tile;
  text: string[];
  className?: string;
}) => (
  <GameMenu game={game} className={cn("group/game flex min-w-0 flex-col gap-2", className)}>
    <div className="relative">
      <GameCover src={game.imageUrl} className="w-full" />
      <WishMark appId={game.appId} className="absolute bottom-2 left-2" />
    </div>
    <div className="min-w-0 text-sm text-muted-foreground">
      <h3 className="truncate text-base font-semibold text-foreground" title={gameTitle(game)}>
        <Showcase
          game={game}
          href={gamePath(game.appId)}
          action={
            <a href={playUrl(game.appId)} className={buttonVariants()}>
              <PlayIcon aria-hidden />
              Jogar
            </a>
          }
        >
          <GameLink game={game} />
        </Showcase>
      </h3>
      {text.map((line) => (
        <p key={line} className="line-clamp-2" title={line}>
          {line}
        </p>
      ))}
    </div>
  </GameMenu>
);

/** Os mesmos jogos em uma fileira, no Início. */
export function GameRow<T extends Tile>({
  label,
  games,
  text,
}: {
  label: string;
  games: T[];
  text: (game: T) => string[];
}) {
  return (
    <Shelf label={label}>
      {games.map((game) => (
        <GameTile key={game.appId} game={game} text={text(game)} className={SHELF_ITEM} />
      ))}
    </Shelf>
  );
}

export const storeItems = (games: ShopGame[], now: number, note: (game: ShopGame) => string) =>
  games.map((game): ShelfItem => ({
    game,
    price: <PriceTag game={game} now={now} />,
    note: (
      <span className="line-clamp-2 text-muted-foreground" title={note(game)}>
        {note(game)}
      </span>
    ),
  }));

const StoreFailed = () => (
  <Empty>A loja da Steam não respondeu. Espere alguns minutos e abra a página de novo.</Empty>
);

const Figure = ({ label, value }: { label: string; value: number }) => (
  <div className="flex flex-col-reverse">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="text-2xl leading-tight type-title tabular-nums">
      {value.toLocaleString("pt-BR")}
    </dd>
  </div>
);

/** Quem participa, do que o grupo gosta e quanto já jogaram, em um bloco só. */
function Overview({
  people,
  games,
  choice,
}: {
  people: Person[];
  games: SharedGame[];
  choice: GroupChoice;
}) {
  const inside = people.filter(({ tags }) => tags);
  const outside = people.filter(({ tags }) => !tags).map(({ member }) => member);
  const { totals, genres } = choice;
  return (
    <Section
      id="visao-geral"
      title="Visão geral"
      about="Horas, datas e sessões continuam só de cada pessoa."
    >
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 flex-col gap-4">
          <ul aria-label="Quem está na conta" className="flex flex-wrap gap-x-6 gap-y-3">
            {inside.map(({ member }) => (
              <li key={member.steamId} className="flex min-w-0 items-center gap-2 font-semibold">
                <Avatar member={member} className="size-8" />
                <span className="truncate">{memberName(member)}</span>
              </li>
            ))}
          </ul>
          {inside.length < 2 ? (
            <Empty>
              Ainda falta gente para falar em gosto da família. Com duas pessoas ou mais, aparecem
              aqui os gêneros de que todos gostam, e mais abaixo o que vale jogar e comprar.
            </Empty>
          ) : genres.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h3 className="text-sm text-muted-foreground">Todos gostam de</h3>
              <Tags tags={genres.map((genre) => GENRES[genre] ?? "")} />
            </div>
          ) : (
            <Empty>
              Nenhum gênero pesa para todos ao mesmo tempo. Os gostos são bem diferentes.
            </Empty>
          )}
          {outside.length > 0 && (
            <p className="max-w-[70ch] text-sm text-pretty text-muted-foreground">
              Fora da conta por enquanto: {ownersText(outside)}. Para entrar, a pessoa precisa usar
              este site e ter pelo menos três jogos com mais de uma hora.
            </p>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-x-10 gap-y-4 self-start sm:grid-cols-4">
          <Figure label="Compartilhados" value={summarizeFamily(games).shared} />
          <Figure label="Em comum" value={totals.common} />
          <Figure label="Zerados por alguém" value={totals.finished} />
          <Figure label="Ninguém jogou" value={totals.unplayed} />
        </dl>
      </div>
    </Section>
  );
}

const COMMON_SHOWN = 6;
const idsOf = (games: { appId: number }[]) => new Set(games.map(({ appId }) => appId));

/** A página Família: quem somos, o que temos em comum, o que jogar, o que comprar e os Jogos Bestas. */
export function GroupSections({ members, games }: { members: Member[]; games: SharedGame[] }) {
  const data = useGroupChoice(members, games);
  const wishlist = useWishlist().data?.games;
  const { choice, people, total, now } = data;
  const shown = useMemo(
    () => idsOf(choice ? [...choice.common.slice(0, COMMON_SHOWN), ...choice.silly.ours] : []),
    [choice],
  );
  const [buyTogether, suggestions] = useMemo(() => {
    const wanted = new Set(wishlist?.map(({ game }) => game.appId));
    // O que alguém já quer aparece só em "Próximas compras", com o nome de quem quer.
    const free = choice?.buy.filter(({ appId }) => !wanted.has(appId)) ?? [];
    return [free.filter(playsTogether), free.filter((game) => !playsTogether(game))];
  }, [choice, wishlist]);
  if (data.failed) {
    return <LoadError title="Não foi possível juntar os gostos" onRetry={data.retry} />;
  }
  if (!choice) return <Waiting />;
  const failed = data.storeFailed ? <StoreFailed /> : undefined;
  return (
    <>
      <Overview people={people} games={games} choice={choice} />

      <Section
        id="em-comum"
        title="Jogos em comum"
        about="Mais de uma pessoa tem ou já jogou por mais de uma hora."
        action={
          <Link
            href="/biblioteca?familia=compartilhados"
            prefetch={false}
            className={buttonVariants({ variant: "secondary" })}
          >
            Ver na Biblioteca
          </Link>
        }
      >
        {choice.common.length > 0 ? (
          <Tiles label="Jogos em comum">
            {choice.common.map((game) => (
              <GameTile
                key={game.appId}
                game={game}
                text={[
                  commonText(game, total),
                  ...(game.owners.length > 0 ? [copiesText(game)] : []),
                ]}
              />
            ))}
          </Tiles>
        ) : (
          <Empty>Nenhum jogo em comum até agora.</Empty>
        )}
      </Section>

      <PlayTogether
        people={people}
        games={games}
        shown={shown}
        turns={choice.next}
        buy={buyTogether}
        why={(game) => buyText(game, choice.genres)}
        failed={failed}
        now={now}
      />

      <Purchases
        members={members}
        games={games}
        suggestions={suggestions}
        genres={choice.genres}
        failed={failed}
        now={now}
      />

      <Silly choice={choice.silly} failed={data.sillyFailed} now={now} />
    </>
  );
}

const ratingText = ({ reviews }: ShopGame) =>
  reviews ? [`${reviews.positive}% de avaliações positivas`] : [];

/** Uma seção só: estes jogos não se misturam com as recomendações de cima. */
function Silly({
  choice: { ours, buy, free },
  failed,
  now,
}: {
  choice: GroupChoice["silly"];
  failed: boolean;
  now: number;
}) {
  const store = (label: string, list: ShopGame[]) =>
    list.length > 0 ? (
      <Tiles label={label}>
        {list.map((game) => (
          <StoreTile key={game.appId} game={game} now={now} text={ratingText(game)} />
        ))}
      </Tiles>
    ) : failed ? (
      <StoreFailed />
    ) : (
      <Empty>Nenhum jogo novo deste tipo na loja agora.</Empty>
    );
  return (
    <Section
      id="bestas"
      title="Jogos Bestas"
      about="Para dar risada junto: engraçados, de festa ou caóticos, sempre com mais de uma pessoa."
    >
      <GroupTabs
        label="Jogos Bestas"
        items={[
          {
            id: "ours",
            label: "A família já tem",
            count: ours.length,
            content:
              ours.length > 0 ? (
                <Tiles label="Jogos Bestas da família">
                  {ours.map((game) => (
                    <GameTile
                      key={game.appId}
                      game={game}
                      text={[copiesText(game), experienceText(game)]}
                    />
                  ))}
                </Tiles>
              ) : (
                <Empty>A família ainda não tem nenhum. Veja os da loja, na aba ao lado.</Empty>
              ),
          },
          {
            id: "buy",
            label: "Para comprar",
            count: buy.length,
            content: (
              <>
                <p className="max-w-[70ch] text-sm text-pretty text-muted-foreground">
                  Cada cópia serve a uma pessoa por vez. Para jogar junto, cada um precisa da sua.
                </p>
                {store("Jogos Bestas para comprar", buy)}
              </>
            ),
          },
          {
            id: "free",
            label: "De graça",
            count: free.length,
            content: store("Jogos Bestas de graça", free),
          },
        ]}
      />
    </Section>
  );
}
