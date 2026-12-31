"use client";

import { Gamepad2Icon } from "lucide-react";
import Image from "next/image";

import { cn } from "@/lib/utils";

import { smallHeader } from "./steam-image";
import { useFirstImage } from "./use-first-image";

/** Capa horizontal da Steam (460x215). Fica ao lado do nome do jogo, por isso é decorativa.
 * Dentro de "group/game", ganha um contorno quando o mouse está sobre o link do jogo. */
export function GameCover({
  src,
  small = false,
  priority = false,
  className,
}: {
  src: string | null;
  /** Miniatura de até 146 px de largura: baixa a versão pequena da capa. */
  small?: boolean;
  priority?: boolean;
  className?: string;
}) {
  const [image, next] = useFirstImage([small ? smallHeader(src) : null, src]);
  return (
    <div
      data-slot="game-cover"
      className={cn(
        "flex aspect-460/215 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-muted",
        "outline-2 outline-offset-2 outline-transparent transition-[outline-color] duration-150 pointer-fine:group-has-[[data-game-link]:hover]/game:outline-foreground/70",
        className,
      )}
    >
      {image ? (
        <Image
          src={image}
          alt=""
          width={460}
          height={215}
          priority={priority}
          unoptimized
          onError={next}
          className="size-full object-cover"
        />
      ) : (
        <Gamepad2Icon aria-hidden className="size-1/4 max-h-10 text-muted-foreground" />
      )}
    </div>
  );
}
