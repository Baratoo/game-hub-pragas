"use client";

import {
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

import { GameCover } from "@/components/game-cover";
import { Skeleton } from "@/components/ui/skeleton";
import { measure, Shelf, SHELF_ITEM } from "@/features/home/shelf";
import { Tags, Trailer, useStoreDetails } from "@/features/home/showcase";
import { useTouchPreview } from "@/features/home/touch-preview";
import { storeUrl } from "@/lib/links";
import { GameMenu } from "@/features/games/game-menu";
import { WishMark } from "@/features/wishes/wish-mark";
import { cn } from "@/lib/utils";

import type { ShopGame } from "./data";
import { SteamLink } from "./steam-link";

export type ShelfItem = {
  game: ShopGame;
  price: ReactNode;
  /** Motivo ou avaliação, embaixo do preço. */
  note?: ReactNode;
  /** Posição no ranking. */
  rank?: number;
};

// Os mesmos tempos da prévia do Início.
const OPEN_DELAY = 350;
/** Com uma prévia já aberta, a pessoa está comparando: a próxima vem logo. */
const SWITCH_DELAY = 150;
const CLOSE_DELAY = 100;

type Opened = {
  index: number;
  /** Primeira capa à vista e quantas são: só elas mudam de largura. */
  first: number;
  count: number;
  wide: number;
  narrow: number;
  height: number;
  scrollLeft: number;
};

/**
 * Reparte a largura da fileira: a capa aberta ocupa duas vagas e as outras à vista dividem o resto.
 * A soma não muda, então nada sai da fileira nem do lugar, e o mouse continua sobre a mesma capa.
 */
function plan(list: HTMLElement, index: number): Opened | null {
  const size = measure(list);
  // Com uma capa por vez não há para onde crescer: vale só o link, como no toque.
  if (!size || size.perPage < 2) return null;
  const { pitch, gap, perPage } = size;
  const first = Math.round(list.scrollLeft / pitch);
  const count = Math.min(perPage, list.children.length - first);
  if (index < first || index >= first + count) return null;
  const item = pitch - gap;
  const wide = perPage === 2 ? item * 1.55 : item * 2 + gap;
  const free = perPage * pitch - gap - wide - (count - 1) * gap;
  return {
    index,
    first,
    count,
    wide,
    narrow: count > 1 ? Math.min(item, free / (count - 1)) : item,
    // A altura exata: arredondar moveria a página abaixo.
    height: list.getBoundingClientRect().height,
    scrollLeft: list.scrollLeft,
  };
}

/**
 * O foco do teclado pode parar a fileira entre duas capas. Alinha antes de abrir, e diz se precisou.
 */
function align(list: HTMLElement, index: number) {
  const size = measure(list);
  if (!size || size.perPage < 2) return false;
  const { pitch, perPage } = size;
  const near = Math.round(list.scrollLeft / pitch);
  const first = Math.max(index - perPage + 1, Math.min(near, index));
  const left = Math.min(first * pitch, list.scrollWidth - list.clientWidth);
  if (Math.abs(list.scrollLeft - left) <= 2) return false;
  list.scrollTo({ left });
  return true;
}

/** Trailer e preço de um lado, detalhes do outro: cabe na altura da fileira. */
function Preview({ game, price }: ShelfItem) {
  const details = useStoreDetails(game.appId);
  const facts = [
    details?.developer,
    details?.releasedAt && `lançado em ${new Date(details.releasedAt * 1000).getFullYear()}`,
  ].filter(Boolean);
  const reviews = details?.reviews;
  return (
    <div className="grid h-full grid-cols-2">
      <div className="flex min-w-0 flex-col">
        <div className="relative">
          <Trailer imageUrl={game.imageUrl} sources={details?.trailer ?? []} />
          <WishMark appId={game.appId} className="absolute bottom-2 left-2" />
        </div>
        <div className="flex grow flex-wrap content-center items-center justify-between gap-x-3 gap-y-2 px-3 text-sm">
          {price}
          {/* O link da capa já leva ao mesmo lugar pelo teclado. */}
          <SteamLink game={game} tabIndex={-1} className="relative z-10" />
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-2 overflow-hidden p-3 text-sm">
        <div>
          <p className="line-clamp-2 text-lg leading-tight type-title wrap-break-word">
            <a
              href={storeUrl(game.appId)}
              target="_blank"
              rel="noreferrer"
              tabIndex={-1}
              className="after:absolute after:inset-0"
            >
              {game.name}
            </a>
          </p>
          {facts.length > 0 && (
            <p className="truncate pt-0.5 text-muted-foreground">{facts.join(", ")}</p>
          )}
        </div>
        {details === undefined && (
          <div role="status" className="flex flex-col gap-2">
            <span className="sr-only">Carregando detalhes…</span>
            <Skeleton className="h-6 w-3/4 bg-foreground/10" />
            <Skeleton className="h-16 bg-foreground/10" />
          </div>
        )}
        {details === null && (
          <p className="text-muted-foreground">
            A loja da Steam não tem detalhes deste jogo agora.
          </p>
        )}
        {details && details.tags.length > 0 && (
          // Uma linha só: o gênero que não cabe inteiro não aparece.
          <div className="h-6 shrink-0 overflow-hidden">
            <Tags tags={details.tags} />
          </div>
        )}
        {details?.about && <p className="line-clamp-4 text-pretty">{details.about}</p>}
        {reviews && (
          <p className="mt-auto truncate text-muted-foreground">
            {reviews.positive}% positivas em {reviews.count.toLocaleString("pt-BR")} avaliações
          </p>
        )}
      </div>
    </div>
  );
}

function Card({
  item,
  width,
  open,
  onPoint,
  onLeave,
}: {
  item: ShelfItem;
  /** undefined quando a fileira está em repouso. */
  width: number | undefined;
  open: boolean;
  onPoint: (card: HTMLElement) => void;
  onLeave: () => void;
}) {
  const { game, price, note, rank } = item;
  const touch = useTouchPreview(
    game,
    <SteamLink large game={game} />,
    <>
      {price}
      {note}
    </>,
  );
  // A prévia fica até sumir de vez, com a largura que tinha: o texto não se rearruma no caminho.
  const [kept, setKept] = useState<number | null>(null);
  if (open && width !== undefined && kept !== width) setKept(width);
  return (
    <>
      <GameMenu
        game={game}
        render={
          <li
            style={{ width }}
            onPointerEnter={(event) =>
              event.pointerType === "mouse" && onPoint(event.currentTarget)
            }
            onPointerLeave={onLeave}
            // Com o menu aberto, a prévia não abre por trás dele.
            onContextMenu={onLeave}
            onFocus={(event) => {
              if (!touch.isTouch() && event.target.matches(":focus-visible"))
                onPoint(event.currentTarget);
            }}
          />
        }
        // A margem acompanha a capa vizinha, que encolhe para baixo (em margem, 100% é a largura).
        button="absolute top-0 left-2 z-10 mt-[max(0.5rem,calc((var(--shelf-item)-100%)*215/460+0.5rem))]"
        className={cn(
          SHELF_ITEM,
          // Aberta, ela já se destaca: o contorno da capa ficaria preso em volta do trailer.
          !open && "group/game",
          "relative rounded-sm outline-ring transition-[width] duration-250 ease-out has-[[data-game-link]:focus-visible]:outline-3",
        )}
      >
        <a
          data-game-link
          href={storeUrl(game.appId)}
          target="_blank"
          rel="noreferrer"
          {...touch.link}
          // Na capa aberta, este conteúdo fica por baixo da prévia e não cresce com ela.
          className="group flex max-w-(--shelf-item) flex-col gap-2 rounded-sm outline-none"
        >
          {/* O espaço não encolhe com a capa: nome e preço das vizinhas ficam parados. */}
          <span className="flex h-[calc(var(--shelf-item)*215/460)] items-end">
            <span className="relative w-full">
              <GameCover src={game.imageUrl} className="w-full" />
              <WishMark appId={game.appId} className="absolute bottom-2 left-2" />
            </span>
          </span>
          <span className="flex min-w-0 gap-3 text-sm">
            {rank !== undefined && (
              <span className="text-4xl leading-none type-title text-muted-foreground tabular-nums">
                {rank}
                <span className="sr-only">º lugar: </span>
              </span>
            )}
            <span className="flex min-w-0 flex-1 flex-col">
              <span
                className="truncate text-base font-semibold group-hover:underline"
                title={game.name}
              >
                {game.name}
              </span>
              {price}
              {note}
              <span className="sr-only">Abre a loja da Steam em outra aba</span>
            </span>
          </span>
        </a>
        {kept !== null && (
          <div
            data-slot="shop-preview"
            inert={!open}
            onTransitionEnd={(event) => {
              if (!open && event.target === event.currentTarget) setKept(null);
            }}
            className={cn(
              "absolute inset-0 overflow-hidden rounded-lg bg-popover text-popover-foreground transition-opacity duration-150 ease-out",
              !open && "opacity-0",
            )}
          >
            <div className="h-full" style={{ width: kept }}>
              <Preview {...item} />
            </div>
          </div>
        )}
      </GameMenu>
      {touch.panel}
    </>
  );
}

/**
 * Fileira da Loja. Com o mouse parado ou o foco do teclado, a capa cresce para o lado, com trailer e
 * detalhes, e as vizinhas cedem espaço: nada fica coberto e a altura não muda. A altura mínima é a
 * que a prévia precisa. No toque, a prévia abre em um painel embaixo.
 */
export function ShopShelf({
  label,
  items,
  half,
}: {
  label: string;
  items: ShelfItem[];
  half?: boolean;
}) {
  const [opened, setOpened] = useState<Opened | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** A capa que vai abrir, se o mouse ou o foco continuar nela. */
  const waiting = useRef<HTMLElement | null>(null);

  const cancel = () => {
    clearTimeout(timer.current);
    waiting.current = null;
  };
  const point = (card: HTMLElement) => {
    cancel();
    waiting.current = card;
    const open = () => {
      const list = card.parentElement;
      if (!list) return;
      const index = Array.from(list.children).indexOf(card);
      // Se rolou, o "onScroll" recomeça a espera.
      if (align(list, index)) return;
      waiting.current = null;
      setOpened(plan(list, index));
    };
    timer.current = setTimeout(open, opened ? SWITCH_DELAY : OPEN_DELAY);
  };
  const leave = () => {
    cancel();
    timer.current = setTimeout(() => setOpened(null), CLOSE_DELAY);
  };

  useEffect(() => () => clearTimeout(timer.current), []);
  const isOpen = opened !== null;
  useEffect(() => {
    if (!isOpen) return;
    const close = () => setOpened(null);
    const escape = (event: KeyboardEvent) => event.key === "Escape" && close();
    addEventListener("keydown", escape);
    addEventListener("resize", close);
    return () => {
      removeEventListener("keydown", escape);
      removeEventListener("resize", close);
    };
  }, [isOpen]);

  const widthOf = (index: number) => {
    if (!opened || index < opened.first || index >= opened.first + opened.count) return undefined;
    return index === opened.index ? opened.wide : opened.narrow;
  };
  return (
    <Shelf
      label={label}
      half={half}
      list={{
        className: "min-h-65 overflow-y-hidden",
        // O encaixe da rolagem escolheria outra capa quando as larguras mudam.
        style: opened ? { height: opened.height, scrollSnapType: "none" } : undefined,
        // Entre uma capa e outra, a aberta continua: fechar antes moveria as capas sob o mouse.
        onPointerLeave: (event: PointerEvent) => event.pointerType === "mouse" && leave(),
        onBlur: (event: FocusEvent) => {
          if (!event.currentTarget.contains(event.relatedTarget)) leave();
        },
        onScroll: ({ currentTarget }) => {
          // Ainda rolando até a capa: espera parar para medir.
          if (waiting.current) point(waiting.current);
          setOpened((now) =>
            now && Math.abs(currentTarget.scrollLeft - now.scrollLeft) > 2 ? null : now,
          );
        },
      }}
    >
      {items.map((item, index) => (
        <Card
          key={item.game.appId}
          item={item}
          width={widthOf(index)}
          open={opened?.index === index}
          onPoint={point}
          onLeave={cancel}
        />
      ))}
    </Shelf>
  );
}
