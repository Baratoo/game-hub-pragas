"use client";

import { XIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { useLibrary } from "@/features/games/library";
import { formatDate } from "@/features/history/format";
import { loadMe } from "@/lib/api";
import { silentSince } from "@/lib/collector";

import { useAccount } from "./account";

const DISMISSED = "aviso-coletor-parado";
const readDismissed = () => {
  try {
    return Number(localStorage.getItem(DISMISSED));
  } catch {
    return 0;
  }
};

/**
 * Avisa quando o coletor pode ter parado de registrar. Sem isto, a pessoa só descobre quando procura
 * uma sessão que não existe.
 */
export function CollectorSilence() {
  const { me, setDevices } = useAccount();
  const { data } = useLibrary();
  // Fechar vale para este silêncio: se o coletor voltar e parar de novo, avisa outra vez.
  const [dismissed, setDismissed] = useState(readDismissed);
  const [checked, setChecked] = useState(false);

  const played = (data?.games ?? [])
    .filter((game) => !game.program)
    .map((game) => game.steamApi?.lastPlayedAt ?? 0);
  const silent = silentSince(me.devices, Math.max(0, ...played));
  const suspect = silent !== null && silent !== dismissed;

  // Os computadores foram lidos quando o site abriu: confere de novo antes de avisar.
  useEffect(() => {
    if (!suspect || checked) return;
    let current = true;
    loadMe().then(
      (fresh) => {
        if (!current || !fresh) return;
        setDevices(fresh.devices);
        setChecked(true);
      },
      () => {},
    );
    return () => {
      current = false;
    };
  }, [suspect, checked, setDevices]);

  if (!suspect || !checked) return null;
  function dismiss() {
    setDismissed(silent!);
    try {
      localStorage.setItem(DISMISSED, String(silent));
    } catch {
      // Sem armazenamento, vale só até recarregar.
    }
  }
  return (
    <div
      role="status"
      className="relative flex flex-col items-start gap-3 rounded-lg border bg-card p-4 pr-14 sm:p-5 sm:pr-16 lg:flex-row lg:items-center lg:justify-between lg:gap-8"
    >
      <div className="flex max-w-prose flex-col gap-1 lg:max-w-[90ch]">
        <p className="font-semibold">O coletor pode estar parado</p>
        <p className="text-muted-foreground">
          Ele não fala com o site desde {formatDate(silent)}, mas a Steam registrou um jogo depois
          disso. Veja se o ícone dele está perto do relógio do Windows. Se você jogou em outro
          aparelho, pode fechar este aviso.
        </p>
      </div>
      <Link
        href="/computadores"
        prefetch={false}
        className={buttonVariants({ variant: "secondary" })}
      >
        Ver computadores
      </Link>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Fechar aviso: o coletor pode estar parado"
        className="absolute top-2 right-2"
        onClick={dismiss}
      >
        <XIcon aria-hidden />
      </Button>
    </div>
  );
}
