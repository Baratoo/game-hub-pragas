"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  Children,
  type ComponentProps,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { GameCover } from "@/components/game-cover";
import { buttonVariants } from "@/components/ui/button";
import { storeUrl } from "@/lib/links";
import { GameMenu } from "@/features/games/game-menu";
import { WishMark } from "@/features/wishes/wish-mark";
import { cn } from "@/lib/utils";

import { Showcase } from "./showcase";
import { useTouchPreview } from "./touch-preview";

/** Largura que faz caber um número inteiro de capas. No celular, a próxima aparece um pouco. */
export const SHELF_ITEM = "w-(--shelf-item) shrink-0 snap-start";

/**
 * Quantas capas cabem por página e quanto rolar para chegar à próxima. Usa as medidas do CSS, e não
 * as das capas: na Loja, elas mudam de largura enquanto uma prévia está aberta.
 */
export function measure(list: HTMLElement) {
  const style = getComputedStyle(list);
  const count = Number(style.getPropertyValue("--shelf-count"));
  if (list.children.length < 2 || !count) return null;
  const gap = parseFloat(style.columnGap);
  const inner = list.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const pitch = (inner + gap) / count;
  // A última capa da página não precisa do espaço depois dela. O 1 absorve arredondamento.
  const perPage = Math.max(1, Math.floor((list.clientWidth + gap + 1) / pitch));
  return {
    pitch,
    gap,
    perPage,
    step: perPage * pitch,
    pages: Math.ceil(list.children.length / perPage),
  };
}

/**
 * Fileira de capas em páginas, com setas. Também desliza com o dedo e acompanha o teclado.
 * A folga em volta deixa o contorno do foco aparecer, e o "relative" da lista prende nela os
 * textos para leitor de tela.
 */
export function Shelf({
  label,
  list: { className, onScroll, ...props } = {},
  half = false,
  children,
}: {
  label: string;
  /** Em meia página cabem duas capas, e as setas ficam embaixo: ao lado, cairiam sobre a outra metade. */
  half?: boolean;
  /** Extras da lista, para quem precisa reagir ao mouse sobre a fileira inteira. */
  list?: Omit<ComponentProps<"ul">, "ref" | "id" | "aria-label" | "children">;
  children: ReactNode;
}) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const [{ page, pages }, setPosition] = useState({ page: 0, pages: 1 });
  const count = Children.count(children);

  const update = useCallback(() => {
    const element = list.current;
    if (!element) return;
    const size = measure(element);
    const last = (size?.pages ?? 1) - 1;
    const atEnd = element.scrollLeft + element.clientWidth >= element.scrollWidth - 2;
    // A última página pode ser mais curta que as outras.
    const near = size ? Math.min(Math.round(element.scrollLeft / size.step), last) : 0;
    const next = atEnd && element.scrollLeft > 2 ? last : near;
    setPosition((now) =>
      now.page === next && now.pages === last + 1 ? now : { page: next, pages: last + 1 },
    );
  }, []);

  useEffect(() => {
    if (!list.current) return;
    const observer = new ResizeObserver(update);
    observer.observe(list.current);
    return () => observer.disconnect();
  }, [update, count]);

  const arrow = (direction: 1 | -1) => {
    const ended = direction === 1 ? page >= pages - 1 : page <= 0;
    const Icon = direction === 1 ? ChevronRightIcon : ChevronLeftIcon;
    const go = () => {
      const size = list.current && measure(list.current);
      if (size && !ended) list.current?.scrollTo({ left: (page + direction) * size.step });
    };
    return (
      <button
        type="button"
        aria-controls={id}
        // Continua no lugar no fim da fileira, para não tirar o foco de quem usa o teclado.
        aria-disabled={ended}
        aria-label={`${direction === 1 ? "Avançar" : "Voltar"}: ${label}`}
        onClick={go}
        className={cn(
          "flex size-10 items-center justify-center rounded-sm transition-[background-color,scale] duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring",
          ended
            ? "cursor-default text-muted-foreground/40"
            : "hover:bg-secondary motion-safe:active:scale-[0.97]",
          // No computador, as setas ficam nas margens da página, na altura das capas.
          !half && "lg:absolute lg:top-0 lg:h-[calc(var(--shelf-item)*215/460)] lg:w-9",
          !half && (direction === 1 ? "lg:-right-10" : "lg:-left-10"),
        )}
      >
        <Icon aria-hidden className={cn("size-6", !half && "lg:size-9")} />
      </button>
    );
  };

  return (
    <div className="@container relative min-w-0">
      <div
        className={cn(
          "[--shelf-count:1.25] [--shelf-item:calc((100cqw-(var(--shelf-count)-1)*1.25rem)/var(--shelf-count))] sm:[--shelf-count:2]",
          !half &&
            "md:[--shelf-count:3] xl:[--shelf-count:4] 2xl:[--shelf-count:5] 3xl:[--shelf-count:6] 4xl:[--shelf-count:8] 5xl:[--shelf-count:10]",
        )}
      >
        <ul
          id={id}
          ref={list}
          aria-label={label}
          {...props}
          onScroll={(event) => {
            update();
            onScroll?.(event);
          }}
          className={cn(
            "relative -m-1 flex snap-x snap-mandatory scroll-px-1 [scrollbar-width:none] gap-5 overflow-x-auto overscroll-x-contain p-1 motion-safe:scroll-smooth",
            className,
          )}
        >
          {children}
        </ul>
        {pages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-3">
            {arrow(-1)}
            <p className="flex gap-1.5">
              <span className="sr-only">
                Página {page + 1} de {pages}
              </span>
              {Array.from({ length: pages }, (_, index) => (
                <span
                  key={index}
                  aria-hidden
                  className={cn(
                    "h-1.5 w-3 rounded-full sm:w-4",
                    index === page ? "bg-foreground" : "bg-foreground/25",
                  )}
                />
              ))}
            </p>
            {arrow(1)}
          </div>
        )}
      </div>
    </div>
  );
}

/** Jogo que a pessoa ainda não tem: leva à página dele na loja. */
export function StoreCard({
  game,
  className = SHELF_ITEM,
  children,
}: {
  game: { appId: number; name: string; imageUrl: string; free?: boolean };
  /** Fora de uma fileira, a grade dá a largura. */
  className?: string;
  /** Linhas embaixo do nome: avaliação, preço ou motivo. */
  children: ReactNode;
}) {
  const action = (
    <a href={storeUrl(game.appId)} target="_blank" rel="noreferrer" className={buttonVariants()}>
      Ver na Steam
    </a>
  );
  const touch = useTouchPreview(game, action, children);
  return (
    <>
      <GameMenu game={game} className={cn("group/game min-w-0", className)}>
        <Showcase game={game} href={storeUrl(game.appId)} external action={action}>
          <a
            data-game-link
            {...touch.link}
            href={storeUrl(game.appId)}
            target="_blank"
            rel="noreferrer"
            className="group flex flex-col gap-2 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            <span className="relative">
              <GameCover src={game.imageUrl} className="w-full" />
              <WishMark appId={game.appId} className="absolute bottom-2 left-2" />
            </span>
            <span className="flex flex-col text-sm">
              <span
                className="truncate text-base font-semibold group-hover:underline"
                title={game.name}
              >
                {game.name}
              </span>
              {children}
              <span className="sr-only">Abre a loja da Steam em outra aba</span>
            </span>
          </a>
        </Showcase>
      </GameMenu>
      {touch.panel}
    </>
  );
}
