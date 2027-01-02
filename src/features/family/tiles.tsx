"use client";

import { Children, type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StoreCard } from "@/features/home/shelf";
import type { ShopGame } from "@/features/shop/data";
import { PriceTag } from "@/features/shop/price";

/** Uma linha inteira no computador, duas no tablet e três no celular. */
const FIRST = 6;

/** Capas em grade. Mostra uma linha, e o resto só quando a pessoa pede. */
export function Tiles({ label, children }: { label: string; children: ReactNode }) {
  const [all, setAll] = useState(false);
  const items = Children.toArray(children);
  const hidden = items.length - FIRST;
  return (
    <div className="flex min-w-0 flex-col items-start gap-5">
      <ul
        aria-label={label}
        className="grid w-full grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 md:gap-x-5 xl:grid-cols-6"
      >
        {all ? items : items.slice(0, FIRST)}
      </ul>
      {hidden > 0 && (
        <Button variant="secondary" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? "Mostrar menos" : hidden === 1 ? "Mostrar mais 1" : `Mostrar mais ${hidden}`}
          <span className="sr-only">: {label}</span>
        </Button>
      )}
    </div>
  );
}

/** Jogo da loja na grade: preço e por que ele está ali. */
export const StoreTile = ({ game, now, text }: { game: ShopGame; now: number; text: string[] }) => (
  <StoreCard game={game} className="w-full">
    <PriceTag game={game} now={now} />
    {text.map((line) => (
      <span key={line} className="line-clamp-2 text-muted-foreground" title={line}>
        {line}
      </span>
    ))}
  </StoreCard>
);

export type TabItem = { id: string; label: string; count: number; content: ReactNode };

/** Um grupo à vista por vez, com a quantidade de cada um: a página não vira uma pilha de fileiras. */
export function GroupTabs({ label, items }: { label: string; items: TabItem[] }) {
  return (
    <Tabs defaultValue={items[0]?.id} className="gap-5">
      <TabsList aria-label={label}>
        {items.map(({ id, label: name, count }) => (
          <TabsTrigger key={id} value={id}>
            {name}
            <span className="text-sm text-muted-foreground tabular-nums">{count}</span>
          </TabsTrigger>
        ))}
      </TabsList>
      {items.map(({ id, content }) => (
        <TabsContent key={id} value={id} className="gap-4">
          {content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
