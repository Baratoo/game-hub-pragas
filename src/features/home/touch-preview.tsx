"use client";

import { XIcon } from "lucide-react";
import { type MouseEvent, type PointerEvent, type ReactNode, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";

import { GameMenu, MenuButton } from "@/features/games/game-menu";
import { WishMark } from "@/features/wishes/wish-mark";

import { Tags, Trailer, useStoreDetails } from "./showcase";

type PreviewGame = { appId: number; name: string; imageUrl: string | null; free?: boolean };

function Details({
  game,
  action,
  children,
}: {
  game: PreviewGame;
  action: ReactNode;
  children: ReactNode;
}) {
  const details = useStoreDetails(game.appId);
  const facts = [
    details?.developer,
    details?.releasedAt && `lançado em ${new Date(details.releasedAt * 1000).getFullYear()}`,
  ].filter(Boolean);
  return (
    <GameMenu game={game} button={null} render={<div />}>
      <div className="relative">
        <Trailer imageUrl={game.imageUrl} sources={details?.trailer ?? []} />
        <WishMark appId={game.appId} className="absolute bottom-2 left-2" />
      </div>
      <div className="flex flex-col gap-4 p-5">
        <div>
          <SheetTitle className="text-2xl leading-tight type-title wrap-break-word">
            {game.name}
          </SheetTitle>
          {facts.length > 0 && <p className="pt-1 text-muted-foreground">{facts.join(", ")}</p>}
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
        {details && <Tags tags={details.tags} />}
        {details?.about && <p className="text-base text-pretty">{details.about}</p>}
        {details?.reviews && (
          <p className="text-muted-foreground">
            {details.reviews.positive}% positivas em {details.reviews.count.toLocaleString("pt-BR")}{" "}
            avaliações
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-4 text-base">
          <div className="flex min-w-0 flex-col">{children}</div>
          <div className="flex items-center gap-2">
            <MenuButton always game={game} className="size-11 bg-secondary" />
            {action}
          </div>
        </div>
      </div>
    </GameMenu>
  );
}

/**
 * No toque não há mouse para parar sobre a capa: o primeiro toque mostra a prévia em um painel
 * embaixo, com o menu do jogo e o botão da Steam. Ele fica fora do GameMenu da capa, para não abrir
 * dois menus. Com mouse e teclado, a capa continua sendo um link.
 */
export function useTouchPreview(game: PreviewGame, action: ReactNode, children: ReactNode) {
  const [open, setOpen] = useState(false);
  const touch = useRef(false);
  return {
    /** O último contato com a capa foi com o dedo. */
    isTouch: () => touch.current,
    link: {
      onPointerDown: (event: PointerEvent) => {
        touch.current = event.pointerType === "touch";
      },
      onClick: (event: MouseEvent) => {
        if (!touch.current) return;
        event.preventDefault();
        setOpen(true);
      },
    },
    panel: (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          data-slot="touch-preview"
          className="max-h-[85svh] gap-0 overflow-y-auto overscroll-contain rounded-t-xl sm:mx-auto sm:max-w-lg"
        >
          <Details game={game} action={action}>
            {children}
          </Details>
          <SheetClose
            render={
              <Button
                variant="secondary"
                size="icon-lg"
                aria-label="Fechar a prévia"
                className="absolute top-3 right-3 size-11"
              />
            }
          >
            <XIcon aria-hidden />
          </SheetClose>
        </SheetContent>
      </Sheet>
    ),
  };
}
