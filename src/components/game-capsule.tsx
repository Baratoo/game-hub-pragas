"use client";

import Image from "next/image";

import { gameTitle } from "@/components/game-link";
import { cn } from "@/lib/utils";

import { useFirstImage } from "./use-first-image";

/** Endereço antigo da Steam: ainda guarda a capa de jogos que saíram da loja. */
const direct = (appId: number, file: string) =>
  `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/${file}`;

type Game = {
  appId: number;
  name: string | null;
  capsuleUrl: string | null;
  imageUrl: string | null;
};

/**
 * Capa vertical da Steam (600x900), para a biblioteca. Sem ela, a horizontal aparece inteira sobre
 * a própria imagem desfocada; sem nenhuma, o nome do jogo. Como a GameCover, é decorativa e ganha
 * contorno dentro de "group/game".
 */
export function GameCapsule({
  game,
  priority = false,
  className,
}: {
  game: Game;
  priority?: boolean;
  className?: string;
}) {
  const tall = [game.capsuleUrl, direct(game.appId, "library_600x900.jpg")];
  const [src, next] = useFirstImage([...tall, game.imageUrl, direct(game.appId, "header.jpg")]);
  const isTall = tall.includes(src);
  return (
    <div
      aria-hidden
      className={cn(
        "relative flex aspect-2/3 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-muted",
        "outline-2 outline-offset-2 outline-transparent transition-[outline-color] duration-150 pointer-fine:group-has-[[data-game-link]:hover]/game:outline-foreground/70",
        className,
      )}
    >
      {src && !isTall && (
        <Image
          src={src}
          alt=""
          width={460}
          height={215}
          unoptimized
          className="absolute inset-0 size-full scale-125 object-cover opacity-60 blur-xl"
        />
      )}
      {src ? (
        <Image
          key={src}
          src={src}
          alt=""
          width={isTall ? 300 : 460}
          height={isTall ? 450 : 215}
          priority={priority}
          unoptimized
          onError={next}
          className={cn("relative", isTall ? "size-full object-cover" : "w-full object-contain")}
        />
      ) : (
        <span className="line-clamp-4 px-3 text-center text-sm font-semibold text-balance wrap-anywhere text-muted-foreground">
          {gameTitle(game)}
        </span>
      )}
    </div>
  );
}
