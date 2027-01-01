"use client";

import { getImageProps } from "next/image";

import { cn } from "@/lib/utils";

import { directImage } from "./steam-image";
import { useFirstImage } from "./use-first-image";

/**
 * Banner largo da Steam (1920x620). No celular vai a capa horizontal, que pesa bem menos e já tem a
 * proporção certa. Sem banner, a capa desfocada ocupa o mesmo espaço: a página não pula.
 */
export function GameBanner({
  game,
  sources,
  onLoad,
  className,
}: {
  game: { appId: number; imageUrl: string | null };
  /** Do preferido ao último. A capa horizontal entra sempre no fim. */
  sources: (string | null | undefined)[];
  /** A imagem chegou, seja a preferida ou uma das outras. */
  onLoad?: () => void;
  className?: string;
}) {
  const cover = game.imageUrl ?? directImage(game.appId, "header.jpg");
  const [image, next] = useFirstImage([...sources, cover]);
  if (!image) return <div className={cn("bg-muted", className)} />;
  const { props } = getImageProps({
    src: image,
    alt: "",
    width: 1920,
    height: 620,
    priority: true,
    unoptimized: true,
  });
  return (
    <picture className={cn("block overflow-hidden bg-muted", className)}>
      {image !== cover && <source media="(width < 40rem)" srcSet={cover} />}
      <img
        {...props}
        alt=""
        onLoad={onLoad}
        onError={next}
        className={cn("size-full object-cover", image === cover && "sm:scale-110 sm:blur-xl")}
      />
    </picture>
  );
}
