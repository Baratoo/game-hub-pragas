"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { Badge, Mascot } from "@/components/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatDuration } from "@/features/history/format";
import { History } from "@/features/history/history";
import { api, loginPath, type Me } from "@/lib/api";

import { Devices } from "./devices";
import { useMe } from "./use-me";

const LOGIN_ERRORS: Record<string, string> = {
  not_allowed: "Esta conta da Steam não está na lista de pessoas do Game Hub Pragas.",
  invalid_login: "A Steam não confirmou a entrada. Tente entrar de novo.",
  steam_unavailable: "A Steam não respondeu. Espere alguns minutos e tente de novo.",
};

function LoginError() {
  const code = useSearchParams().get("erro");
  const message = code && LOGIN_ERRORS[code];
  return message ? (
    <p role="alert" className="max-w-prose">
      {message}
    </p>
  ) : null;
}

function Welcome({ state }: { state: "loading" | "error" | "out" }) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-10 px-6 py-12 sm:px-12 lg:flex-row-reverse lg:items-center lg:justify-between lg:gap-16">
      <Badge className="h-auto w-56 sm:w-72 lg:w-md" />
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-4">
          <h1 className="max-w-xl text-5xl leading-none font-extrabold tracking-tight text-balance sm:text-7xl">
            Game Hub Pragas
          </h1>
          <p className="text-xl text-muted-foreground sm:text-2xl">Minha vida gamer</p>
        </div>
        <div className="flex min-h-24 flex-col items-start gap-4">
          <Suspense>
            <LoginError />
          </Suspense>
          {state === "loading" && <p role="status">Carregando…</p>}
          {state === "error" && (
            <>
              <p role="alert">Não foi possível falar com o servidor. Confira a internet.</p>
              <Button size="lg" onClick={() => location.reload()}>
                Tentar de novo
              </Button>
            </>
          )}
          {state === "out" && (
            <a className={buttonVariants({ size: "lg" })} href={loginPath()}>
              Entrar com a Steam
            </a>
          )}
        </div>
      </div>
    </main>
  );
}

function Diary({ me }: { me: Me }) {
  async function leave() {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    location.reload();
  }
  const { sessions, games, seconds } = me.summary;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-14 px-6 py-8 sm:py-12">
      <header className="flex flex-col gap-10">
        <div className="flex items-center justify-between gap-4">
          <h1 className="flex items-center gap-3 font-extrabold tracking-tight">
            <Mascot className="size-12" />
            Game Hub Pragas
          </h1>
          <div className="flex items-center gap-1">
            {me.admin && (
              <Link
                href="/configuracoes"
                prefetch={false}
                className={buttonVariants({ variant: "ghost" })}
              >
                Configurações
              </Link>
            )}
            <Button variant="ghost" onClick={leave}>
              Sair
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <p className="truncate text-4xl font-extrabold tracking-tight sm:text-5xl">
            {me.name ?? "Minha vida gamer"}
          </p>
          {sessions > 0 && (
            <p className="text-lg text-muted-foreground">
              {formatDuration(seconds)} em {sessions} {sessions === 1 ? "sessão" : "sessões"} de{" "}
              {games} {games === 1 ? "jogo" : "jogos"}
            </p>
          )}
          <Link
            href="/coleta"
            prefetch={false}
            className="self-start py-2 underline underline-offset-4"
          >
            Jogos instalados e tempo total
          </Link>
        </div>
      </header>
      <History />
      <Devices initial={me.devices} />
    </main>
  );
}

export function Home() {
  const me = useMe();
  return typeof me === "string" ? <Welcome state={me} /> : <Diary me={me} />;
}
