import { toDate } from "@/features/history/format";
import { cn } from "@/lib/utils";

import type { ShopGame } from "./data";
import { hasDeal } from "./taste";

const REAIS = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const money = (cents: number) => REAIS.format(cents / 100);

const until = (seconds: number) =>
  toDate(seconds).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

/** Preço de agora, com o desconto em destaque. Nada aparece quando a Steam não informa. */
export function PriceTag({
  game,
  now,
  large = false,
}: {
  game: ShopGame;
  now: number;
  large?: boolean;
}) {
  const { price, free } = game;
  if (free) return <span className={cn("font-semibold", large && "text-xl")}>Grátis</span>;
  if (!price) return null;
  // Desconto que já venceu: o preço de agora voltou a ser o cheio.
  if (!hasDeal(game, now)) {
    return (
      <span className={cn("font-semibold tabular-nums", large && "text-xl")}>
        {money(price.before)}
      </span>
    );
  }
  return (
    <span
      className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 py-1", large && "gap-x-4 py-0")}
    >
      {/* O desconto chama primeiro; o preço vem logo depois, sem disputar com ele. */}
      <span
        className={cn(
          "rounded-sm bg-shop-vivid px-2 text-base font-extrabold text-white tabular-nums",
          large && "rounded-md px-3.5 py-2 text-3xl leading-none 3xl:text-5xl",
        )}
      >
        <span className="sr-only">Desconto de </span>
        <span aria-hidden>-</span>
        {price.percent}%
      </span>
      <span className={cn("contents", large && "flex flex-col")}>
        <span className={cn("text-muted-foreground tabular-nums", large && "text-sm 3xl:text-lg")}>
          <span className="sr-only">, de </span>
          <s>{money(price.before)}</s>
        </span>
        <span
          className={cn(
            "font-semibold tabular-nums",
            large && "text-xl leading-tight 3xl:text-3xl",
          )}
        >
          <span className="sr-only"> por </span>
          {money(price.now)}
        </span>
      </span>
      {large && price.endsAt !== null && (
        <span className="self-end text-sm text-muted-foreground 3xl:text-base">
          até {until(price.endsAt)}
        </span>
      )}
    </span>
  );
}
