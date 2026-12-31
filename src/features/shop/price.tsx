import { toDate } from "@/features/history/format";
import { cn } from "@/lib/utils";

import type { ShopGame } from "./data";
import { hasDeal } from "./taste";

const REAIS = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const money = (cents: number) => REAIS.format(cents / 100);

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
    <span className={cn("flex flex-wrap items-center gap-x-2 gap-y-1", large && "gap-x-3")}>
      <span
        className={cn(
          "rounded-sm bg-primary px-1.5 font-bold text-primary-foreground tabular-nums",
          large && "px-2.5 py-1 text-xl",
        )}
      >
        <span className="sr-only">Desconto de </span>
        <span aria-hidden>-</span>
        {price.percent}%
      </span>
      <span className="text-muted-foreground tabular-nums">
        <span className="sr-only">, de </span>
        <s>{money(price.before)}</s>
      </span>
      <span className={cn("font-semibold tabular-nums", large && "text-xl")}>
        <span className="sr-only"> por </span>
        {money(price.now)}
      </span>
      {large && price.endsAt !== null && (
        <span className="text-sm text-muted-foreground">até {until(price.endsAt)}</span>
      )}
    </span>
  );
}
