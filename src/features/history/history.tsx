"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Page } from "@/features/shell/page";

import { LoadError, NoSessions } from "./messages";
import { SessionMonths } from "./session-months";
import { useSessions } from "./sessions";

export function History() {
  const { items, status, retry } = useSessions();
  return (
    <Page
      title="Histórico de sessões"
      about="Cada faixa é um dia, da meia-noite à meia-noite. O roxo marca quando você jogou."
    >
      {status === "ready" && items.length === 0 && <NoSessions />}
      {items.length > 0 && <SessionMonths sessions={items} complete={status === "ready"} />}
      {status === "loading" && (
        <div role="status" className="flex flex-col gap-4">
          <p className="text-muted-foreground">Carregando sessões…</p>
          {items.length === 0 && [0, 1, 2].map((row) => <Skeleton key={row} className="h-24" />)}
        </div>
      )}
      {status === "error" && (
        <LoadError title="Não foi possível carregar todas as sessões" onRetry={retry} />
      )}
    </Page>
  );
}
