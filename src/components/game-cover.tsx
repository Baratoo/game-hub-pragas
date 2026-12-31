import { Gamepad2Icon } from "lucide-react";
import Image from "next/image";

import { cn } from "@/lib/utils";

/** Capa horizontal da Steam (460x215). Fica ao lado do nome do jogo, por isso é decorativa. */
export function GameCover({
  src,
  priority = false,
  className,
}: {
  src: string | null;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex aspect-460/215 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-muted",
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt=""
          width={460}
          height={215}
          priority={priority}
          unoptimized
          className="size-full object-cover"
        />
      ) : (
        <Gamepad2Icon aria-hidden className="size-1/4 max-h-10 text-muted-foreground" />
      )}
    </div>
  );
}
