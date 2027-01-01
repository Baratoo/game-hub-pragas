"use client";

import { PlayIcon } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { GameLink, gamePath, gameTitle } from "@/components/game-link";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GENRES } from "@/features/games/catalog";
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
import { type ShelfItem, ShopShelf } from "@/features/shop/shop-shelf";
import { playUrl } from "@/lib/links";
import { cn } from "@/lib/utils";

import { type Member, useGroup } from "./data";
import type { SharedGame } from "./family";
import {
  buyText,
  chooseForGroup,
  commonText,
  copiesText,
  experienceText,
  type GroupChoice,
  type GroupGame,
  groupSearches,
  type Person,
  readPeople,
} from "./group";
import { Avatar, ownersText } from "./owners";
import { PlayTogether } from "./play-together";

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

/** Jogo que a família já tem: abre a página dele, e a capa se expande com o mouse. */
export function GameRow<T extends Pick<GroupGame, "appId" | "name" | "imageUrl">>({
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
        <li key={game.appId} className={cn(SHELF_ITEM, "group/game relative flex flex-col gap-2")}>
          <GameCover src={game.imageUrl} className="w-full" />
          <div className="min-w-0 text-sm text-muted-foreground">
            <h3
              className="truncate text-base font-semibold text-foreground"
              title={gameTitle(game)}
            >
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
            {text(game).map((line) => (
              <p key={line} className="line-clamp-2" title={line}>
                {line}
              </p>
            ))}
          </div>
        </li>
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

/** Quem entra na conta, e por que alguém fica de fora. */
function People({ people }: { people: Person[] }) {
  const inside = people.filter(({ tags }) => tags);
  const outside = people.filter(({ tags }) => !tags).map(({ member }) => member);
  return (
    <div className="flex flex-col gap-3">
      <ul aria-label="Quem está na conta" className="flex flex-wrap gap-x-6 gap-y-3">
        {inside.map(({ member }) => (
          <li key={member.steamId} className="flex min-w-0 items-center gap-2 font-semibold">
            <Avatar member={member} className="size-8" />
            <span className="truncate">{member.me ? "Você" : (member.name ?? "Sem nome")}</span>
          </li>
        ))}
      </ul>
      {outside.length > 0 && (
        <p className="max-w-[70ch] text-sm text-pretty text-muted-foreground">
          Fora da conta por enquanto: {ownersText(outside)}. Para entrar, a pessoa precisa usar este
          site e ter pelo menos três jogos com mais de uma hora.
        </p>
      )}
    </div>
  );
}

/** Gosto em comum, próximos jogos, compras e, em área própria, os Jogos Bestas. */
export function GroupSections({ members, games }: { members: Member[]; games: SharedGame[] }) {
  const data = useGroupChoice(members, games);
  const { choice, people, total, now } = data;
  if (data.failed) {
    return <LoadError title="Não foi possível juntar os gostos" onRetry={data.retry} />;
  }
  if (!choice) return <Waiting />;
  const enough = people.filter(({ tags }) => tags).length > 1;
  return (
    <>
      <Section
        id="gosto"
        title="O gosto da família"
        about="Calculado com o que cada um mais joga. Horas, datas e sessões continuam só de cada pessoa."
      >
        <People people={people} />
        {!enough ? (
          <Empty>
            Ainda falta gente para falar em gosto da família. Com duas pessoas ou mais, aparecem
            aqui os gêneros de que todos gostam, o próximo jogo e o que vale comprar.
          </Empty>
        ) : choice.genres.length > 0 ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h3 className="font-semibold">Gêneros de que todos gostam</h3>
            <Tags tags={choice.genres.map((genre) => GENRES[genre] ?? "")} />
          </div>
        ) : (
          <Empty>Nenhum gênero pesa para todos ao mesmo tempo. Os gostos são bem diferentes.</Empty>
        )}
      </Section>

      <Section
        id="em-comum"
        title="Jogos em comum"
        about="Mais de uma pessoa tem ou já jogou por mais de uma hora."
      >
        {choice.common.length > 0 ? (
          <GameRow
            label="Jogos em comum"
            games={choice.common}
            text={(game) => [commonText(game, total)]}
          />
        ) : (
          <Empty>Nenhum jogo em comum até agora.</Empty>
        )}
      </Section>

      {enough && (
        <Section
          id="proximos"
          title="Próximos para jogar"
          about="A família já tem e combinam com todos. Não precisa comprar nada."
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
          {choice.next.length > 0 ? (
            <GameRow
              label="Próximos para jogar"
              games={choice.next}
              text={(game) => [copiesText(game), experienceText(game)]}
            />
          ) : (
            <Empty>Nenhum jogo da família combina com todos agora.</Empty>
          )}
        </Section>
      )}

      {enough && (
        <Section
          id="comprar"
          title="Jogos bons para comprar"
          about="Só jogos que a Steam deixa compartilhar na família e que ninguém de vocês tem. Cada cópia serve a uma pessoa por vez."
        >
          {choice.buy.length > 0 ? (
            <ShopShelf
              label="Jogos bons para comprar"
              items={storeItems(choice.buy, now, (game) => buyText(game, choice.genres))}
            />
          ) : data.storeFailed ? (
            <StoreFailed />
          ) : (
            <Empty>Nada na loja combina com todos agora. As listas mudam ao longo do dia.</Empty>
          )}
        </Section>
      )}

      <PlayTogether people={people} games={games} />

      <Silly choice={choice.silly} failed={data.sillyFailed} now={now} />
    </>
  );
}

const ratingText = ({ reviews }: ShopGame) =>
  reviews ? `${reviews.positive}% de avaliações positivas` : "";

const Part = ({
  title,
  about,
  children,
}: {
  title: string;
  about?: string;
  children: ReactNode;
}) => (
  <div className="flex min-w-0 flex-col gap-3">
    <div className="flex flex-col gap-1">
      <h3 className="text-lg font-semibold">{title}</h3>
      {about && <p className="max-w-[70ch] text-sm text-pretty text-muted-foreground">{about}</p>}
    </div>
    {children}
  </div>
);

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
  return (
    <Section
      id="bestas"
      title="Jogos Bestas"
      about="Para dar risada junto: engraçados, de festa ou caóticos, sempre com mais de uma pessoa. Os que combinam com vocês vêm primeiro."
    >
      <div className="flex flex-col gap-8">
        <Part title="A família já tem">
          {ours.length > 0 ? (
            <GameRow
              label="Jogos Bestas da família"
              games={ours}
              text={(game) => [copiesText(game), experienceText(game)]}
            />
          ) : (
            <Empty>A família ainda não tem nenhum. Veja os da loja, logo abaixo.</Empty>
          )}
        </Part>
        <Part
          title="Jogos Bestas para comprar"
          about="A Steam deixa compartilhar na família, mas cada cópia serve a uma pessoa por vez. Para jogar junto, cada um precisa da sua."
        >
          {buy.length > 0 ? (
            <ShopShelf label="Jogos Bestas para comprar" items={storeItems(buy, now, ratingText)} />
          ) : failed ? (
            <StoreFailed />
          ) : (
            <Empty>Nenhum jogo novo deste tipo na loja agora.</Empty>
          )}
        </Part>
        {free.length > 0 && (
          <Part title="De graça" about="Cada um baixa o seu, sem depender da família.">
            <ShopShelf label="Jogos Bestas de graça" items={storeItems(free, now, ratingText)} />
          </Part>
        )}
      </div>
    </Section>
  );
}
