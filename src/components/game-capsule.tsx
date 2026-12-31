import { Gamepad2Icon } from "lucide-react";
import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * Capa vertical da Steam (600x900), para a biblioteca. Sem ela, mostra a horizontal inteira.
 * Como a GameCover, é decorativa e ganha contorno dentro de "group/game".
 */
export function GameCapsule({
  src,
  fallback,
  priority = false,
  className,
}: {
  src: string | null;
  fallback: string | null;
  priority?: boolean;
  className?: string;
}) {
  const image = src ?? fallback;
  return (
    <div
      className={cn(
        "flex aspect-2/3 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-muted",
        "outline-2 outline-offset-2 outline-transparent transition-[outline-color] duration-150 pointer-fine:group-has-[[data-game-link]:hover]/game:outline-foreground/70",
        className,
      )}
    >
      {image ? (
        <Image
          src={image}
          alt=""
          width={src ? 300 : 460}
          height={src ? 450 : 215}
          priority={priority}
          unoptimized
          className={src ? "size-full object-cover" : "w-full object-contain"}
        />
      ) : (
        <Gamepad2Icon aria-hidden className="size-1/4 max-h-10 text-muted-foreground" />
      )}
    </div>
  );
}
