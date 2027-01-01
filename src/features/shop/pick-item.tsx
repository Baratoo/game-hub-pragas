import { PriceTag } from "./price";
import type { ShelfItem } from "./shop-shelf";
import { type Choice, reasonText } from "./taste";

/** Jogo escolhido para a pessoa, com o motivo. */
export function pickItem({ game, because }: Choice, now: number): ShelfItem {
  const reason = because && reasonText(because, now);
  return {
    game,
    price: <PriceTag game={game} now={now} />,
    note: reason && (
      <span className="line-clamp-2 text-muted-foreground" title={reason}>
        {reason}
      </span>
    ),
  };
}
