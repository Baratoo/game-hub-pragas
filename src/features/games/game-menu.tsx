"use client";

import {
  EllipsisIcon,
  ExternalLinkIcon,
  InfoIcon,
  ListMinusIcon,
  ListPlusIcon,
  RotateCwIcon,
} from "lucide-react";
import Link from "next/link";
import { createContext, type MouseEvent, type ReactElement, type ReactNode, useState } from "react";

import { gamePath, gameTitle } from "@/components/game-link";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLinkItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { useFamily } from "@/features/family/data";
import { useWishes, type Wishable } from "@/features/wishes/data";
import { storeUrl } from "@/lib/links";
import { cn } from "@/lib/utils";

import { StatusItems } from "./game-status";
import { useLibrary } from "./library";
import type { GameStatus, LocalGame } from "./types";

/** Diz ao que está dentro do menu se ele está aberto: uma prévia não pode cobri-lo. */
export const MenuOpen = createContext(false);

type MenuGame = Wishable & { free?: boolean; program?: boolean };

const Hint = ({ children }: { children: ReactNode }) => (
  <p className="max-w-64 px-2.5 py-1.5 text-xs text-pretty text-muted-foreground">{children}</p>
);

/** Pôr ou tirar dos desejos. Jogo comprado não é desejo; emprestado pela família pode ser. */
function WishItems({ game }: { game: MenuGame }) {
  const { data, status, byId, add, remove, retry } = useWishes();
  const library = useLibrary().data?.games;
  const family = useFamily().data?.games;
  const { appId } = game;
  const wish = byId.get(appId);
  const mine = library?.find((item) => item.appId === appId);
  const owned = mine?.owned === true || (wish && wish.ownedSince !== null);
  if (status === "error") {
    return (
      <ContextMenuItem onClick={retry}>
        <RotateCwIcon aria-hidden />
        Carregar a lista de desejos de novo
      </ContextMenuItem>
    );
  }
  if (wish) {
    return (
      <>
        {owned && <Hint>Já está na sua conta Steam</Hint>}
        <ContextMenuItem onClick={() => void remove([wish])}>
          <ListMinusIcon aria-hidden />
          Remover da lista de desejos
        </ContextMenuItem>
      </>
    );
  }
  if (owned) return <Hint>Já está na sua conta Steam</Hint>;
  if (game.program || mine?.program) return null;
  if (game.free) return <Hint>Grátis na Steam: não precisa comprar</Hint>;
  const shared = family?.some(
    (item) => item.appId === appId && item.excluded === 0 && item.owners.length > 0,
  );
  return (
    <>
      {shared && <Hint>Sua família empresta este jogo, mas ele não é seu</Hint>}
      <ContextMenuItem disabled={!data} onClick={() => void add(game)}>
        <ListPlusIcon aria-hidden />
        Adicionar à lista de desejos
      </ContextMenuItem>
    </>
  );
}

/** No toque não há botão direito: abre o mesmo menu, no mesmo lugar. */
function openMenu(event: MouseEvent<HTMLButtonElement>) {
  event.preventDefault();
  const { left, bottom } = event.currentTarget.getBoundingClientRect();
  event.currentTarget.dispatchEvent(
    new window.MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      clientX: left,
      clientY: bottom,
    }),
  );
}

/** O botão discreto do menu. Só aparece no toque, a não ser que "always" peça. */
export const MenuButton = ({
  game,
  always = false,
  className,
}: {
  game: MenuGame;
  always?: boolean;
  className?: string;
}) => (
  <button
    type="button"
    data-slot="game-menu-button"
    aria-haspopup="menu"
    aria-label={`Opções de ${gameTitle(game)}`}
    title="Opções"
    onClick={openMenu}
    className={cn(
      "size-10 items-center justify-center rounded-md bg-background/80 outline-none focus-visible:ring-3 focus-visible:ring-ring",
      always ? "flex" : "hidden pointer-coarse:flex",
      className,
    )}
  >
    <EllipsisIcon aria-hidden className="size-5" />
  </button>
);

/**
 * Menu de todo jogo do site: botão direito, tecla de menu, dedo parado ou, no toque, o botão de
 * opções. O clique comum continua sendo do que está dentro. Fora dele, vale o menu do navegador.
 */
export function GameMenu({
  game,
  status,
  details = true,
  button = "absolute top-2 left-2 z-10",
  render = <li />,
  className,
  children,
}: {
  game: MenuGame;
  /** Estado do jogo, para quem o tem na biblioteca. */
  status?: { game: LocalGame; onChoose: (status: GameStatus | null) => void };
  /** Falso na própria página do jogo. */
  details?: boolean;
  /** Onde fica o botão do toque. null quando quem usa já o põe, ou quando não cabe. */
  button?: string | null;
  render?: ReactElement;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <ContextMenu open={open} onOpenChange={setOpen}>
      <ContextMenuTrigger
        render={render}
        className={cn(button !== null && "relative", className)}
        // Ao soltar o dedo, o toque longo não pode abrir o link que está embaixo.
        onClickCapture={(event) => open && event.preventDefault()}
      >
        <MenuOpen value={open}>{children}</MenuOpen>
        {button !== null && <MenuButton game={game} className={button} />}
      </ContextMenuTrigger>
      <ContextMenuContent aria-label={`Opções de ${gameTitle(game)}`}>
        {status ? (
          <StatusItems {...status} />
        ) : (
          <p className="max-w-64 truncate px-2.5 py-1.5 text-xs text-muted-foreground">
            {gameTitle(game)}
          </p>
        )}
        {status && <ContextMenuSeparator />}
        <WishItems game={game} />
        {details && (
          <ContextMenuLinkItem render={<Link href={gamePath(game.appId)} prefetch={false} />}>
            <InfoIcon aria-hidden />
            Ver detalhes do jogo
          </ContextMenuLinkItem>
        )}
        <ContextMenuLinkItem
          render={<a href={storeUrl(game.appId)} target="_blank" rel="noreferrer" />}
        >
          <ExternalLinkIcon aria-hidden />
          Abrir página na Steam
        </ContextMenuLinkItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
