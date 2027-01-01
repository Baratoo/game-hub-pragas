"use client";

import { useMemo, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { LoadError } from "@/features/history/messages";
import { Section } from "@/features/shell/page";
import { useNew } from "@/features/shop/data";
import { Highlights } from "@/features/shop/highlights";
import { useKnown } from "@/features/shop/known";
import { pickItem } from "@/features/shop/pick-item";
import { ShopShelf } from "@/features/shop/shop-shelf";
import { type Banner, chooseGames, readTaste } from "@/features/shop/taste";

import { GoTo } from "./go-to";
import { HALF, HALF_ITEMS } from "./halves";
import { Part } from "./part";

/** Um lançamento em destaque e outros embaixo. Com gosto conhecido, os que combinam. */
export function StoreNews() {
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const fresh = useNew();
  const { known, waiting: unknown } = useKnown();
  const waiting = unknown || fresh.status === "loading";
  const [first, ...others] = useMemo(() => {
    const games = fresh.data?.games ?? [];
    if (waiting || games.length === 0) return [];
    const taste = readTaste(known.library, games, now);
    const lists = { new: games, deals: [], top: [], found: [] };
    // Aqui todos são lançamentos: o texto diz a data, e o motivo quando há um.
    return chooseGames(taste, lists, known, now).banners.map((item): Banner =>
      item.kind === "discovery" ? item : { ...item, kind: "launch" },
    );
  }, [waiting, fresh.data, known, now]);

  return (
    <Section
      id="novidades"
      title="Novidades da Loja"
      className={HALF}
      action={<GoTo href="/loja">Abrir a Loja</GoTo>}
    >
      {waiting ? (
        <div role="status" className="lg:row-span-2">
          <span className="sr-only">Carregando as novidades…</span>
          <Skeleton className="h-96 lg:h-full lg:min-h-160" />
        </div>
      ) : !fresh.data ? (
        <div>
          <LoadError title="A loja da Steam não respondeu" onRetry={fresh.retry}>
            O resto da página continua valendo.
          </LoadError>
        </div>
      ) : first ? (
        <>
          <Highlights half banners={[first]} now={now} />
          {others.length > 0 && (
            <Part id="lancamentos" title="Mais lançamentos">
              <ShopShelf
                half
                label="Mais lançamentos"
                items={others.slice(0, HALF_ITEMS).map((item) => pickItem(item, now))}
              />
            </Part>
          )}
        </>
      ) : (
        <p className="text-muted-foreground">Nenhum lançamento novo para você agora.</p>
      )}
    </Section>
  );
}
