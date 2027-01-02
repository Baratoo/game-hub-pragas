"use client";

import { ListChecksIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import { useWishes } from "./data";

/** Diz que o jogo está na lista de desejos. Quem põe e tira é o menu do jogo. */
export function WishMark({ appId, className }: { appId: number; className?: string }) {
  const wish = useWishes().byId.get(appId);
  if (!wish || wish.ownedSince !== null) return null;
  return (
    <span
      data-slot="wish-mark"
      className={cn(
        "flex items-center gap-1.5 rounded-sm bg-background/90 px-2 py-1 text-xs font-semibold text-brand-text",
        className,
      )}
    >
      <ListChecksIcon aria-hidden className="size-3.5" />
      Na lista de desejos
    </span>
  );
}
