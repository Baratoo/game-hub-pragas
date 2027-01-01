"use client";

import {
  ArchiveIcon,
  BookmarkIcon,
  Gamepad2Icon,
  type LucideIcon,
  PauseIcon,
  TrophyIcon,
  XIcon,
} from "lucide-react";
import { createContext, type ReactElement, type ReactNode, useState } from "react";

import { gameTitle } from "@/components/game-link";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";

import { STATUS_LABEL } from "./catalog";
import { statusOf } from "./library";
import type { GameStatus, LocalGame } from "./types";

/** Cada estado tem ícone e cor próprios: dá para achar na lista sem ler. */
const LOOK: Record<GameStatus, { Icon: LucideIcon; className: string }> = {
  want: { Icon: BookmarkIcon, className: "bg-brand-text text-background" },
  playing: { Icon: Gamepad2Icon, className: "bg-foreground text-background" },
  finished: { Icon: TrophyIcon, className: "bg-primary text-primary-foreground" },
  paused: { Icon: PauseIcon, className: "bg-secondary text-foreground" },
  dropped: { Icon: ArchiveIcon, className: "bg-sidebar text-muted-foreground" },
};

/** Faixa no pé da capa, com o estado do jogo. Sem estado, não aparece. Precisa de "relative". */
export function StatusBand({ game, className }: { game: LocalGame; className?: string }) {
  const status = statusOf(game);
  if (!status) return null;
  const { Icon, className: colors } = LOOK[status];
  return (
    <p
      data-slot="game-status"
      className={cn(
        "absolute inset-x-0 bottom-0 flex h-8 items-center justify-center gap-1.5 rounded-b-sm px-2 text-sm font-semibold",
        colors,
        className,
      )}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      <span className="sr-only">Estado: </span>
      <span className="truncate">{game.campaignEnd?.counts ? "Zerado" : STATUS_LABEL[status]}</span>
    </p>
  );
}

/** Diz ao que está dentro do menu se ele está aberto: uma prévia não pode cobri-lo. */
export const MenuOpen = createContext(false);

/** Bloco que abre o menu de estado com o botão direito ou o dedo parado. */
export function StatusMenu({
  game,
  onChoose,
  render = <li />,
  className,
  children,
}: {
  game: LocalGame;
  onChoose: (status: GameStatus | null) => void;
  render?: ReactElement;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const status = statusOf(game);
  return (
    <ContextMenu open={open} onOpenChange={setOpen}>
      <ContextMenuTrigger
        render={render}
        className={className}
        // Ao soltar o dedo, o toque longo não pode abrir o link que está embaixo.
        onClickCapture={(event) => open && event.preventDefault()}
      >
        <MenuOpen value={open}>{children}</MenuOpen>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuRadioGroup
          value={status}
          onValueChange={(next: GameStatus) => next !== status && onChoose(next)}
        >
          <ContextMenuLabel>{gameTitle(game)}</ContextMenuLabel>
          {(Object.keys(STATUS_LABEL) as GameStatus[]).map((value) => {
            const { Icon } = LOOK[value];
            return (
              <ContextMenuRadioItem key={value} value={value}>
                <Icon aria-hidden />
                {STATUS_LABEL[value]}
              </ContextMenuRadioItem>
            );
          })}
        </ContextMenuRadioGroup>
        {/* O fim da campanha vem das conquistas: sem escolha da pessoa, não há o que tirar. */}
        {game.status && !game.campaignEnd?.counts && (
          <>
            <ContextMenuSeparator />
            <ContextMenuItem onClick={() => onChoose(null)}>
              <XIcon aria-hidden />
              {game.campaignEnd ? "Voltar para Zerado" : "Tirar marcação"}
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}
