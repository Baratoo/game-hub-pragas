import { ExternalLinkIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { storeUrl } from "@/lib/links";
import { cn } from "@/lib/utils";

import type { ShopGame } from "./data";

/** Botão da Loja: roxo sólido, e o mouse só muda um pouco o tom. Os outros do site não mudam. */
export const SteamLink = ({
  game,
  large = false,
  className,
  ...props
}: { game: ShopGame; large?: boolean } & Omit<React.ComponentProps<"a">, "href" | "children">) => (
  <a
    href={storeUrl(game.appId)}
    target="_blank"
    rel="noreferrer"
    className={cn(
      buttonVariants({ size: large ? "lg" : "default" }),
      "bg-shop font-semibold text-white hover:bg-[color-mix(in_oklch,var(--shop),var(--shop-vivid))]",
      large && "3xl:h-14 3xl:px-7 3xl:text-xl",
      className,
    )}
    {...props}
  >
    Ver na Steam
    {large && <ExternalLinkIcon aria-hidden />}
    <span className="sr-only">: {game.name}, abre em outra aba</span>
  </a>
);
