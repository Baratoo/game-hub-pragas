"use client";

import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatDate } from "@/features/history/format";

/** O coletor confirma a leitura uma vez por dia. Mais que isto é sinal de que parou. */
const STALE = 4 * 24 * 60 * 60;

/** Avisa quando a lista da família pode estar velha. */
export function StaleFamily({ observedAt }: { observedAt: number }) {
  const [now] = useState(() => Date.now() / 1000);
  if (now - observedAt <= STALE) return null;
  return (
    <Alert>
      <AlertDescription className="text-base">
        A última leitura da família foi em {formatDate(observedAt)}. Abra o coletor no computador
        onde ela foi conectada; se ele pedir, leia um novo QR Code.
      </AlertDescription>
    </Alert>
  );
}
