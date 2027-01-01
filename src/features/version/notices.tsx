"use client";

import { XIcon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { useAccount } from "@/features/account/account";
import { loadMe } from "@/lib/api";
import { opensFromSite, outdated, UPDATE_LINK } from "@/lib/collector";
import { DOWNLOAD } from "@/lib/links";
import { SITE_VERSION } from "@/lib/version";

import { useUpdates } from "./use-updates";

const DISMISSED = "aviso-versao";
const POLL = 5_000;
/** Tempo para baixar e trocar. Depois disso, oferece o caminho manual. */
const PATIENCE = 3 * 60_000;

function Notice({
  title,
  children,
  action,
  onClose,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="relative flex flex-col items-start gap-2.5 rounded-lg border bg-card p-3 pr-11 text-sm shadow-lg transition-[opacity,translate] duration-250 ease-out starting:translate-y-3 starting:opacity-0">
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{title}</p>
        <p className="text-muted-foreground">{children}</p>
      </div>
      {action}
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Fechar aviso: ${title}`}
        className="absolute top-1 right-1"
        onClick={onClose}
      >
        <XIcon aria-hidden />
      </Button>
    </div>
  );
}

function CollectorUpdate({ version, onClose }: { version: string; onClose: () => void }) {
  const { me, setDevices } = useAccount();
  const [step, setStep] = useState<"idle" | "waiting" | "late">("idle");
  const device = outdated(me.devices, version)[0];

  // Depois do clique, espera o coletor voltar já na versão nova: aí o aviso some sozinho.
  useEffect(() => {
    if (step !== "waiting") return;
    const timer = setInterval(() => {
      loadMe().then(
        (fresh) => fresh && setDevices(fresh.devices),
        () => {},
      );
    }, POLL);
    const limit = setTimeout(() => setStep("late"), PATIENCE);
    return () => {
      clearInterval(timer);
      clearTimeout(limit);
    };
  }, [step, setDevices]);

  // No celular não há o que fazer: o coletor fica no Windows.
  if (!device || !navigator.userAgent.includes("Windows")) return null;
  const direct = opensFromSite(device);
  const download = (
    <a className={buttonVariants({ variant: "secondary", size: "sm" })} href={DOWNLOAD}>
      Baixar
    </a>
  );
  if (step === "waiting") {
    return (
      <Notice title="Atualizando o coletor…" onClose={onClose}>
        Ele se troca sozinho. Se houver um jogo aberto, espera você fechar.
      </Notice>
    );
  }
  return (
    <Notice
      title={`Coletor ${version} disponível`}
      onClose={onClose}
      action={
        step === "late" || !direct ? (
          download
        ) : (
          <a
            className={buttonVariants({ variant: "secondary", size: "sm" })}
            href={UPDATE_LINK}
            onClick={() => setStep("waiting")}
          >
            Atualizar coletor
          </a>
        )
      }
    >
      {step === "late"
        ? "O coletor ainda não respondeu. Ele tenta de novo sozinho, ou baixe e abra a versão nova."
        : `${device.name} está ${device.version ? `na ${device.version}` : "em uma versão antiga"}.`}
    </Notice>
  );
}

/** Avisos discretos de versão nova, um para o site e outro para o coletor. */
export function VersionNotices() {
  const latest = useUpdates();
  // Fechar vale para aquela versão: a próxima avisa de novo.
  const [dismissed, setDismissed] = useState<string[]>(() => {
    try {
      return (localStorage.getItem(DISMISSED) ?? "").split(" ");
    } catch {
      return [];
    }
  });
  function dismiss(key: string) {
    const next = [...dismissed.filter((item) => item.split("@")[0] !== key.split("@")[0]), key];
    setDismissed(next);
    try {
      localStorage.setItem(DISMISSED, next.join(" "));
    } catch {
      // Sem armazenamento, vale só até recarregar.
    }
  }
  const site = `site@${latest.site}`;
  const collector = `coletor@${latest.collector}`;
  return (
    <div
      role="status"
      className="fixed right-4 bottom-18 z-40 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-3 md:bottom-4"
    >
      {latest.site !== SITE_VERSION && !dismissed.includes(site) && (
        <Notice
          title="Site atualizado"
          onClose={() => dismiss(site)}
          action={
            <Button variant="secondary" size="sm" onClick={() => location.reload()}>
              Atualizar site
            </Button>
          }
        >
          A versão {latest.site} já está no ar.
        </Notice>
      )}
      {latest.collector && !dismissed.includes(collector) && (
        <CollectorUpdate
          key={latest.collector}
          version={latest.collector}
          onClose={() => dismiss(collector)}
        />
      )}
    </div>
  );
}

/** Rodapé com as versões em uso, não as publicadas. */
export function VersionFooter() {
  const { devices } = useAccount().me;
  const current = devices.toSorted((a, b) => (b.lastSeenAt ?? 0) - (a.lastSeenAt ?? 0))[0];
  return (
    <footer className="mx-auto flex w-full max-w-page flex-wrap gap-x-5 gap-y-1 px-4 pt-2 pb-6 text-xs text-muted-foreground sm:px-8 lg:px-10">
      <span>Site {SITE_VERSION}</span>
      {current && <span>Coletor {current.version ?? "em versão antiga"}</span>}
    </footer>
  );
}
