"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useMe } from "@/features/account/use-me";
import { api, loginPath } from "@/lib/api";

import { readRequest } from "./request";

export function Connect() {
  const request = readRequest(useSearchParams());
  const me = useMe();
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");

  if (!request) {
    return <p>Este endereço está incompleto. Abra o coletor e escolha Conectar de novo.</p>;
  }
  if (me === "loading") return <p role="status">Carregando…</p>;
  if (me === "error") {
    return <p role="alert">Não foi possível falar com o servidor. Recarregue a página.</p>;
  }
  if (me === "out") {
    return (
      <>
        <p>Primeiro, entre com a conta da Steam usada neste computador.</p>
        <a className={buttonVariants({ size: "lg" })} href={loginPath(request.path)}>
          Entrar com a Steam
        </a>
      </>
    );
  }

  async function connect(form: FormData) {
    if (!request) return;
    setState("sending");
    try {
      const { code } = await api<{ code: string }>("/pairing", {
        method: "POST",
        body: { challenge: request.challenge, deviceName: form.get("nome") },
      });
      location.assign(request.returnUrl(code));
    } catch {
      setState("error");
    }
  }

  return (
    <form action={connect} className="flex w-full flex-col items-start gap-6">
      <p>
        O coletor vai registrar neste site as sessões da conta{" "}
        <strong>{me.name ?? me.steamId}</strong>. De cada sessão, saem do computador o jogo, o
        início, o fim e a origem do registro.
      </p>
      <Field className="max-w-sm">
        <FieldLabel htmlFor="nome">Nome deste computador</FieldLabel>
        <Input
          id="nome"
          name="nome"
          defaultValue="Meu PC"
          required
          maxLength={40}
          autoComplete="off"
          className="h-11"
        />
      </Field>
      {state === "error" && (
        <p role="alert">Não foi possível conectar. Abra o coletor e tente de novo.</p>
      )}
      <Button type="submit" size="lg" disabled={state === "sending"}>
        {state === "sending" ? "Conectando…" : "Conectar este computador"}
      </Button>
    </form>
  );
}
