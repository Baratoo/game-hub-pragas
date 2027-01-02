"use client";

import { createContext, type ReactNode, use, useCallback, useMemo, useRef, useState } from "react";

import type { ShopGame } from "@/features/shop/data";
import { api, ApiError } from "@/lib/api";
import { createResource } from "@/lib/resource";

// Resposta de GET /api/wishlist. Espelha worker/user-wishes.ts e worker/db/user-wishes.ts.

export type Wish = {
  appId: number;
  name: string | null;
  imageUrl: string | null;
  addedAt: number;
  /** Última leitura da loja. null enquanto ela não respondeu. */
  checkedAt: number | null;
  /** null quando a loja não mostra o jogo. */
  game: ShopGame | null;
  /** Menor preço que o site já viu, a última vez em que o viu e desde quando acompanha. */
  lowest: { price: number; at: number; since: number } | null;
  /** Começo da promoção atual. null quando o site não viu o preço cheio antes dela. */
  dealSince: number | null;
  /** Quando o jogo apareceu na conta Steam da pessoa. Emprestado pela família não conta. */
  ownedSince: number | null;
  /** A família tem uma cópia que a Steam empresta. */
  shared: boolean;
};
export type WishAlert = {
  appId: number;
  name: string | null;
  imageUrl: string | null;
  at: number;
  /** Na promoção e antes dela, em centavos. */
  price: number;
  fullPrice: number;
  percent: number;
  /** null quando a loja não informa o fim. */
  endsAt: number | null;
  seen: boolean;
};
export type WishSettings = {
  keepOwned: boolean;
  shareFamily: boolean;
};
export type WishesResponse = {
  items: Wish[];
  alerts: WishAlert[];
  settings: WishSettings;
  /** Jogos com preço atrasado. */
  pending: number;
};
/** O que o menu sabe do jogo. Com os dados da loja, o preço aparece na hora. */
export type Wishable = { appId: number; name: string | null; imageUrl: string | null };

const [ResourceProvider, useResource] = createResource<WishesResponse>("/wishlist");

const ERRORS: Record<string, string> = {
  owned: "Este jogo já está na sua conta Steam.",
  list_full: "Sua lista chegou ao limite de 500 jogos. Tire algum antes de pôr outro.",
  not_found: "A loja da Steam não mostra este jogo.",
};
const messageOf = (error: unknown) =>
  (error instanceof ApiError &&
    (error.status === 401
      ? "Sua entrada venceu. Recarregue a página e entre de novo."
      : error.code && ERRORS[error.code])) ||
  "Não foi possível salvar. Confira a internet e tente de novo.";

function useActions() {
  const resource = useResource();
  const { change, refresh: reload } = resource;
  const [problem, setProblem] = useState<string | null>(null);
  /** O último jogo posto na lista, já gravado, para confirmar na tela. */
  const [added, setAdded] = useState<Wish | null>(null);
  /** Jogos com um pedido em andamento: um segundo clique não manda outro. */
  const busy = useRef(new Set<number>());
  /** Conta as alterações, para notar uma que aconteceu durante uma leitura. */
  const edits = useRef(0);

  /** Uma leitura que começou antes de uma alteração traria o valor antigo: lê de novo. */
  const refresh = useCallback(async () => {
    for (let round = 0; round < 3; round += 1) {
      const before = edits.current;
      await reload();
      if (edits.current === before) return;
    }
  }, [reload]);

  /** Muda na tela na hora, grava e desfaz se não der certo. Devolve se deu. */
  const run = useCallback(
    async (
      show: (data: WishesResponse) => WishesResponse,
      undo: (data: WishesResponse) => WishesResponse,
      send: () => Promise<void>,
    ) => {
      edits.current += 1;
      setProblem(null);
      setAdded(null);
      change(show);
      try {
        await send();
        return true;
      } catch (error) {
        change(undo);
        setProblem(messageOf(error));
        return false;
      } finally {
        edits.current += 1;
      }
    },
    [change],
  );

  const add = useCallback(
    async (game: Wishable) => {
      const { appId, name, imageUrl } = game;
      if (busy.current.has(appId)) return;
      busy.current.add(appId);
      const wish: Wish = {
        appId,
        name,
        imageUrl,
        addedAt: Math.floor(Date.now() / 1000),
        checkedAt: null,
        game: "price" in game ? (game as ShopGame) : null,
        lowest: null,
        dealSince: null,
        ownedSince: null,
        shared: false,
      };
      const without = (data: WishesResponse) => data.items.filter((item) => item.appId !== appId);
      await run(
        (data) => ({ ...data, items: [...without(data), wish] }),
        (data) => ({ ...data, items: without(data) }),
        async () => {
          const saved = await api<Wish>(`/wishlist/${appId}`, { method: "PUT" });
          change((data) => ({ ...data, items: [...without(data), saved] }));
          setAdded(saved);
        },
      );
      busy.current.delete(appId);
    },
    [run, change],
  );

  const remove = useCallback(
    async (wishes: Wish[]) => {
      const free = wishes.filter(({ appId }) => !busy.current.has(appId));
      if (free.length === 0) return false;
      const ids = new Set(free.map(({ appId }) => appId));
      for (const id of ids) busy.current.add(id);
      const done = await run(
        (data) => ({ ...data, items: data.items.filter(({ appId }) => !ids.has(appId)) }),
        (data) => ({
          ...data,
          items: [...data.items.filter(({ appId }) => !ids.has(appId)), ...free],
        }),
        () => api("/wishlist/remove", { method: "POST", body: { appIds: [...ids] } }),
      );
      // Os avisos ficam no histórico, sem chamar mais a atenção.
      if (done) {
        change((data) => ({
          ...data,
          alerts: data.alerts.map((alert) =>
            ids.has(alert.appId) ? { ...alert, seen: true } : alert,
          ),
        }));
      }
      for (const id of ids) busy.current.delete(id);
      return done;
    },
    [run, change],
  );

  const saveSettings = useCallback(
    async (before: WishSettings, part: Partial<WishSettings>) => {
      const settings = { ...before, ...part };
      const done = await run(
        (data) => ({ ...data, settings }),
        (data) => ({ ...data, settings: before }),
        () => api("/wishlist/settings", { method: "PUT", body: settings }),
      );
      // Mudar o destino dos comprados muda a própria lista.
      if (done && part.keepOwned !== undefined) await refresh();
    },
    [run, refresh],
  );

  /** Marca um aviso ou, sem ele, todos os que estão na tela. */
  const seeAlerts = useCallback(
    (alerts: WishAlert[]) => {
      const until = Math.max(...alerts.map(({ at }) => at));
      const appId = alerts.length === 1 ? alerts[0]!.appId : null;
      const show = (seen: boolean) => (data: WishesResponse) => ({
        ...data,
        alerts: data.alerts.map((alert) =>
          // O servidor marca também os avisos mais antigos do mesmo jogo.
          alerts.some((item) => item.appId === alert.appId && (seen || item.at === alert.at))
            ? { ...alert, seen }
            : alert,
        ),
      });
      return run(show(true), show(false), () =>
        api("/wishlist/alerts", { method: "POST", body: { until, appId } }),
      );
    },
    [run],
  );

  const byId = useMemo(
    () => new Map(resource.data?.items.map((item) => [item.appId, item])),
    [resource.data],
  );
  return useMemo(
    () => ({
      ...resource,
      refresh,
      byId,
      problem,
      closeProblem: () => setProblem(null),
      added,
      closeAdded: () => setAdded(null),
      add,
      remove,
      saveSettings,
      seeAlerts,
    }),
    [resource, refresh, byId, problem, added, add, remove, saveSettings, seeAlerts],
  );
}

const WishesContext = createContext<ReturnType<typeof useActions> | null>(null);

function Actions({ children }: { children: ReactNode }) {
  return <WishesContext value={useActions()}>{children}</WishesContext>;
}

export const WishesProvider = ({ children }: { children: ReactNode }) => (
  <ResourceProvider>
    <Actions>{children}</Actions>
  </ResourceProvider>
);

/** A lista de desejos da pessoa, dividida entre todas as telas. */
export function useWishes() {
  const wishes = use(WishesContext);
  if (!wishes) throw new Error("Sem provedor para a lista de desejos");
  return wishes;
}

/** Quantos avisos de preço a pessoa ainda não viu. */
export const useNewAlerts = () => useWishes().data?.alerts.filter(({ seen }) => !seen).length ?? 0;
