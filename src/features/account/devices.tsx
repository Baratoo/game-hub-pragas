"use client";

import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/features/history/format";
import { Page } from "@/features/shell/page";
import { api } from "@/lib/api";
import { updatesItself } from "@/lib/collector";
import { DOWNLOAD } from "@/lib/links";

import { useAccount } from "./account";

export function Devices() {
  const {
    me: { devices },
    removeDevice,
  } = useAccount();
  const [confirming, setConfirming] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  async function disconnect(id: number) {
    try {
      await api(`/devices/${id}`, { method: "DELETE" });
      removeDevice(id);
      setFailed(false);
    } catch {
      setFailed(true);
    }
    setConfirming(null);
  }

  return (
    <Page
      title="Computadores"
      about="O coletor roda no Windows, perto do relógio, e envia suas sessões para cá."
    >
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="conectados" className="flex min-w-0 flex-col gap-4">
          <h2 id="conectados" className="text-xl type-title">
            Conectados
          </h2>
          {devices.length === 0 ? (
            <p className="max-w-prose text-muted-foreground">Nenhum computador conectado.</p>
          ) : (
            <ul className="divide-y border-y">
              {devices.map((device) => (
                <li
                  key={device.id}
                  className="flex min-h-20 flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold wrap-anywhere">{device.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {device.lastSeenAt
                        ? `Último envio em ${formatDate(device.lastSeenAt)}`
                        : "Ainda não enviou sessões"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {device.version ? (
                        `Coletor ${device.version}, ${updatesItself(device) ? "atualiza sozinho" : "versão antiga"}`
                      ) : (
                        <>
                          Versão antiga do coletor.{" "}
                          <a
                            className="text-foreground underline underline-offset-4"
                            href={DOWNLOAD}
                          >
                            Baixe a nova
                          </a>{" "}
                          para ele se atualizar sozinho
                        </>
                      )}
                    </p>
                  </div>
                  {confirming === device.id ? (
                    <div className="flex gap-2">
                      <Button variant="destructive" onClick={() => disconnect(device.id)}>
                        Confirmar desconexão
                      </Button>
                      <Button variant="ghost" onClick={() => setConfirming(null)}>
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="secondary"
                      onClick={() => setConfirming(device.id)}
                      aria-label={`Desconectar ${device.name}`}
                    >
                      Desconectar
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {failed && (
            <Alert variant="destructive">
              <AlertDescription>Não foi possível desconectar. Tente de novo.</AlertDescription>
            </Alert>
          )}
        </section>
        <section
          aria-labelledby="adicionar"
          className="flex flex-col items-start gap-4 rounded-lg bg-card p-6"
        >
          <h2 id="adicionar" className="text-xl type-title">
            Adicionar computador
          </h2>
          <ol className="flex list-decimal flex-col gap-2 pl-5 text-muted-foreground marker:text-brand-text">
            <li>Baixe e abra o coletor no computador onde você joga.</li>
            <li>Clique no ícone dele, perto do relógio do Windows.</li>
            <li>Escolha Conectar.</li>
          </ol>
          <a className={buttonVariants({ size: "lg" })} href={DOWNLOAD}>
            Baixar o coletor para Windows
          </a>
        </section>
      </div>
    </Page>
  );
}
