"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { collectorState, type Need, NEEDS, updatesItself } from "@/lib/collector";
import { DOWNLOAD } from "@/lib/links";

import { useAccount } from "./account";

/** Diz que a tela depende de uma versão do coletor. Não aparece quando ele já está em dia. */
export function CollectorNotice({ need }: { need: Need }) {
  const { devices } = useAccount().me;
  const state = collectorState(devices, need);
  if (state === "ready") return null;
  const automatic = state === "old" && devices.some(updatesItself);
  return (
    <Alert className="max-w-prose">
      <AlertTitle className="text-base">
        {state === "missing" ? "Falta instalar o coletor" : "Seu coletor precisa ser atualizado"}
      </AlertTitle>
      <AlertDescription className="text-base">
        Esta tela precisa do coletor {NEEDS[need]} ou mais novo.{" "}
        {automatic
          ? "O seu se atualiza sozinho em até uma hora. Para não esperar, clique com o botão direito no ícone dele, perto do relógio, e escolha “Procurar atualização”."
          : state === "missing"
            ? "Baixe, abra e escolha “Conectar” no ícone dele, perto do relógio."
            : "Baixe e abra por cima do atual: nada se perde, e daqui em diante ele se atualiza sozinho."}
      </AlertDescription>
      {!automatic && (
        <a
          className={buttonVariants({ size: "lg", className: "mt-3 justify-self-start" })}
          href={DOWNLOAD}
        >
          Baixar o coletor para Windows
        </a>
      )}
    </Alert>
  );
}
