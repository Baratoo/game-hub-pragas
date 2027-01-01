"use client";

import { useEffect } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";

const sent = new Set<string>();

/** Avisa o servidor uma vez por falha. Só o caminho da página: a busca da pessoa não sai daqui. */
function report(error: unknown) {
  const { message, stack = "" } = error instanceof Error ? error : new Error(String(error));
  if (sent.has(message)) return;
  sent.add(message);
  const page = window.location.pathname.slice(0, 100);
  const body = { page, message: message.slice(0, 300), stack: stack.slice(0, 2000) };
  api("/errors", { method: "POST", body }).catch(() => {});
}

/** O que fazer quando a página quebra. Recarregar também resolve uma aba aberta em uma versão antiga. */
export function CrashActions({ error }: { error: unknown }) {
  useEffect(() => report(error), [error]);
  return (
    <>
      <p role="alert" className="max-w-prose">
        Algo deu errado ao mostrar esta página. Seus dados estão guardados. Recarregue e, se
        acontecer de novo, avise um dos responsáveis.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" onClick={() => location.reload()}>
          Recarregar a página
        </Button>
        {/* Navegação completa, e não a do site: é ele que falhou. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className={buttonVariants({ variant: "secondary", size: "lg" })}>
          Ir para o Início
        </a>
      </div>
    </>
  );
}
