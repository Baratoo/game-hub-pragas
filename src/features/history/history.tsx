"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Page, Section } from "@/features/shell/page";

import { Activity } from "./activity";
import { LoadError, NoSessions } from "./messages";
import { SessionMonths } from "./session-months";
import { useSessions } from "./sessions";

export function History() {
  const { items, status, retry } = useSessions();
  return (
    <Page title="Histórico">
      {status === "ready" && items.length === 0 && <NoSessions />}
      {status === "ready" && items.length > 0 && <Activity sessions={items} />}
      {items.length > 0 && (
        <Section
          id="sessoes"
          title="Sessões"
          about="Cada faixa é um dia, da meia-noite à meia-noite. O roxo marca quando você jogou."
        >
          <SessionMonths sessions={items} complete={status === "ready"} />
        </Section>
      )}
      {status === "loading" && (
        <div role="status" className="flex flex-col gap-4">
          <p className="text-muted-foreground">Carregando sessões…</p>
          {items.length === 0 && [0, 1, 2].map((row) => <Skeleton key={row} className="h-24" />)}
        </div>
      )}
      {status === "error" && (
        <LoadError title="Não foi possível carregar todas as sessões" onRetry={retry}>
          Sem o histórico completo, os números sairiam errados. Confira a internet e tente de novo.
        </LoadError>
      )}
    </Page>
  );
}
