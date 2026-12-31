"use client";

import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/features/history/format";
import { api, type Device } from "@/lib/api";

const DOWNLOAD = "https://github.com/Baratoo/game-hub-pragas/releases/latest";

export function Devices({ initial }: { initial: Device[] }) {
  const [devices, setDevices] = useState(initial);
  const [confirming, setConfirming] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  async function disconnect(id: number) {
    try {
      await api(`/devices/${id}`, { method: "DELETE" });
      setDevices((current) => current.filter((device) => device.id !== id));
      setFailed(false);
    } catch {
      setFailed(true);
    }
    setConfirming(null);
  }

  return (
    <section aria-labelledby="computadores" className="flex flex-col items-start gap-4">
      <h2 id="computadores" className="text-2xl font-bold tracking-tight">
        Computadores conectados
      </h2>
      {devices.length === 0 ? (
        <p className="max-w-prose text-muted-foreground">
          Nenhum computador conectado. Depois de instalar, clique no ícone do coletor, perto do
          relógio do Windows, e escolha Conectar.
        </p>
      ) : (
        <ul className="w-full divide-y divide-border">
          {devices.map((device) => (
            <li key={device.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">{device.name}</p>
                <p className="text-sm text-muted-foreground">
                  {device.lastSeenAt
                    ? `Último envio em ${formatDate(device.lastSeenAt)}`
                    : "Ainda não enviou sessões"}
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
      {failed && <p role="alert">Não foi possível desconectar. Tente de novo.</p>}
      <a className={buttonVariants({ variant: "secondary", size: "lg" })} href={DOWNLOAD}>
        Baixar o coletor para Windows
      </a>
    </section>
  );
}
