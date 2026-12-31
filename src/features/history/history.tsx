"use client";

import { Gamepad2 } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { api, type PlaySession, type SessionPage } from "@/lib/api";

import { formatDuration, formatRange, groupByDay } from "./format";

const SOURCE = { history: "Recuperada do histórico da Steam", live: "Registrada pelo coletor" };

function SessionItem({ session }: { session: PlaySession }) {
  return (
    <li className="grid grid-cols-[5.75rem_1fr] items-center gap-x-4 gap-y-1 py-3 sm:grid-cols-[7.5rem_1fr_auto]">
      <div className="row-span-2 flex aspect-460/215 items-center justify-center overflow-hidden rounded-sm bg-secondary sm:row-span-1">
        {session.imageUrl ? (
          <Image
            src={session.imageUrl}
            alt=""
            width={460}
            height={215}
            unoptimized
            className="size-full object-cover"
          />
        ) : (
          <Gamepad2 aria-hidden className="size-5 text-muted-foreground" />
        )}
      </div>
      <div className="min-w-0">
        <h4 className="truncate font-semibold">{session.name ?? `Jogo ${session.appId}`}</h4>
        <p className="text-sm text-muted-foreground tabular-nums">{formatRange(session)}</p>
        <p className="text-sm text-muted-foreground">
          {SOURCE[session.source]}
          {session.endApprox && ", com fim aproximado"}
        </p>
      </div>
      <p className="col-start-2 font-semibold text-primary tabular-nums sm:col-start-3 sm:text-lg">
        {formatDuration(session.endedAt - session.startedAt)}
      </p>
    </li>
  );
}

export function History() {
  const [items, setItems] = useState<PlaySession[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  const fetchPage = useCallback(
    (before: string | null) =>
      api<SessionPage>(before ? `/sessions?before=${before}` : "/sessions").then(
        (page) => {
          setItems((current) => (before ? [...current, ...page.items] : page.items));
          setNext(page.next);
          setState("ready");
        },
        () => setState("error"),
      ),
    [],
  );

  useEffect(() => {
    void fetchPage(null);
  }, [fetchPage]);

  const load = (before: string | null) => {
    setState("loading");
    void fetchPage(before);
  };

  return (
    <section aria-labelledby="historico" className="flex flex-col gap-8">
      <h2 id="historico" className="text-2xl font-bold tracking-tight">
        Histórico de sessões
      </h2>

      {state === "ready" && items.length === 0 && (
        <p className="max-w-prose text-muted-foreground">
          Nenhuma sessão ainda. Instale o coletor no computador onde você joga: ele envia o que a
          Steam ainda guarda e registra as próximas sozinho.
        </p>
      )}

      {groupByDay(items).map((day) => (
        <section key={day.key} aria-labelledby={`dia-${day.key}`}>
          <header className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-border pb-2">
            <h3 id={`dia-${day.key}`} className="first-letter:uppercase">
              {day.label}
            </h3>
            <p className="text-sm text-muted-foreground tabular-nums">
              {formatDuration(day.seconds)} neste dia
            </p>
          </header>
          <ul className="divide-y divide-border">
            {day.sessions.map((session) => (
              <SessionItem key={session.id} session={session} />
            ))}
          </ul>
        </section>
      ))}

      <div role="status" className="flex flex-col items-start gap-3">
        {state === "loading" && <p className="text-muted-foreground">Carregando sessões…</p>}
        {state === "error" && (
          <>
            <p>Não foi possível carregar as sessões. Confira a internet e tente de novo.</p>
            <Button onClick={() => load(items.length ? next : null)}>Tentar de novo</Button>
          </>
        )}
        {state === "ready" && next && (
          <Button variant="secondary" size="lg" onClick={() => load(next)}>
            Mostrar sessões mais antigas
          </Button>
        )}
      </div>
    </section>
  );
}
