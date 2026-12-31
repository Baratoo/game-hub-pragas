import type { Metadata } from "next";
import { Suspense } from "react";

import { Connect } from "@/features/pairing/connect";
import { Gate } from "@/features/shell/gate";

export const metadata: Metadata = { title: "Conectar computador | Game Hub Pragas" };

export default function ConnectPage() {
  return (
    <Gate title="Conectar este computador">
      <Suspense fallback={<p>Carregando…</p>}>
        <Connect />
      </Suspense>
    </Gate>
  );
}
